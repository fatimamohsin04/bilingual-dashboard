/* Functions that run inside the page, in the browser. scripts/browser-check.js
   sends each one as text with Runtime.evaluate and reads back the JSON result.
   They only read the page; none of them changes it. */
'use strict';

function probeStructure() {
  const root = document.documentElement;
  const charts = [...document.querySelectorAll('.chart-card')].map((card) => {
    const svg = card.querySelector('svg.chart-svg');
    const title = svg && svg.querySelector('title');
    const desc = svg && svg.querySelector('desc');
    const points = [...card.querySelectorAll('.pt')];
    const button = card.querySelector('[data-action="toggle-table"]');
    const wrap = card.querySelector('.table-wrap');
    const status = card.querySelector('.status');
    return {
      id: card.getAttribute('data-chart'),
      title: title ? title.textContent.trim() : '',
      description: desc ? desc.textContent.trim().length : 0,
      points: points.length,
      pointsWithName: points.filter((p) => (p.getAttribute('aria-label') || '').length > 10).length,
      tabStops: points.filter((p) => p.getAttribute('tabindex') === '0').length,
      summaryLength: (card.querySelector('.summary') || { textContent: '' }).textContent.length,
      statusLive: status ? status.getAttribute('aria-live') : null,
      buttonControls: button ? button.getAttribute('aria-controls') : null,
      controlledTableExists: !!(button && document.getElementById(button.getAttribute('aria-controls'))),
      tableRows: card.querySelectorAll('tbody tr').length,
      tableHidden: wrap ? wrap.hidden : null
    };
  });
  return {
    lang: root.lang,
    dir: root.dir,
    title: document.title,
    headings: [...document.querySelectorAll('h1,h2,h3')].map((h) => Number(h.tagName[1])),
    landmarks: {
      banner: document.querySelectorAll('header').length,
      main: document.querySelectorAll('main').length,
      contentinfo: document.querySelectorAll('footer').length
    },
    skipTarget: !!document.querySelector(document.querySelector('.skip').getAttribute('href')),
    charts: charts,
    scrollWidth: root.scrollWidth,
    innerWidth: window.innerWidth,
    theme: root.getAttribute('data-theme')
  };
}

function probeColours() {
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  const names = ['--bg', '--surface', '--surface-2', '--ink', '--muted', '--link', '--accent', '--on-accent', '--border', '--rule', '--grid', '--axis', '--focus', '--s1', '--s2', '--s3'];
  const tokens = {};
  names.forEach((name) => {
    probe.style.color = 'var(' + name + ')';
    tokens[name] = getComputedStyle(probe).color;
  });
  probe.remove();
  const allowed = new Set(Object.values(tokens));
  const clear = (value) => !value || value === 'none' || value === 'transparent' || value === 'rgba(0, 0, 0, 0)' || value.indexOf('url(') === 0;
  const used = new Map();
  const note = (value, where) => {
    if (clear(value)) return;
    if (!used.has(value)) used.set(value, new Set());
    used.get(value).add(where);
  };
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('defs') || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || (rect.width === 0 && rect.height === 0)) return;
    const where = el.tagName.toLowerCase() + (el.getAttribute('class') ? '.' + el.getAttribute('class').split(' ')[0] : '');
    const isSvgShape = el instanceof SVGElement && el.tagName.toLowerCase() !== 'svg' && el.tagName.toLowerCase() !== 'g';
    if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) note(cs.color, where + ' text');
    if (cs.opacity !== '0') note(cs.backgroundColor, where + ' background');
    ['Top', 'Right', 'Bottom', 'Left'].forEach((side) => {
      if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') note(cs['border' + side + 'Color'], where + ' border');
    });
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) note(cs.outlineColor, where + ' outline');
    if (isSvgShape && !el.classList.contains('hit')) {
      if (el.tagName.toLowerCase() !== 'line') note(cs.fill, where + ' fill');
      if (parseFloat(cs.strokeWidth) > 0) note(cs.stroke, where + ' stroke');
    }
  });
  const unexpected = [...used.keys()].filter((v) => !allowed.has(v)).map((v) => ({ value: v, where: [...used.get(v)].slice(0, 4) }));
  return { tokens: tokens, usedCount: used.size, used: [...used.keys()].sort(), unexpected: unexpected };
}

