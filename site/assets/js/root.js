// Root page: send the visitor to their language. The page works without JS (three links).
(function () {
  'use strict';
  var LANGS = ['en', 'ru', 'kk'];
  var stored = null;
  try { stored = localStorage.getItem('lang'); } catch (e) { stored = null; }
  var target = null;
  if (stored && LANGS.indexOf(stored) !== -1) {
    target = stored;
  } else {
    var prefs = [];
    if (navigator.languages) prefs = Array.prototype.slice.call(navigator.languages);
    if (navigator.language) prefs.push(navigator.language);
    for (var i = 0; i < prefs.length && !target; i++) {
      var parts = String(prefs[i]).toLowerCase().split('-');
      for (var j = 0; j < parts.length; j++) {
        if (LANGS.indexOf(parts[j]) !== -1) { target = parts[j]; break; }
      }
    }
  }
  // Unsupported browser language: English (the chooser stays visible if the redirect fails).
  window.location.replace((target || 'en') + '/');
})();
