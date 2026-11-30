/* Opens the dashboard in a local Microsoft Edge (headless, its own empty
   profile, nothing installed), drives it with real key presses over the
   browser's remote-debugging socket on this computer, measures what the page
   does, and takes the screenshots in reports/images/.
   Run: node scripts/browser-check.js
   The dashboard itself makes no request; this script talks only to the Edge it
   started. It writes reports/browser-check.json and reports/images/*.png.
   Node 22 or later (it uses the built-in WebSocket). */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const probes = require('./page-probes.js');

const ROOT = path.resolve(__dirname, '..');
const INDEX = pathToFileURL(path.join(ROOT, 'index.html')).href;
const IMAGES = path.join(ROOT, 'reports', 'images');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findEdge() {
  const candidates = [
    process.env.EDGE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/microsoft-edge',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Microsoft Edge was not found. Set EDGE_PATH to msedge.exe to run this check.');
  return found;
}

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.handlers = [];
    this.opened = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', () => reject(new Error('WebSocket error')));
    });
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject, method } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(method + ': ' + message.error.message));
        else resolve(message.result);
      } else if (message.method) {
        this.handlers.forEach((h) => h(message));
      }
    });
  }
  send(method, params, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params: params || {} };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }
  on(handler) {
    this.handlers.push(handler);
  }
}

function launch() {
  const edge = findEdge();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-edge-'));
  const child = spawn(
    edge,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-sync',
      '--disable-background-networking',
      '--disable-component-update',
      '--mute-audio',
      'about:blank'
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => reject(new Error('Edge did not report a debugging address within 30 seconds')), 30000);
    child.stderr.on('data', (chunk) => {
      buffer += chunk.toString();
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(buffer);
      if (match) {
        clearTimeout(timer);
        resolve({ child, profile, url: match[1], edge });
      }
    });
    child.on('exit', (code) => reject(new Error('Edge exited early with code ' + code)));
  });
}

const KEYS = {
  Tab: { vk: 9 },
  ArrowRight: { vk: 39 },
  ArrowLeft: { vk: 37 },
  ArrowUp: { vk: 38 },
  ArrowDown: { vk: 40 },
  Home: { vk: 36 },
  End: { vk: 35 },
  Enter: { vk: 13, text: '\r' },
  Space: { vk: 32, key: ' ', text: ' ' }
};

