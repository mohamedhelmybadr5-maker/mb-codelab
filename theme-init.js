/* Runs before first paint so the page never flashes the wrong theme.
   The site opens light for everyone; a visitor who picked dark keeps it. */
(function () {
  'use strict';
  var t = 'light';
  try {
    var s = window.localStorage.getItem('mbc-theme');
    if (s === 'light' || s === 'dark') { t = s; }
  } catch (e) { /* storage blocked: stay light */ }
  document.documentElement.setAttribute('data-theme', t);
})();
