/* MB CodeLab - static site script. No tracking, no cookies, no external requests. */
(function () {
  'use strict';

  var RELEASE_BASE = 'https://github.com/mohamedhelmybadr5-maker/mb-codelab/releases/download/';
  /* المسار الأساسي للموقع — بيشتغل على الدومين الرئيسي وعلى نسخة /mb-codelab/ */
  var BASE = (function () {
    var s = document.currentScript;
    if (s && s.src) { return s.src.split('?')[0].replace(/[^\/]*$/, ''); }
    return location.origin + '/';
  })();
  var SITE_CANONICAL = 'https://mb-codelab.pages.dev/';
  function appHref(id) { return BASE + 'app/' + encodeURIComponent(id); }
  var MAX_APK_BYTES = 200 * 1024 * 1024;

  /* ---------- tiny DOM helpers (text only, never HTML from data) ---------- */
  /* data written by the uploader can contain the literal string "null" */
  function clean(v) {
    if (v === null || v === undefined) { return ''; }
    var s = String(v).trim();
    if (s === 'null' || s === 'undefined' || s === 'NaN') { return ''; }
    return s;
  }

  function el(tag, opts, kids) {
    var n = document.createElement(tag);
    opts = opts || {};
    if (opts.className) { n.className = opts.className; }
    if (opts.text !== undefined && opts.text !== null) { n.textContent = String(opts.text); }
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (k) {
        var v = opts.attrs[k];
        if (v !== null && v !== undefined && v !== false) { n.setAttribute(k, String(v)); }
      });
    }
    if (kids) {
      (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
        if (c === null || c === undefined || c === false) { return; }
        n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return n;
  }

  /* Inline SVG icons are constant markup written here, never data from apps.json. */
  var ICONS = {
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4M12 17h.01"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4M8.6 13.4l6.8 4"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="m11 11 9 9M17 17l2-2M14 14l2-2"/></svg>'
  };

  function svg(markup) {
    var wrap = document.createElement('div');
    wrap.innerHTML = markup;
    return wrap.firstElementChild;
  }

  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }

  /* ---------- share ---------- */
  function wireShare(name, url) {
    var btn = document.getElementById('share-btn');
    var menu = document.getElementById('share-menu');
    if (!btn) { return; }
    var text = name + ' — ' + url;
    var wa = document.getElementById('share-wa');
    var fb = document.getElementById('share-fb');
    var cp = document.getElementById('share-copy');
    if (wa) { wa.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(text)); }
    if (fb) { fb.setAttribute('href', 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)); }
    function close() { if (menu) { menu.hidden = true; } btn.setAttribute('aria-expanded', 'false'); }
    function open() { if (menu) { menu.hidden = false; } btn.setAttribute('aria-expanded', 'true'); }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (navigator.share) {
        navigator.share({ title: name, text: name, url: url }).catch(function () { open(); });
        return;
      }
      if (menu && menu.hidden) { open(); } else { close(); }
    });
    if (cp) {
      cp.addEventListener('click', function () {
        var done = function () { cp.textContent = 'تم نسخ اللينك'; close(); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () {});
        }
      });
    }
    document.addEventListener('click', function (e) {
      if (menu && !menu.hidden && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { close(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); } });
  }

  /* ---------- theme ---------- */
  var root = document.documentElement;
  function paintThemeButton() {
    var btn = document.getElementById('theme-btn');
    if (!btn) { return; }
    var light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-pressed', light ? 'true' : 'false');
    btn.setAttribute('aria-label', light ? 'الوضع الداكن' : 'الوضع الفاتح');
    btn.setAttribute('title', light ? 'الوضع الداكن' : 'الوضع الفاتح');
  }
  function paintMeta() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) { m.setAttribute('content', root.getAttribute('data-theme') === 'light' ? '#f6f9fc' : '#080c12'); }
  }
  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { window.localStorage.setItem('mbc-theme', next); } catch (e) { /* ignore */ }
    paintThemeButton();
    paintMeta();
  }

  /* ---------- nav ---------- */
  function wireNav() {
    var btn = document.getElementById('menu-btn');
    var nav = document.getElementById('nav');
    if (btn && nav) {
      btn.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target && e.target.tagName === 'A') {
          nav.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    var themeBtn = document.getElementById('theme-btn');
    if (themeBtn) { themeBtn.addEventListener('click', toggleTheme); }
    paintThemeButton();
    paintMeta();
    var year = document.getElementById('year');
    if (year) { year.textContent = String(new Date().getFullYear()); }
  }

  /* ---------- reveal on scroll ---------- */
  var revealObserver = null;
  function observeReveals(scope) {
    var items = (scope || document).querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(items, function (n) { n.classList.add('in'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    }
    Array.prototype.forEach.call(items, function (n) { revealObserver.observe(n); });
  }

  /* ---------- data ---------- */
  function loadData() {
    return fetch(BASE + 'apps.json', { credentials: 'omit', cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      });
  }

  function loadSite() {
    return fetch(BASE + 'site.json', { credentials: 'omit', cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      });
  }

  /* Site texts come from site.json; every value is written with textContent. */
  function applySite(site) {
    if (!site || typeof site !== 'object') { return; }
    function put(sel, value) {
      if (typeof value !== 'string' || !value.trim()) { return; }
      var nodes = document.querySelectorAll(sel);
      for (var i = 0; i < nodes.length; i++) { nodes[i].textContent = value; }
    }
    put('[data-site="site.name"]', site.name);
    put('[data-site="site.tagline"]', site.tagline);
    var hero = site.hero || {};
    put('[data-site="hero.t1"]', hero.t1);
    put('[data-site="hero.t2"]', hero.t2);
    put('[data-site="hero.t3"]', hero.t3);
    put('[data-site="hero.lead"]', hero.lead);
    put('[data-site="footer.text"]', site.footer);

    var dev = site.developer || {};
    put('[data-site="dev.name"]', dev.name);
    put('[data-site="dev.role"]', dev.role);
    put('[data-site="dev.bio"]', dev.bio);
    var links = document.querySelectorAll('[data-dev-link]');
    for (var j = 0; j < links.length; j++) {
      var kind = links[j].getAttribute('data-dev-link');
      var val = typeof dev[kind] === 'string' ? dev[kind].trim() : '';
      if (!val) { links[j].setAttribute('hidden', ''); continue; }
      var href = '';
      if (kind === 'email') { href = 'mailto:' + val; }
      else if (kind === 'phone') { href = 'tel:' + val.replace(/[^0-9+]/g, ''); }
      else if (kind === 'telegram') { href = val.indexOf('http') === 0 ? val : 'https://t.me/' + val.replace(/^@/, ''); }
      else if (kind === 'whatsapp') { href = 'https://wa.me/' + val.replace(/[^0-9]/g, ''); }
      else if (kind === 'facebook') { href = val.indexOf('http') === 0 ? val : 'https://www.facebook.com/' + val.replace(/^@/, ''); }
      else { continue; }
      links[j].setAttribute('href', href);
      if (kind !== 'facebook') { links[j].textContent = val; }
      links[j].removeAttribute('hidden');
    }

    var order = site.sections;
    if (Object.prototype.toString.call(order) === '[object Array]' && order.length) {
      var nodes = document.querySelectorAll('[data-section]');
      if (nodes.length) {
        var parent = nodes[0].parentNode;
        var byKey = {};
        for (var k = 0; k < nodes.length; k++) { byKey[nodes[k].getAttribute('data-section')] = nodes[k]; }
        var placed = [];
        for (var q = 0; q < order.length; q++) {
          var node = byKey[order[q]];
          if (node && placed.indexOf(node) === -1) { placed.push(node); }
        }
        for (var m = 0; m < nodes.length; m++) { if (placed.indexOf(nodes[m]) === -1) { placed.push(nodes[m]); } }
        for (var n = 0; n < placed.length; n++) { parent.appendChild(placed[n]); }
      }
    }
  }

  /* Display order is the owner's order field, then name. */
  function sortApps(list) {
    return list.slice().sort(function (a, b) {
      var ao = typeof a.order === 'number' ? a.order : 1e9;
      var bo = typeof b.order === 'number' ? b.order : 1e9;
      if (ao !== bo) { return ao - bo; }
      return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
    });
  }

  /* Real download counts, straight from the release assets. Nothing is estimated. */
  function loadCounts() {
    return fetch('https://api.github.com/repos/mohamedhelmybadr5-maker/mb-codelab/releases?per_page=100', {
      credentials: 'omit',
      headers: { 'Accept': 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) { return null; }
      return r.json();
    }).then(function (list) {
      if (!list || !list.length) { return null; }
      var map = {};
      list.forEach(function (rel) {
        var sum = 0;
        (rel.assets || []).forEach(function (a) { sum += (a.download_count || 0); });
        map[rel.tag_name] = sum;
      });
      return map;
    }).catch(function () { return null; });
  }

  function countFor(counts, app) {
    if (!counts) { return null; }
    var total = 0;
    var seen = false;
    (app.versions || []).forEach(function (v) {
      if (v && v.tag && counts[v.tag] !== undefined) { total += counts[v.tag]; seen = true; }
    });
    if (!seen && app.download && app.download.url) {
      var tag = String(app.download.url).split('/releases/download/')[1];
      tag = tag ? tag.split('/')[0] : '';
      if (tag && counts[tag] !== undefined) { total += counts[tag]; seen = true; }
    }
    return seen ? total : null;
  }

  function countPill(n) {
    if (n === null || n === undefined) { return null; }
    return el('span', { className: 'pill', text: n + ' تحميل', attrs: { title: 'عدد تحميلات حقيقي من عدّاد الاستضافة' } });
  }

  function normalize(s) {
    return String(s === null || s === undefined ? '' : s)
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .trim();
  }

  function validSize(bytes) {
    return typeof bytes === 'number' && isFinite(bytes) && bytes > 1024 && bytes <= MAX_APK_BYTES;
  }

  /* Only GitHub release .apk links for this repo are ever rendered as a download. */
  function safeApkUrl(url) {
    if (typeof url !== 'string' || url.indexOf(RELEASE_BASE) !== 0) { return null; }
    var rest = url.slice(RELEASE_BASE.length);
    if (!/^[A-Za-z0-9][A-Za-z0-9._\/-]*\.apk$/.test(rest) || rest.indexOf('..') !== -1) { return null; }
    return url;
  }

  function appDownload(app) {
    var url = safeApkUrl(app && app.download ? app.download.url : null);
    if (!url) { return null; }
    if (!validSize(app.sizeBytes)) { return null; }
    return url;
  }

  function categoryLabel(data, id) {
    var list = data.categories || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { return list[i].label; }
    }
    return 'تطبيق';
  }

  /* ---------- cards ---------- */
  function appIcon(app, cls) {
    var box = el('div', { className: cls || 'app-icon' });
    var src = typeof app.icon === 'string' ? app.icon : '';
    if (/^[A-Za-z0-9._-]+\.(png|jpg|jpeg|webp)$/.test(src)) {
      var img = el('img', {
        attrs: { src: src, alt: 'أيقونة ' + app.name, width: '60', height: '60', loading: 'lazy', decoding: 'async' }
      });
      box.appendChild(img);
    } else {
      var letter = String(app.name || '?').trim().charAt(0);
      box.appendChild(el('div', { className: 'icon-fallback', text: letter, attrs: { 'aria-hidden': 'true' } }));
    }
    return box;
  }

  function downloadButton(app, block) {
    var url = appDownload(app);
    if (url) {
      var meta = [app.sizeLabel, app.version ? 'إصدار ' + app.version : ''].filter(Boolean).join(' · ');
      return el('a', {
        className: 'btn btn-primary btn-dl' + (block ? ' btn-block' : ''),
        attrs: { href: url, rel: 'noopener noreferrer', download: app.download.fileName || '', 'aria-label': 'تحميل ' + app.name + ' APK' }
      }, [
        el('span', { className: 'btn-dl-main' }, [svg(ICONS.download), document.createTextNode('تحميل APK')]),
        meta ? el('small', { text: meta }) : null
      ]);
    }
    return el('span', {
      className: 'pill soon' + (block ? ' pill-block' : ''),
      text: 'قريب',
      attrs: { title: 'التطبيق لسه مش منشور للتحميل' }
    });
  }

  function appCard(app, data) {
    var card = el('article', { className: 'app-card reveal' });
    var top = el('div', { className: 'app-card-top' }, [
      appIcon(app),
      el('div', {}, [
        el('h3', { text: app.name }),
        el('p', { className: 'tagline', text: app.tagline })
      ])
    ]);
    var meta = el('div', { className: 'card-meta' });
    meta.appendChild(el('span', { className: 'pill accent', text: categoryLabel(data, app.category) }));
    if (app.featured === true) { meta.appendChild(el('span', { className: 'pill accent', text: 'مميز' })); }
    var c = countPill(countFor(window.__mbCounts || null, app));
    if (c) { meta.appendChild(c); }

    var action = el('div', { className: 'card-action' }, [downloadButton(app, true)]);

    card.appendChild(top);
    card.appendChild(meta);
    card.appendChild(action);
    card.appendChild(el('a', {
      className: 'card-link',
      attrs: { href: appHref(app.id), 'aria-label': 'تفاصيل ' + app.name }
    }));
    return card;
  }

  function skeletons(grid, count) {
    clear(grid);
    for (var i = 0; i < count; i++) {
      grid.appendChild(el('div', { className: 'app-card skeleton', attrs: { 'aria-hidden': 'true' } }, [
        el('div', { className: 'sk-row' }, [
          el('div', { className: 'sk sk-icon' }),
          el('div', { className: 'sk-lines' }, [el('div', { className: 'sk sk-line' }), el('div', { className: 'sk sk-line short' })])
        ]),
        el('div', { className: 'sk sk-line' }),
        el('div', { className: 'sk sk-line short' })
      ]));
    }
  }

  function errorBox(msg) {
    return el('div', { className: 'empty' }, [el('p', { text: msg })]);
  }

  /* ---------- page: home ---------- */
  function initHome() {
    var grid = document.getElementById('latest-grid');
    var heroDl = document.getElementById('hero-dl');
    if (!grid) { return; }
    skeletons(grid, 3);
    Promise.all([loadData(), loadCounts()]).then(function (pair) {
      var data = pair[0];
      window.__mbCounts = pair[1];
      var apps = sortApps(data.apps || []);
      clear(grid);
      apps.forEach(function (app) { grid.appendChild(appCard(app, data)); });
      if (heroDl) {
        var main = apps.filter(function (a) { return a.id === 'albader'; })[0];
        var url = main ? appDownload(main) : null;
        if (url) { heroDl.setAttribute('href', url); heroDl.setAttribute('rel', 'noopener noreferrer'); }
        else { heroDl.hidden = true; }
      }
      observeReveals(grid);
    }).catch(function () {
      clear(grid);
      grid.appendChild(errorBox('تعذّر تحميل بيانات التطبيقات. حدّث الصفحة وجرّب تاني.'));
    });
  }

  /* ---------- page: apps ---------- */
  function initApps() {
    var grid = document.getElementById('apps-grid');
    if (!grid) { return; }
    var chipsBox = document.getElementById('chips');
    var input = document.getElementById('search');
    var count = document.getElementById('result-count');
    var moreWrap = document.getElementById('more-wrap');
    var moreBtn = document.getElementById('more-btn');
    var moreHint = document.getElementById('more-hint');
    var data = null;
    var active = 'all';
    var PAGE = 12;
    var shown = PAGE;

    skeletons(grid, 4);

    function render() {
      var q = normalize(input ? input.value : '');
      var all = sortApps(data.apps || []);
      var list = all.filter(function (app) {
        if (active !== 'all' && app.category !== active) { return false; }
        if (!q) { return true; }
        var hay = [app.name, app.tagline, app.description, (app.features || []).join(' '), categoryLabel(data, app.category)].join(' ');
        return normalize(hay).indexOf(q) !== -1;
      });
      clear(grid);
      if (!list.length) {
        grid.appendChild(el('div', { className: 'empty' }, [el('p', { text: 'مفيش تطبيق بالاسم ده. جرّب كلمة تانية أو اختار «الكل».' })]));
      } else {
        list.slice(0, shown).forEach(function (app) { grid.appendChild(appCard(app, data)); });
      }
      if (count) { count.textContent = list.length + ' من ' + all.length + ' تطبيق'; }
      if (moreWrap && moreBtn && moreHint) {
        var rest = Math.max(0, list.length - shown);
        if (rest > 0) {
          moreWrap.removeAttribute('hidden');
          moreBtn.textContent = 'حمّل المزيد (' + rest + ')';
          moreHint.textContent = 'بيظهر ' + Math.min(shown, list.length) + ' من ' + list.length;
        } else {
          moreWrap.setAttribute('hidden', '');
          moreHint.textContent = '';
        }
      }
      observeReveals(grid);
    }

    function buildChips() {
      if (!chipsBox) { return; }
      clear(chipsBox);
      var all = el('button', { className: 'chip', text: 'الكل', attrs: { type: 'button', 'aria-pressed': 'true', 'data-cat': 'all' } });
      chipsBox.appendChild(all);
      (data.categories || []).forEach(function (c) {
        chipsBox.appendChild(el('button', {
          className: 'chip', text: c.label,
          attrs: { type: 'button', 'aria-pressed': 'false', 'data-cat': c.id }
        }));
      });
      chipsBox.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.chip') : null;
        if (!btn) { return; }
        active = btn.getAttribute('data-cat') || 'all';
        shown = PAGE;
        Array.prototype.forEach.call(chipsBox.querySelectorAll('.chip'), function (c) {
          c.setAttribute('aria-pressed', c === btn ? 'true' : 'false');
        });
        render();
      });
    }

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        shown += PAGE;
        render();
      });
    }

    Promise.all([loadData(), loadCounts()]).then(function (pair) {
      var d = pair[0];
      window.__mbCounts = pair[1];
      data = d;
      buildChips();
      render();
      if (input) {
        var t = null;
        input.addEventListener('input', function () {
          window.clearTimeout(t);
          shown = PAGE;
          t = window.setTimeout(render, 120);
        });
      }
    }).catch(function () {
      clear(grid);
      grid.appendChild(errorBox('تعذّر تحميل بيانات التطبيقات. حدّث الصفحة وجرّب تاني.'));
    });
  }

  /* ---------- page: app detail ---------- */
  function specRow(label, value) {
    var v = clean(value);
    if (v === '') { return null; }
    return el('div', {}, [el('dt', { text: label }), el('dd', { text: v })]);
  }

  function initApp() {
    var host = document.getElementById('app-detail');
    if (!host) { return; }
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var staticId = host.getAttribute('data-app-id');
    if (staticId && !id) {
      /* الصفحة الثابتة متولّدة بالكامل في HTML — بنوصل المشاركة بس ونحط الكانونيكال */
      var canon = document.querySelector('link[rel="canonical"]');
      if (canon) { canon.setAttribute('href', SITE_CANONICAL + 'app/' + encodeURIComponent(staticId)); }
      var h1 = host.querySelector('h1');
      wireShare(h1 ? h1.textContent : document.title, appHref(staticId));
      return;
    }

    Promise.all([loadData(), loadCounts()]).then(function (pair) {
      var data = pair[0];
      window.__mbCounts = pair[1];
      var app = null;
      (data.apps || []).forEach(function (a) { if (a.id === id) { app = a; } });
      if (!app) {
        clear(host);
        host.appendChild(el('div', { className: 'empty' }, [
          el('h2', { text: 'التطبيق مش موجود' }),
          el('p', { text: 'يمكن اللينك قديم أو التطبيق اتشال من القائمة.' }),
          el('p', {}, [el('a', { className: 'link-more', href: 'apps.html', text: 'ارجع لكل التطبيقات' })])
        ]));
        return;
      }
      document.title = app.name + ' — تحميل APK | MB CodeLab';
      var canonLink = document.querySelector('link[rel="canonical"]');
      if (!canonLink) {
        canonLink = el('link', { attrs: { rel: 'canonical' } });
        document.head.appendChild(canonLink);
      }
      var canonTarget = SITE_CANONICAL + 'app/' + encodeURIComponent(app.id);
      canonLink.setAttribute('href', canonTarget);
      /* لو الصفحة الثابتة لسه مش متولّدة (تطبيق جديد)، الكانونيكال يرجع للّينك الحالي */
      fetch(appHref(app.id), { method: 'HEAD', credentials: 'omit', cache: 'no-store' }).then(function (r) {
        if (!r || !r.ok) { canonLink.setAttribute('href', location.href.split('#')[0]); }
      }).catch(function () { canonLink.setAttribute('href', location.href.split('#')[0]); });
      var desc = document.querySelector('meta[name="description"]');
      if (desc) { desc.setAttribute('content', app.tagline); }
      clear(host);

      var url = appDownload(app);
      var shareWrap = el('div', { className: 'share-wrap' }, [
        el('button', { className: 'btn btn-ghost', attrs: { id: 'share-btn', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' } },
          [svg(ICONS.share), document.createTextNode('مشاركة التطبيق')]),
        el('div', { className: 'share-menu', attrs: { id: 'share-menu', hidden: 'hidden' } }, [
          el('a', { text: 'واتساب', attrs: { id: 'share-wa', href: '#', target: '_blank', rel: 'noopener noreferrer' } }),
          el('a', { text: 'فيسبوك', attrs: { id: 'share-fb', href: '#', target: '_blank', rel: 'noopener noreferrer' } }),
          el('button', { text: 'نسخ اللينك', attrs: { type: 'button', id: 'share-copy' } })
        ])
      ]);
      var cta = el('div', { className: 'detail-cta' }, [downloadButton(app, true), shareWrap]);
      if (!url) {
        cta.appendChild(el('small', { text: 'لسه مش منشور للتحميل' }));
      }

      var hero = el('section', { className: 'detail-hero' }, [
        appIcon(app, 'detail-icon'),
        el('div', {}, [
          el('h1', { text: app.name }),
          el('p', { className: 'tagline', text: app.tagline }),
          el('div', { className: 'detail-meta' }, [
            el('span', { className: 'pill accent', text: categoryLabel(data, app.category) }),
            app.version ? el('span', { className: 'pill', text: 'إصدار ' + app.version }) : null,
            app.sizeLabel ? el('span', { className: 'pill', text: app.sizeLabel }) : null,
            app.minAndroid ? el('span', { className: 'pill', text: 'أندرويد ' + app.minAndroid + '+' }) : null
          ])
        ]),
        cta
      ]);
      host.appendChild(hero);
      wireShare(app.name, appHref(app.id));

      if (url) {
        var bar = el('div', { className: 'dl-bar' }, [
          el('div', { className: 'dl-bar-text' }, [
            el('strong', { text: app.name }),
            el('span', { text: (app.sizeLabel || '') + (app.version ? ' · إصدار ' + app.version : '') })
          ]),
          el('a', {
            className: 'btn btn-primary',
            attrs: { href: url, rel: 'noopener noreferrer', download: app.download.fileName || '', 'aria-label': 'تحميل ' + app.name }
          }, [svg(ICONS.download), document.createTextNode('تحميل')])
        ]);
        document.body.appendChild(bar);
        document.body.classList.add('has-dl-bar');
      }

      var main = el('div', { className: 'split' });
      var left = el('div', {});
      var right = el('div', {});

      left.appendChild(el('section', { className: 'panel reveal' }, [
        el('h2', {}, [svg(ICONS.list), document.createTextNode('نبذة')]),
        el('p', { className: 'tagline', text: app.description })
      ]));

      if ((app.features || []).length) {
        var fl = el('ul', { className: 'feature-list' });
        app.features.forEach(function (f) {
          fl.appendChild(el('li', {}, [svg(ICONS.check), el('span', { text: f })]));
        });
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.spark), document.createTextNode('المميزات')]), fl
        ]));
      }

      if (app.permissions && app.permissions.length) {
        var table = el('table', { className: 'perm' });
        table.appendChild(el('thead', {}, [el('tr', {}, [
          el('th', { text: 'الإذن' }), el('th', { text: 'ليه محتاجه' })
        ])]));
        var tb = el('tbody');
        app.permissions.forEach(function (p) {
          tb.appendChild(el('tr', {}, [
            el('td', {}, [el('strong', { text: p.label }), el('br'), el('code', { text: p.name })]),
            el('td', { text: p.why })
          ]));
        });
        table.appendChild(tb);
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.key), document.createTextNode('الأذونات وسببها')]), table
        ]));
      } else if (app.permissions === null) {
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.key), document.createTextNode('الأذونات وسببها')]),
          el('p', { className: 'tagline', text: 'قائمة الأذونات هتتضاف مع نشر التطبيق.' })
        ]));
      } else {
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.shield), document.createTextNode('الأذونات وسببها')]),
          el('p', { className: 'tagline', text: 'التطبيق ده مش بيطلب أي صلاحية.' })
        ]));
      }

      var logItems = (app.changelog || []).filter(function (c) {
        return clean(c.version) !== '' && ((c.notes || []).filter(function (n) { return clean(n) !== ''; }).length > 0 || clean(c.date) !== '');
      });
      if (logItems.length) {
        var tl = el('div', { className: 'timeline' });
        logItems.forEach(function (c) {
          var item = el('div', { className: 'tl-item' });
          var when = clean(c.date);
          item.appendChild(el('div', { className: 'tl-head' }, [
            el('strong', { text: 'الإصدار ' + clean(c.version) }),
            when ? el('time', { text: when }) : null
          ]));
          var notes = (c.notes || []).filter(function (n) { return clean(n) !== ''; });
          if (notes.length) {
            var ul = el('ul');
            notes.forEach(function (n) { ul.appendChild(el('li', { text: clean(n) })); });
            item.appendChild(ul);
          }
          tl.appendChild(item);
        });
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.clock), document.createTextNode('سجل التحديثات')]), tl
        ]));
      }

      if ((app.screenshots || []).length) {
        var shots = el('div', { className: 'shots' });
        app.screenshots.forEach(function (s) {
          if (/^[A-Za-z0-9._-]+\.(png|jpg|jpeg|webp)$/.test(s)) {
            shots.appendChild(el('img', { attrs: { src: s, alt: 'صورة من ' + app.name, loading: 'lazy', decoding: 'async' } }));
          }
        });
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.spark), document.createTextNode('صور من التطبيق')]), shots
        ]));
      }

      var vers = Array.isArray(app.versions) ? app.versions.filter(function (v) {
        return v && safeApkUrl(v.url);
      }) : [];
      if (vers.length > 1) {
        var vlist = el('div', { className: 'timeline' });
        vers.forEach(function (v, i) {
          var row = el('div', { className: 'tl-item' });
          row.appendChild(el('div', { className: 'tl-head' }, [
            el('strong', { text: 'الإصدار ' + v.version + (i === 0 ? ' (الأحدث)' : '') }),
            v.date ? el('time', { text: v.date }) : null
          ]));
          var per = (window.__mbCounts && v.tag && window.__mbCounts[v.tag] !== undefined) ? window.__mbCounts[v.tag] : null;
          row.appendChild(el('p', { className: 'tagline', text: [clean(v.sizeLabel), per === null ? '' : per + ' تحميل', clean(v.date)].filter(function (s) { return s; }).join(' · ') }));
          row.appendChild(el('a', {
            className: 'btn btn-ghost',
            text: 'تحميل ' + v.version,
            attrs: { href: safeApkUrl(v.url), rel: 'noopener noreferrer', download: v.fileName || '' }
          }));
          vlist.appendChild(row);
        });
        left.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.download), document.createTextNode('كل الإصدارات')]), vlist
        ]));
      }

      var specs = el('dl', { className: 'specs' });
      [
        specRow('الإصدار', app.version),
        (function () { var n = countFor(window.__mbCounts || null, app); return n === null ? null : specRow('التحميلات', n + ' تحميل'); })(),
        specRow('الحجم', app.sizeLabel),
        specRow('آخر تحديث', app.updated),
        specRow('أقل إصدار أندرويد', app.minAndroid ? app.minAndroid + '+' : null),
        specRow('اسم الحزمة', app.package)
      ].forEach(function (row) { if (row) { specs.appendChild(row); } });
      right.appendChild(el('section', { className: 'panel reveal' }, [
        el('h2', {}, [svg(ICONS.shield), document.createTextNode('بيانات التطبيق')]), specs
      ]));

      if (app.sha256) {
        right.appendChild(el('section', { className: 'panel reveal' }, [
          el('h2', {}, [svg(ICONS.key), document.createTextNode('بصمة الملف')]),
          el('p', { className: 'tagline', text: 'SHA-256 للملف اللي هتحمّله — تقدر تتأكد منه بعد التحميل.' }),
          el('p', {}, [el('code', { className: 'hash', text: app.sha256 })])
        ]));
      }

      var note = el('div', { className: 'note' }, [
        svg(ICONS.warn),
        el('p', { text: 'التطبيق بيتثبّت من برّه المتجر، فيظهر تحذير «تثبيت من مصدر غير معروف» — اسمح بيه للتطبيق ده بس.' })
      ]);
      right.appendChild(note);
      right.appendChild(el('p', { className: 'panel-note' }, [
        el('a', { className: 'link-more', href: 'install.html' }, [
          document.createTextNode('طريقة التثبيت خطوة بخطوة'), svg(ICONS.arrow)
        ])
      ]));

      main.appendChild(left);
      main.appendChild(right);
      host.appendChild(main);

      var foot = el('section', { className: 'panel reveal download-foot' }, [
        el('div', {}, [
          el('h2', { text: 'نزّل ' + app.name }),
          el('p', { className: 'tagline', text: url ? (app.sizeLabel + ' · إصدار ' + app.version) : 'التطبيق لسه مش منشور للتحميل — هيتضاف هنا أول ما ينزل.' })
        ]),
        downloadButton(app, false)
      ]);
      host.appendChild(foot);

      observeReveals(host);
    }).catch(function () {
      clear(host);
      host.appendChild(errorBox('تعذّر تحميل بيانات التطبيق. حدّث الصفحة وجرّب تاني.'));
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wireNav();
    loadSite().then(applySite).catch(function () { /* the page keeps its own defaults */ });
    observeReveals(document);
    initHome();
    initApps();
    initApp();
  });
})();
