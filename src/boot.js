/* Runs in the head, before the page is drawn, so the saved language, direction
   and theme are already set on the first paint. */
(function () {
  'use strict';
  var BD = (window.BD = window.BD || {});
  var storage = null;
  try {
    storage = window.localStorage;
  } catch (error) {
    storage = null;
  }
  BD.storage = storage;
  BD.initialPrefs = BD.prefs.resolvePrefs({
    search: window.location.search,
    stored: BD.prefs.readStored(storage),
    browserLanguage: window.navigator.language
  });
  var root = document.documentElement;
  root.lang = BD.initialPrefs.lang;
  root.dir = BD.initialPrefs.lang === 'ar' ? 'rtl' : 'ltr';
  if (BD.initialPrefs.theme !== 'auto') root.setAttribute('data-theme', BD.initialPrefs.theme);
})();
