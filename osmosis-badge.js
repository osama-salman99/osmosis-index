/*
 * The fleet's version badge, shared by every example.test app. Each page carries
 *   <div id="osmosis-ver">v12</div>
 *   <script src="https://example.test/osmosis-badge.js"></script>
 * with the version baked in at build time; this script does the rest. It asks the
 * app which version is running (data-src on the badge, /version by default) every
 * minute and whenever the page comes back to the front, and turns the badge red when
 * this page is older than what is running.
 *
 * Tapping the badge checks straight away. If a newer version is running it reloads
 * the page, fetching the page, its scripts and its stylesheets fresh first so the
 * reload cannot come back from a cache. If not, it only checks.
 *
 * Each app keeps its own badge look; this only adds what tapping needs.
 */
(function () {
  'use strict';
  var el = document.getElementById('osmosis-ver');
  if (!el || el.dataset.badge) { return; }
  el.dataset.badge = '1';
  var baked = el.textContent.trim();
  var src = el.getAttribute('data-src') || '/version';
  var busy = false;

  // "html body" outranks each app's own #osmosis-ver rules, which turn taps off.
  // A tap must not select the text, and only the chip itself is tappable: the curved
  // band some apps draw behind it (::before) lets taps through to the page.
  var css = document.createElement('style');
  css.textContent =
    'html body #osmosis-ver{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .15s;' +
    '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html body #osmosis-ver::before,html body #osmosis-ver::after{pointer-events:none}' +
    'html body #osmosis-ver:active,html body #osmosis-ver.checking{opacity:.45}' +
    '@media (hover:hover) and (pointer:fine){html body #osmosis-ver:hover{opacity:.75}}';
  document.head.appendChild(css);
  // iOS only applies :active (the pressed look) once some touch listener exists.
  document.addEventListener('touchstart', function () {}, { passive: true });

  el.title = 'Version ' + baked;

  // Resolves to true (newer version running), false (this is the latest) or null (unknown).
  function check() {
    var url = src + (src.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now();
    return fetch(url, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.version) { return null; }
        var stale = d.version !== baked;
        el.classList.toggle('stale', stale);
        el.title = stale
          ? 'Version ' + d.version + ' is out; tap to update'
          : 'Version ' + baked + ' (latest); tap to check';
        return stale;
      })
      .catch(function () { return null; });
  }

  function update() {
    var urls = [location.href];
    document.querySelectorAll('script[src],link[rel~="stylesheet"][href]').forEach(function (n) {
      var u = n.src || n.href;
      if (u && u.indexOf(location.origin + '/') === 0) { urls.push(u); }
    });
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'reload', credentials: 'same-origin' }).catch(function () {});
    });
    if (window.caches) {
      jobs.push(caches.keys().then(function (ks) {
        return Promise.all(ks.map(function (k) { return caches.delete(k); }));
      }).catch(function () {}));
    }
    // Reload once everything is fresh, or after 4 s whatever happens.
    var go = function () { location.reload(); };
    Promise.all(jobs).then(go);
    setTimeout(go, 4000);
  }

  el.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) { return; }
    busy = true;
    el.classList.add('checking');
    var started = Date.now();
    check().then(function (stale) {
      if (stale) { update(); return; }
      // Keep the dimmed look long enough to see that a check happened.
      setTimeout(function () {
        el.classList.remove('checking');
        busy = false;
      }, Math.max(0, 400 - (Date.now() - started)));
    });
  });

  check();
  setInterval(check, 60000);
  // Also on coming back to the front (or out of the back-forward cache), so a reopened
  // home-screen app shows the right colour at once instead of up to a minute later.
  addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(); } });
})();