async function main() {
  fs.mkdirSync(IMAGES, { recursive: true });
  const started = await launch();
  const cdp = new Cdp(started.url);
  await cdp.opened;
  const checks = [];
  const events = { console: [], network: [], failed: [] };
  let sessionId = null;

  const page = (method, params) => cdp.send(method, params, sessionId);
  const run = async (fn, ...args) => {
    const expression = '(' + fn.toString() + ').apply(null, ' + JSON.stringify(args) + ')';
    const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error('Page script failed: ' + JSON.stringify(result.exceptionDetails).slice(0, 400));
    return result.result.value;
  };
  const evaluate = async (expression) => {
    const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error('Page script failed: ' + JSON.stringify(result.exceptionDetails).slice(0, 400));
    return result.result.value;
  };
  const check = (id, description, pass, detail) => {
    checks.push({ id, description, pass: !!pass, detail: detail === undefined ? null : detail });
    console.log((pass ? 'PASS ' : 'FAIL ') + id + (detail !== undefined && !pass ? '  ' + JSON.stringify(detail).slice(0, 300) : ''));
  };

  cdp.on((message) => {
    if (message.sessionId !== sessionId) return;
    const p = message.params;
    if (message.method === 'Runtime.exceptionThrown') events.console.push('exception: ' + (p.exceptionDetails.exception ? p.exceptionDetails.exception.description : p.exceptionDetails.text));
    if (message.method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'warning')) events.console.push(p.type + ': ' + p.args.map((a) => a.value || a.description).join(' '));
    if (message.method === 'Log.entryAdded' && (p.entry.level === 'error' || p.entry.level === 'warning')) events.console.push('log ' + p.entry.level + ': ' + p.entry.text + ' ' + (p.entry.url || ''));
    if (message.method === 'Network.requestWillBeSent') events.network.push(p.request.url);
    if (message.method === 'Network.loadingFailed') events.failed.push(p.errorText + ' ' + (p.canceled ? '(cancelled)' : ''));
  });

  const pageTargets = await cdp.send('Target.getTargets');
  const target = pageTargets.targetInfos.find((t) => t.type === 'page');
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  sessionId = attached.sessionId;
  for (const domain of ['Page', 'Runtime', 'Network', 'Log', 'Accessibility']) await page(domain + '.enable');
  await page('Emulation.setFocusEmulationEnabled', { enabled: true });
  const version = await cdp.send('Browser.getVersion');

  async function press(name, modifiers) {
    const k = KEYS[name];
    const base = { key: k.key || name, code: name === 'Space' ? 'Space' : name, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, modifiers: modifiers || 0 };
    await page('Input.dispatchKeyEvent', Object.assign({ type: k.text ? 'keyDown' : 'rawKeyDown' }, base, k.text ? { text: k.text } : {}));
    await page('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    await sleep(40);
  }

  async function viewport(width, height, media) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: height || 900, deviceScaleFactor: 1, mobile: width < 500 });
    await page('Emulation.setEmulatedMedia', { media: '', features: media || [] });
  }

  async function open(query, width, height, media) {
    await viewport(width, height, media);
    const loaded = new Promise((resolve) => {
      const handler = (message) => {
        if (message.sessionId === sessionId && message.method === 'Page.loadEventFired') {
          cdp.handlers.splice(cdp.handlers.indexOf(handler), 1);
          resolve();
        }
      };
      cdp.on(handler);
    });
    await page('Page.navigate', { url: INDEX + query });
    await loaded;
    for (let i = 0; i < 100; i += 1) {
      const ready = await evaluate("document.querySelectorAll('svg.chart-svg').length === 5 && document.fonts.status === 'loaded'");
      if (ready) break;
      await sleep(50);
    }
    await sleep(350);
  }

  const edgeVersion = version.product;
  console.log('Browser: ' + edgeVersion);

  /* ================= English, light, wide ================= */
  await open('?lang=en&digits=latn&theme=light', 1280, 900);
  let s = await run(probes.probeStructure);
  check('landmarks', 'One banner, one main and one contentinfo landmark; the skip link target exists', s.landmarks.banner === 1 && s.landmarks.main === 1 && s.landmarks.contentinfo === 1 && s.skipTarget, s.landmarks);
  check('lang-dir-en', 'English page: lang="en" and dir="ltr"', s.lang === 'en' && s.dir === 'ltr', { lang: s.lang, dir: s.dir });
  check('title-en', 'The document title names the period', /Q1 2024 to Q1 2025/.test(s.title), s.title);
  check('headings', 'Headings never skip a level and there is one h1', s.headings.filter((h) => h === 1).length === 1 && s.headings.every((h, i) => i === 0 || h <= s.headings[i - 1] + 1), s.headings);
  check('charts-present', 'Five charts, each with a title, a description of 40 or more characters, a summary, a live status line, a table and a toggle that points at it', s.charts.length === 5 && s.charts.every((c) => c.title.length > 5 && c.description > 40 && c.summaryLength > 40 && c.statusLive === 'polite' && c.controlledTableExists && c.tableRows >= 3 && c.tableHidden === true), s.charts);
  check('one-tab-stop-per-chart', 'Every chart is one tab stop and every data point has a name', s.charts.every((c) => c.tabStops === 1 && c.pointsWithName === c.points), s.charts.map((c) => [c.id, c.points, c.tabStops, c.pointsWithName]));

  /* Tab order, walked with real Tab presses */
  await evaluate("document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); true");
  const expectedOrder = await evaluate(`(() => {
    const describe = (node) => {
      if (node.classList.contains('skip')) return 'skip link';
      if (node.matches('input[type="radio"]')) return 'option ' + node.name + '=' + node.value;
      if (node.classList.contains('pt')) return 'chart ' + node.getAttribute('data-chart') + ' point ' + node.getAttribute('data-index');
      if (node.matches('button')) return 'button "' + node.textContent.trim().slice(0, 24) + '"';
      if (node.classList.contains('table-wrap')) return 'scrollable table';
      if (node.matches('a')) return 'link "' + node.textContent.trim().slice(0, 24) + '"';
      return node.tagName.toLowerCase();
    };
    const all = [...document.querySelectorAll('a[href], button, input[type="radio"], [tabindex]:not([tabindex="-1"])')];
    const seenGroups = new Set();
    return all.filter((el) => {
      if (el.closest('[hidden]')) return false;
      if (el.matches('input[type="radio"]')) {
        if (!el.checked || seenGroups.has(el.name)) return false;
        seenGroups.add(el.name);
      }
      return !(el.matches('main'));
    }).map(describe);
  })()`);
  const observed = [];
  const focusRows = [];
  for (let i = 0; i < expectedOrder.length; i += 1) {
    await press('Tab');
    const f = await run(probes.probeFocus);
    observed.push(f.label);
    focusRows.push({ stop: f.label, indicator: f.indicator, how: f.how, focusVisible: f.focusVisible });
  }
  check('skip-link-first', 'The skip link is the first tab stop', observed[0] === 'skip link', observed.slice(0, 3));
  check('tab-order-follows-page', 'The tab order is the page order: ' + expectedOrder.length + ' stops, nothing skipped, nothing extra', JSON.stringify(observed) === JSON.stringify(expectedOrder), { observed, expectedOrder });
  check('focus-visible-all-stops', 'Every tab stop shows a visible focus indicator (outline or ring of 2px or more)', focusRows.length > 15 && focusRows.every((r) => r.indicator), focusRows.filter((r) => !r.indicator));
  const tabOrder = focusRows;

  /* Arrow keys in the line chart (English: ArrowRight is the next quarter) */
  const arrowResults = [];
  async function expectState(label, id, want) {
    const st = await run(probes.probeChart, id);
    const ok = Object.keys(want).every((k) => st[k] === want[k]);
    arrowResults.push({ step: label, wanted: want, observed: { focusedIndex: st.focusedIndex, series: st.series, point: st.point, statusMatchesFocus: st.statusMatchesFocus }, pass: ok });
    return st;
  }
  await evaluate("document.querySelector('#chart-occupancy .pt[tabindex=\"0\"]').focus(); true");
  await expectState('line: focus the first point', 'occupancy', { series: 0, point: 0, statusMatchesFocus: true });
  await press('ArrowRight');
  await expectState('line: ArrowRight goes to the next quarter', 'occupancy', { series: 0, point: 1, statusMatchesFocus: true });
  for (let i = 0; i < 4; i += 1) await press('ArrowRight');
  await expectState('line: ArrowRight stops at the last quarter', 'occupancy', { series: 0, point: 4, statusMatchesFocus: true });
  await press('ArrowDown');
  await expectState('line: ArrowDown switches to the second line at the same quarter', 'occupancy', { series: 1, point: 4, statusMatchesFocus: true });
  await press('Home');
  await expectState('line: Home goes to the first quarter of this line', 'occupancy', { series: 1, point: 0, statusMatchesFocus: true });
  await press('End');
  await expectState('line: End goes to the last quarter of this line', 'occupancy', { series: 1, point: 4, statusMatchesFocus: true });
  await press('ArrowUp');
  await expectState('line: ArrowUp goes back to the first line', 'occupancy', { series: 0, point: 4, statusMatchesFocus: true });
  await press('ArrowLeft');
  await expectState('line: ArrowLeft goes to the previous quarter', 'occupancy', { series: 0, point: 3, statusMatchesFocus: true });
  const roving = await evaluate("[...document.querySelectorAll('#chart-occupancy .pt')].filter((p) => p.getAttribute('tabindex') === '0').map((p) => p.getAttribute('data-index'))");
  arrowResults.push({ step: 'line: only the focused point is a tab stop (roving tabindex)', wanted: ['3'], observed: roving, pass: roving.length === 1 && roving[0] === '3' });
  await evaluate("document.querySelector('#chart-employees .pt[tabindex=\"0\"]').focus(); true");
  await press('ArrowDown');
  await expectState('bars: ArrowDown goes to the next bar', 'employees', { focusedIndex: 1, statusMatchesFocus: true });
  await press('End');
  await expectState('bars: End goes to the last bar', 'employees', { focusedIndex: 4, statusMatchesFocus: true });
  await press('ArrowDown');
  await expectState('bars: ArrowDown stops at the last bar', 'employees', { focusedIndex: 4, statusMatchesFocus: true });
  await press('ArrowUp');
  await expectState('bars: ArrowUp goes to the previous bar', 'employees', { focusedIndex: 3, statusMatchesFocus: true });
  await press('Home');
  await expectState('bars: Home goes to the first bar', 'employees', { focusedIndex: 0, statusMatchesFocus: true });
  const statusText = await evaluate("document.getElementById('employees-status').textContent");
  check('arrow-keys-en', 'Arrow keys, Home and End move between data points, the status line follows the focus, and movement stops at the ends (English)', arrowResults.every((r) => r.pass), arrowResults.filter((r) => !r.pass));
  check('status-line-text', 'The live status line holds the value of the focused point', /Q1 2024: Saudi employees 247,713; non-Saudi employees 696,586; total 944,299/.test(statusText), statusText);
  const keyResultsEn = arrowResults;

  /* Table toggle with the keyboard */
  await evaluate("document.querySelector('#chart-occupancy [data-action=\"toggle-table\"]').focus(); true");
  await press('Enter');
  let tableOpen = await evaluate(`(() => { const w = document.getElementById('occupancy-table-wrap'); const b = document.querySelector('#chart-occupancy [data-action="toggle-table"]'); return { hidden: w.hidden, expanded: b.getAttribute('aria-expanded'), text: b.textContent, shown: w.getBoundingClientRect().height > 40, cells: [...w.querySelectorAll('tbody tr:first-child td')].map((c) => c.textContent) }; })()`);
  const opened = tableOpen.hidden === false && tableOpen.expanded === 'true' && tableOpen.shown && tableOpen.cells.join('|') === '60.9%|54.5%';
  await press('Space');
  const tableClosed = await evaluate(`(() => { const w = document.getElementById('occupancy-table-wrap'); const b = document.querySelector('#chart-occupancy [data-action="toggle-table"]'); return { hidden: w.hidden, expanded: b.getAttribute('aria-expanded'), text: b.textContent }; })()`);
  check('table-toggle-keyboard', 'Enter opens the table and Space closes it; the button state and label follow', opened && tableClosed.hidden === true && tableClosed.expanded === 'false' && tableClosed.text.indexOf('Show as table') === 0, { tableOpen, tableClosed });

  /* Language switch with the keyboard */
  await evaluate("document.querySelector('input[name=\"lang\"][value=\"ar\"]').focus(); true");
  await press('Space');
  await sleep(300);
  s = await run(probes.probeStructure);
  check('lang-switch-keyboard', 'Space on the Arabic option switches the page to Arabic: lang="ar", dir="rtl", Arabic title', s.lang === 'ar' && s.dir === 'rtl' && /[\u0621-\u064A]/.test(s.title), { lang: s.lang, dir: s.dir, title: s.title });
  await open('', 1280, 900);
  s = await run(probes.probeStructure);
  check('saved-choice-survives-reload', 'The chosen language is kept after a reload', s.lang === 'ar' && s.dir === 'rtl', { lang: s.lang, dir: s.dir });
  await evaluate("try { localStorage.clear(); true } catch (e) { false }");

  /* ================= Arabic, light, wide ================= */
  await open('?lang=ar&digits=latn&theme=light', 1280, 900);
  s = await run(probes.probeStructure);
  check('lang-dir-ar', 'Arabic page: lang="ar" and dir="rtl"', s.lang === 'ar' && s.dir === 'rtl', { lang: s.lang, dir: s.dir });
  check('charts-present-ar', 'Arabic page: five charts with titles, descriptions, summaries, status lines and tables', s.charts.length === 5 && s.charts.every((c) => c.title.length > 5 && c.description > 40 && c.statusLive === 'polite' && c.tableRows >= 3), s.charts.map((c) => [c.id, c.title]));
  const sides = await run(probes.probeLayoutSides);
  check('layout-mirrors', 'The layout mirrors: the title block is on the right of the header and the settings on the left; key-figure labels start at the right edge of their cards', sides.titleLeft > sides.controlsLeft && sides.kfTextRight > sides.kfCardRight - 40, sides);
  const time = await run(probes.probeTimeAxis);
  const rtlOrder = time.first.every((x, i) => i === 0 || x < time.first[i - 1]);
  check('time-axis-rtl-in-page', 'In the Arabic page the first quarter is the right-most point and the latest quarter the left-most; the value axis labels are on the right', rtlOrder && time.first[0] > time.first[4] && time.axisLabelCentre > (time.svgLeft + time.svgRight) / 2, time);
  await evaluate("document.querySelector('#chart-occupancy .pt[tabindex=\"0\"]').focus(); true");
  const arrowAr = [];
  async function expectAr(label, want) {
    const st = await run(probes.probeChart, 'occupancy');
    arrowAr.push({ step: label, wanted: want, observed: { series: st.series, point: st.point, statusMatchesFocus: st.statusMatchesFocus }, pass: Object.keys(want).every((k) => st[k] === want[k]) });
  }
  await press('ArrowLeft');
  await expectAr('Arabic line: ArrowLeft goes to the next quarter (time runs right to left)', { series: 0, point: 1, statusMatchesFocus: true });
  await press('ArrowLeft');
  await expectAr('Arabic line: ArrowLeft again goes to the third quarter', { series: 0, point: 2, statusMatchesFocus: true });
  await press('ArrowRight');
  await expectAr('Arabic line: ArrowRight goes back to the previous quarter', { series: 0, point: 1, statusMatchesFocus: true });
  await press('ArrowRight');
  await press('ArrowRight');
  await expectAr('Arabic line: ArrowRight stops at the first quarter', { series: 0, point: 0, statusMatchesFocus: true });
  await press('End');
  await expectAr('Arabic line: End goes to the last (latest) quarter', { series: 0, point: 4, statusMatchesFocus: true });
  const arStatus = await evaluate("document.getElementById('occupancy-status').textContent");
  check('arrow-keys-ar', 'Arrow keys follow the mirrored time axis in Arabic', arrowAr.every((r) => r.pass), arrowAr.filter((r) => !r.pass));
  check('status-line-text-ar', 'The Arabic status line holds the focused value (63.0) with Arabic words', /[\u0621-\u064A]/.test(arStatus) && arStatus.indexOf('63.0') >= 0, arStatus);
  const keyResultsAr = arrowAr;
  await sleep(100);

  /* digits */
  const digitsLatn = await run(probes.probeVisibleText);
  await open('?lang=ar&digits=arab&theme=light', 1280, 900);
  const digitsArab = await run(probes.probeVisibleText);
  check('digit-style', 'Western digits: no Arabic-Indic digit on the page; Arabic-Indic digits: no Western digit in the figures', !digitsLatn.arabicIndic && digitsLatn.latin && digitsArab.arabicIndic && !digitsArab.latin, { latn: digitsLatn, arab: digitsArab });

  /* ================= responsive: overflow, targets ================= */
  const overflow = [];
  for (const [lang, width] of [['en', 320], ['en', 390], ['en', 768], ['en', 1280], ['en', 2000], ['ar', 320], ['ar', 390], ['ar', 768], ['ar', 1280]]) {
    await open('?lang=' + lang + '&digits=latn&theme=light', width, 900);
    const o = await run(probes.probeOverflow);
    overflow.push({ lang, width, scrollWidth: o.scrollWidth, clientWidth: o.clientWidth, offenders: o.offenders });
  }
  check('no-horizontal-scroll', 'The page does not scroll sideways at 320, 390, 768, 1280 and 2000 px (English) and 320, 390, 768 and 1280 px (Arabic); nothing sticks out of the viewport', overflow.every((o) => o.scrollWidth <= o.clientWidth && o.offenders.length === 0), overflow.filter((o) => o.scrollWidth > o.clientWidth || o.offenders.length));

  const targets = {};
  for (const width of [390, 1280]) {
    await open('?lang=en&digits=latn&theme=light', width, 900);
    await evaluate("document.querySelector('#chart-occupancy [data-action=\"toggle-table\"]').click(); true");
    await sleep(100);
    const list = await run(probes.probeTargets);
    const byKind = {};
    list.forEach((t) => {
      const k = t.kind;
      byKind[k] = byKind[k] || { count: 0, minWidth: Infinity, minHeight: Infinity };
      byKind[k].count += 1;
      byKind[k].minWidth = Math.min(byKind[k].minWidth, t.width);
      byKind[k].minHeight = Math.min(byKind[k].minHeight, t.height);
    });
    targets[width] = byKind;
  }
  const smallest = Math.min(...Object.values(targets).flatMap((byKind) => Object.values(byKind).flatMap((v) => [v.minWidth, v.minHeight])));
  check('target-size-24', 'Every control, link and chart point is at least 24 by 24 CSS px (WCAG 2.2 target size, minimum) at 390 and 1280 px', smallest >= 24, { smallest, targets });
  const smallestControl = Math.min(...Object.values(targets).flatMap((byKind) => Object.entries(byKind).filter(([k]) => k !== 'link' && k !== 'scrollable table').flatMap(([, v]) => [v.minWidth, v.minHeight])));
  check('target-size-44-controls', 'Options, buttons and chart points are at least 44 by 44 px (the larger target this project aims for)', smallestControl >= 44, { smallestControl });

  /* ================= colours used by the page against the tokens ================= */
  const colourRuns = {};
  for (const theme of ['light', 'dark']) {
    await open('?lang=en&digits=latn&theme=' + theme, 1280, 900);
    await evaluate("document.querySelector('#chart-employees [data-action=\"toggle-table\"]').click(); true");
    await evaluate("document.querySelector('#chart-occupancy .pt[tabindex=\"0\"]').focus(); true");
    await press('ArrowRight');
    await sleep(100);
    colourRuns[theme] = await run(probes.probeColours);
  }
  check('colours-in-tokens', 'Every text, background, border, outline, fill and stroke colour the page actually paints (light and dark, with a point focused and a table open) is one of the 16 tokens that scripts/a11y-record.js measures', ['light', 'dark'].every((t) => colourRuns[t].unexpected.length === 0), ['light', 'dark'].map((t) => [t, colourRuns[t].unexpected]));

  /* ================= themes, print, motion ================= */
  const themeRuns = {};
  await open('?lang=en&digits=latn', 1280, 900, [{ name: 'prefers-color-scheme', value: 'dark' }]);
  themeRuns.autoDark = await run(probes.probeThemeValues);
  await open('?lang=en&digits=latn', 1280, 900, [{ name: 'prefers-color-scheme', value: 'light' }]);
  themeRuns.autoLight = await run(probes.probeThemeValues);
  await open('?lang=en&digits=latn&theme=dark', 1280, 900, [{ name: 'prefers-color-scheme', value: 'light' }]);
  themeRuns.chosenDark = await run(probes.probeThemeValues);
  await open('?lang=en&digits=latn&theme=light', 1280, 900, [{ name: 'prefers-color-scheme', value: 'dark' }]);
  themeRuns.chosenLight = await run(probes.probeThemeValues);
  check('theme-auto-follows-system', 'Auto follows the system setting (dark system gives the dark tokens, light system the light tokens)', themeRuns.autoDark.bgToken === '#101820' && themeRuns.autoLight.bgToken === '#f3f6f8', themeRuns);
  check('theme-choice-beats-system', 'A chosen theme beats the system setting in both directions', themeRuns.chosenDark.bgToken === '#101820' && themeRuns.chosenLight.bgToken === '#f3f6f8', themeRuns);

  await open('?lang=en&digits=latn&theme=dark', 1280, 900, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const motion = await run(probes.probeMotion);
  await open('?lang=en&digits=latn&theme=dark', 1280, 900);
  const motionNormal = await run(probes.probeMotion);
  check('reduced-motion', 'With reduced motion on, transitions are cut to 0.001 s or less; without it they run', motion.buttonTransition <= 0.001 && motion.chipTransition <= 0.001 && motionNormal.buttonTransition >= 0.1, { motion, motionNormal });

  await open('?lang=en&digits=latn&theme=dark', 1280, 900);
  await page('Emulation.setEmulatedMedia', { media: 'print', features: [] });
  await sleep(200);
  const print = await run(probes.probePrint);
  const printImage = await page('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: Object.assign({ x: 0, y: 0, scale: 1 }, await pageSize()) });
  fs.writeFileSync(path.join(IMAGES, 'print-preview-en.png'), Buffer.from(printImage.data, 'base64'));
  const pdf = await page('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
  const pdfBytes = Buffer.from(pdf.data, 'base64');
  const pdfPages = (pdfBytes.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const pdfTemp = path.join(os.tmpdir(), 'bd-print-en.pdf');
  fs.writeFileSync(pdfTemp, pdfBytes);
  check('print-stylesheet', 'Print: settings, status lines and the keyboard card are hidden, every table is shown, and the dark theme prints with the light tokens', !print.controlsVisible && !print.statusVisible && !print.keyboardVisible && print.tablesVisible && print.surface === '#ffffff' && pdfPages >= 2, { print, pdfPages });

  async function pageSize() {
    const m = await page('Page.getLayoutMetrics');
    return { width: Math.ceil(m.cssContentSize.width), height: Math.ceil(m.cssContentSize.height) };
  }

  /* ================= accessibility tree ================= */
  await open('?lang=en&digits=latn&theme=light', 1280, 900);
  await evaluate("document.querySelector('#chart-occupancy [data-action=\"toggle-table\"]').click(); true");
  const tree = await page('Accessibility.getFullAXTree');
  const interesting = ['button', 'radio', 'link', 'group', 'image', 'table', 'region', 'heading', 'banner', 'main', 'contentinfo', 'radiogroup', 'caption', 'columnheader', 'rowheader'];
  const nodes = tree.nodes
    .filter((n) => !n.ignored && n.role && interesting.includes(n.role.value))
    .map((n) => ({ role: n.role.value, name: (n.name && n.name.value) || '', description: (n.description && n.description.value) || '' }));
  const interactive = nodes.filter((n) => ['button', 'radio', 'link'].includes(n.role));
  const unnamed = interactive.filter((n) => !n.name.trim());
  const groups = nodes.filter((n) => n.role === 'group' && /^(Room occupancy|Average length|Tourism employees|Saudi share|Change in employees)/.test(n.name));
  const pointImages = nodes.filter((n) => n.role === 'image' && /^(Hotels|Serviced|Q\d|Total employees|Saudi employees|Non-Saudi employees)/.test(n.name));
  const interactiveInDom = await evaluate("document.querySelectorAll('button, input[type=\"radio\"], a[href]').length");
  check('accessible-names', 'Every button, option and link in the page has an accessible name in the browser\'s accessibility tree', interactive.length === interactiveInDom && interactive.length >= 14 && unnamed.length === 0, { interactiveInTree: interactive.length, interactiveInDom, unnamed });
  check('chart-names-and-descriptions', 'Each of the five charts is a named group with a description; every data point is an image with its own name', groups.length === 5 && groups.every((g) => g.description.length > 40) && pointImages.length >= 25, { groups: groups.map((g) => [g.name, g.description.length]), points: pointImages.length });
  const tableNodes = nodes.filter((n) => n.role === 'table' || n.role === 'columnheader' || n.role === 'rowheader');
  check('table-structure', 'The open table exposes column and row headers', tableNodes.some((n) => n.role === 'columnheader') && tableNodes.some((n) => n.role === 'rowheader'), tableNodes.length);
  const accessibleNames = nodes.filter((n) => ['button', 'radio', 'link', 'group', 'region', 'heading'].includes(n.role)).map((n) => ({ role: n.role, name: n.name, describedBy: n.description.length ? n.description.length + ' characters' : '' }));

  /* ================= no console errors, no network ================= */
  const nonLocal = events.network.filter((u) => !/^(file|about|data|blob):/.test(u));
  check('no-console-errors', 'No console error, warning or script exception during the whole run', events.console.length === 0, events.console.slice(0, 5));
  check('no-network', 'The page made no request except to local files (' + events.network.length + ' requests, ' + events.failed.length + ' failed)', nonLocal.length === 0 && events.failed.length === 0, { nonLocal, failed: events.failed });

  /* ================= screenshots ================= */
  fs.mkdirSync(IMAGES, { recursive: true });
  const shots = [];
  async function shoot(name, query, width, height, setup) {
    await open(query, width, height);
    if (setup) await setup();
    await sleep(250);
    const size = await pageSize();
    const image = await page('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 } });
    const file = path.join(IMAGES, name + '.png');
    fs.writeFileSync(file, Buffer.from(image.data, 'base64'));
    shots.push({ file: 'reports/images/' + name + '.png', width: size.width, height: size.height, bytes: fs.statSync(file).size });
    console.log('saved ' + name + '.png ' + size.width + 'x' + size.height);
  }
  for (const lang of ['en', 'ar']) {
    for (const theme of ['light', 'dark']) {
      await shoot(lang + '-' + theme + '-wide', '?lang=' + lang + '&digits=latn&theme=' + theme, 1280, 900);
      await shoot(lang + '-' + theme + '-narrow', '?lang=' + lang + '&digits=latn&theme=' + theme, 390, 844);
    }
  }
  await shoot('ar-arabic-digits-wide', '?lang=ar&digits=arab&theme=light', 1280, 900);
  await shoot('en-table-open-narrow', '?lang=en&digits=latn&theme=light', 390, 844, async () => {
    await evaluate("document.querySelector('#chart-employees [data-action=\"toggle-table\"]').click(); document.getElementById('chart-employees').scrollIntoView(); true");
  });
  await shoot('ar-keyboard-focus-wide', '?lang=ar&digits=latn&theme=light', 1280, 900, async () => {
    await evaluate("document.querySelector('#chart-occupancy .pt[tabindex=\"0\"]').focus(); true");
    await press('ArrowLeft');
    await press('ArrowLeft');
  });
  const arFocus = await run(probes.probeFocus);
  check('focus-ring-in-screenshot-state', 'The Arabic keyboard-focus screenshot was taken with a chart point focused and its ring showing', arFocus.indicator && arFocus.label.indexOf('chart occupancy') === 0, arFocus);

  /* Last, because in headless Edge a Tab that leaves the page stops arrow, Home and End events from reaching it for the rest of the session. */
  await open('?lang=en&digits=latn&theme=light', 1280, 900);
  await evaluate("document.querySelector('#keyboard .table-wrap').focus(); true");
  await press('Tab');
  const afterLast = await run(probes.probeFocus);
  check('no-keyboard-trap', 'One more Tab after the last stop leaves the page content (no keyboard trap)', afterLast.label !== 'scrollable table', { after: afterLast.label });

  const summary = {
    browser: edgeVersion,
    note: 'Measured with a script in headless Microsoft Edge using real key events. No screen reader and no person was involved.',
    viewports: { wide: '1280 x 900', narrow: '390 x 844' },
    checks: checks,
    tabOrder: tabOrder,
    keyboardTests: { english: keyResultsEn, arabic: keyResultsAr },
    accessibleNames: accessibleNames,
    targetSizes: targets,
    overflow: overflow,
    requests: { total: events.network.length, notLocal: nonLocal.length, failed: events.failed.length },
    colours: { light: { used: colourRuns.light.used.length, unexpected: colourRuns.light.unexpected }, dark: { used: colourRuns.dark.used.length, unexpected: colourRuns.dark.unexpected } },
    print: { pdfPages: pdfPages },
    screenshots: shots
  };
  fs.writeFileSync(path.join(ROOT, 'reports', 'browser-check.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');

  await cdp.send('Browser.close').catch(() => {});
  started.child.kill();
  await sleep(500);
  try {
    fs.rmSync(started.profile, { recursive: true, force: true });
  } catch (error) {
    /* the profile folder is in the temp folder; a leftover is harmless */
  }
  const failed = checks.filter((c) => !c.pass);
  console.log('\n' + (checks.length - failed.length) + ' of ' + checks.length + ' browser checks passed.');
  if (failed.length) {
    console.log('Failed: ' + failed.map((c) => c.id).join(', '));
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { Cdp, launch, INDEX };
