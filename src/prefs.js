/* Reader preferences: language, digit style and theme. A value in the address
   (?lang=ar&digits=arab&theme=dark) wins over the saved choice, and the saved
   choice wins over the browser language. Invalid values are ignored. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.prefs = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var ALLOWED = {
    lang: ['en', 'ar'],
    digits: ['latn', 'arab'],
    theme: ['auto', 'light', 'dark']
  };
  var STORAGE_PREFIX = 'bd.';

  function pick(name, candidates) {
    for (var i = 0; i < candidates.length; i += 1) {
      if (ALLOWED[name].indexOf(candidates[i]) >= 0) return candidates[i];
    }
    return null;
  }

  function queryValue(search, name) {
    var pattern = new RegExp('[?&]' + name + '=([^&#]*)');
    var match = pattern.exec(search || '');
    if (!match) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch (error) {
      return null;
    }
  }

  /* input: { search, stored, browserLanguage } */
  function resolvePrefs(input) {
    var stored = input.stored || {};
    var language = String(input.browserLanguage || '').toLowerCase();
    var fromBrowser = language.indexOf('ar') === 0 ? 'ar' : 'en';
    return {
      lang: pick('lang', [queryValue(input.search, 'lang'), stored.lang, fromBrowser]),
      digits: pick('digits', [queryValue(input.search, 'digits'), stored.digits, 'latn']),
      theme: pick('theme', [queryValue(input.search, 'theme'), stored.theme, 'auto'])
    };
  }

  /* Storage can be missing or throw (private windows, blocked site data). */
  function readStored(storage) {
    var result = {};
    Object.keys(ALLOWED).forEach(function (name) {
      try {
        result[name] = storage.getItem(STORAGE_PREFIX + name);
      } catch (error) {
        result[name] = null;
      }
    });
    return result;
  }

  function writeStored(storage, name, value) {
    if (!ALLOWED[name] || ALLOWED[name].indexOf(value) < 0) return false;
    try {
      storage.setItem(STORAGE_PREFIX + name, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  return { ALLOWED: ALLOWED, resolvePrefs: resolvePrefs, readStored: readStored, writeStored: writeStored };
});