function probeTargets() {
  const out = [];
  const add = (kind, label, rect) => out.push({ kind: kind, label: label, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 });
  document.querySelectorAll('.chip').forEach((chip) => {
    const input = chip.querySelector('input');
    add('option (radio)', input.name + '=' + input.value, chip.getBoundingClientRect());
  });
  document.querySelectorAll('button').forEach((b) => add('button', b.textContent.trim().slice(0, 30), b.getBoundingClientRect()));
  document.querySelectorAll('a[href]').forEach((a) => {
    if (a.classList.contains('skip')) return;
    add('link', a.textContent.trim().slice(0, 30), a.getBoundingClientRect());
  });
  document.querySelectorAll('.pt').forEach((pt) => {
    const hit = pt.querySelector('.hit');
    add('chart point', pt.getAttribute('data-chart') + ' #' + pt.getAttribute('data-index'), hit.getBoundingClientRect());
  });
  document.querySelectorAll('.table-wrap[tabindex="0"]').forEach((w) => {
    if (!w.hidden) add('scrollable table', w.getAttribute('aria-label').slice(0, 30), w.getBoundingClientRect());
  });
  return out;
}

function probeFocus() {
  const el = document.activeElement;
  if (!el || el === document.body) return { tag: 'body', label: '', indicator: false };
  const describe = (node) => {
    if (node.classList.contains('skip')) return 'skip link';
    if (node.matches('input[type="radio"]')) return 'option ' + node.name + '=' + node.value;
    if (node.classList.contains('pt')) return 'chart ' + node.getAttribute('data-chart') + ' point ' + node.getAttribute('data-index');
    if (node.matches('button')) return 'button "' + node.textContent.trim().slice(0, 24) + '"';
    if (node.classList.contains('table-wrap')) return 'scrollable table';
    if (node.matches('a')) return 'link "' + node.textContent.trim().slice(0, 24) + '"';
    return node.tagName.toLowerCase();
  };
  let indicator = false;
  let how = '';
  if (el.classList.contains('pt')) {
    const ring = el.querySelector('.ring');
    const cs = getComputedStyle(ring);
    indicator = cs.display !== 'none' && parseFloat(cs.strokeWidth) >= 2;
    how = 'ring stroke ' + cs.strokeWidth;
  } else if (el.matches('input[type="radio"]')) {
    const cs = getComputedStyle(el.nextElementSibling);
    indicator = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
    how = 'outline ' + cs.outlineWidth + ' ' + cs.outlineStyle;
  } else {
    const cs = getComputedStyle(el);
    indicator = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
    how = 'outline ' + cs.outlineWidth + ' ' + cs.outlineStyle;
  }
  return { tag: el.tagName.toLowerCase(), label: describe(el), indicator: indicator, how: how, focusVisible: el.matches(':focus-visible') };
}

function probeChart(id) {
  const card = document.getElementById('chart-' + id);
  const el = document.activeElement;
  const inside = !!(el && card.contains(el) && el.classList.contains('pt'));
  const status = card.querySelector('.status');
  return {
    focusedIndex: inside ? Number(el.getAttribute('data-index')) : null,
    series: inside && el.hasAttribute('data-series') ? Number(el.getAttribute('data-series')) : null,
    point: inside && el.hasAttribute('data-point') ? Number(el.getAttribute('data-point')) : null,
    label: inside ? el.getAttribute('aria-label') : null,
    status: status.textContent,
    statusMatchesFocus: inside && status.textContent === el.getAttribute('aria-label')
  };
}

function probeOverflow() {
  const root = document.documentElement;
  const limit = root.clientWidth;
  const offenders = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('.table-wrap') || el.closest('defs') || el.classList.contains('skip')) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.right > limit + 1 || r.left < -1) offenders.push(el.tagName.toLowerCase() + '.' + (el.getAttribute('class') || '') + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  return { scrollWidth: root.scrollWidth, clientWidth: limit, offenders: offenders.slice(0, 6) };
}

