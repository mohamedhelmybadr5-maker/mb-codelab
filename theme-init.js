/* Runs before first paint so the saved theme never flashes. No data is collected. */
(function () {
  'use strict';
  var t = 'dark';
  try {
    var s = window.localStorage.getItem('mbc-theme');
    if (s === 'light' || s === 'dark') { t = s; }
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) { t = 'light'; }
  } catch (e) { /* storage blocked: stay dark */ }
  document.documentElement.setAttribute('data-theme', t);
})();