function probeVisibleText() {
  const texts = [...document.querySelectorAll('.vlabel, .tick, .kf-value, .kf-detail, td, .summary, .status')].map((n) => n.textContent).join(' ');
  return { latin: /[0-9]/.test(texts), arabicIndic: /[٠-٩]/.test(texts), sample: texts.slice(0, 80) };
}

function probeTimeAxis() {
  const xs = (series) =>
    [...document.querySelectorAll('#chart-occupancy .pt[data-series="' + series + '"]')]
      .sort((a, b) => Number(a.getAttribute('data-point')) - Number(b.getAttribute('data-point')))
      .map((pt) => {
        const r = pt.querySelector('.hit').getBoundingClientRect();
        return Math.round((r.left + r.right) / 2);
      });
  const tick = document.querySelector('#chart-occupancy .tick');
  const plot = document.querySelector('#chart-occupancy svg.chart-svg').getBoundingClientRect();
  const tickRect = tick.getBoundingClientRect();
  return { first: xs(0), second: xs(1), axisLabelCentre: Math.round((tickRect.left + tickRect.right) / 2), svgLeft: Math.round(plot.left), svgRight: Math.round(plot.right) };
}

function probeLayoutSides() {
  const controls = document.querySelector('.controls').getBoundingClientRect();
  const title = document.querySelector('.titles').getBoundingClientRect();
  const wrapRect = document.querySelector('.site-header .wrap').getBoundingClientRect();
  const firstChip = document.querySelector('.chip').getBoundingClientRect();
  const card = document.querySelector('.kf').getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(document.querySelector('.kf-label'));
  const label = range.getBoundingClientRect();
  return {
    wrapLeft: Math.round(wrapRect.left),
    wrapRight: Math.round(wrapRect.right),
    titleLeft: Math.round(title.left),
    titleRight: Math.round(title.right),
    controlsLeft: Math.round(controls.left),
    controlsRight: Math.round(controls.right),
    firstChipLeft: Math.round(firstChip.left),
    kfTextLeft: Math.round(label.left),
    kfTextRight: Math.round(label.right),
    kfCardLeft: Math.round(card.left),
    kfCardRight: Math.round(card.right),
    textAlign: getComputedStyle(document.querySelector('.kf-label')).textAlign
  };
}

function probeThemeValues() {
  const cs = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  return { bgToken: cs.getPropertyValue('--bg').trim(), inkToken: cs.getPropertyValue('--ink').trim(), bodyBackground: body.backgroundColor, bodyColor: body.color, colorScheme: cs.colorScheme };
}

function probePrint() {
  const visible = (selector) => {
    const el = document.querySelector(selector);
    return el ? getComputedStyle(el).display !== 'none' : false;
  };
  return {
    controlsVisible: visible('.controls'),
    skipVisible: getComputedStyle(document.querySelector('.skip')).position === 'absolute' && document.querySelector('.skip').getBoundingClientRect().top >= 0,
    statusVisible: visible('.status'),
    keyboardVisible: visible('#keyboard'),
    tablesVisible: [...document.querySelectorAll('.table-wrap')].filter((w) => w.closest('.chart-card')).every((w) => getComputedStyle(w).display !== 'none'),
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    surface: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()
  };
}

function probeMotion() {
  const btn = document.querySelector('.btn');
  const chip = document.querySelector('.chip span');
  const seconds = (value) => Math.max(...value.split(',').map((s) => parseFloat(s)));
  return { buttonTransition: seconds(getComputedStyle(btn).transitionDuration), chipTransition: seconds(getComputedStyle(chip).transitionDuration) };
}

module.exports = {
  probeStructure,
  probeColours,
  probeTargets,
  probeFocus,
  probeChart,
  probeOverflow,
  probeVisibleText,
  probeTimeAxis,
  probeLayoutSides,
  probeThemeValues,
  probePrint,
  probeMotion
};
