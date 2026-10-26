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
 * The badge's look lives here too, so a new app needs nothing but those two lines: a
 * flat tab in the corner in a browser, a band following the screen's curve as a
 * home-screen app or on a computer. It goes first in <head>, so an app can still
 * move the badge with a rule of its own (some lift it to sit above their layout).
 */
(function () {
  'use strict';
  var el = document.getElementById('osmosis-ver');
  if (!el || el.dataset.badge) { return; }
  el.dataset.badge = '1';
  var baked = el.textContent.trim();
  var src = el.getAttribute('data-src') || '/version';
  var busy = false;

  // The look: a white tab on a light phone, a dark one on a dark phone, green, or red
  // when stale. As a home-screen app (and on a computer) the tab becomes a band that
  // follows the rounded corner, with the text tilted along it.
  var look = document.createElement('style');
  look.textContent =
    '#osmosis-ver{position:fixed;left:0;bottom:0;z-index:2147483000;margin:0 0 env(safe-area-inset-bottom,0px);padding:2px 5px;' +
    'border-top-right-radius:4px;background:#fff;border-top:1px solid rgba(0,0,0,.12);border-right:1px solid rgba(0,0,0,.12);' +
    'box-shadow:0 -1px 3px rgba(0,0,0,.06);font:600 10px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;' +
    'letter-spacing:.02em;color:#1a7f37}' +
    '#osmosis-ver.stale{color:#d1242f}' +
    '@media (prefers-color-scheme:dark){#osmosis-ver{background:#161B22;border-top-color:rgba(255,255,255,.14);' +
    'border-right-color:rgba(255,255,255,.14);box-shadow:none;color:#3fb950}#osmosis-ver.stale{color:#f87171}}' +
    '@media (display-mode:standalone),(hover:hover) and (pointer:fine){#osmosis-ver{--vb:rgba(255,255,255,.9);--vl:rgba(0,0,0,.12);' +
    'left:24px;bottom:24px;margin:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;font-size:11px;line-height:1;' +
    'color:#1a7f37;transform:translate(-50%,50%) rotate(45deg)}#osmosis-ver.stale{color:#cf222e}' +
    '#osmosis-ver::before{content:"";position:absolute;z-index:-1;left:50%;top:50%;width:150px;height:150px;margin:-129px 0 0 -75px;' +
    'border-radius:50%;background:radial-gradient(circle,transparent 45.5px,var(--vl) 46.5px,var(--vb) 47.5px);' +
    '-webkit-mask:conic-gradient(transparent 128deg,#000 150deg 210deg,transparent 232deg);' +
    'mask:conic-gradient(transparent 128deg,#000 150deg 210deg,transparent 232deg)}' +
    '@media (prefers-color-scheme:dark){#osmosis-ver{--vb:rgba(22,27,34,.92);--vl:rgba(255,255,255,.16);color:#3fb950}' +
    '#osmosis-ver.stale{color:#f87171}}}' +
    '@media (hover:hover) and (pointer:fine){#osmosis-ver{left:14px;bottom:14px}}';
  document.head.insertBefore(look, document.head.firstChild);

  // Tapping. "html body" outranks any app rule that turns taps off. A tap must not
  // select the text. The drawn band (::before) lets taps through to the page. On a
  // touch screen the text alone is about 21x11pt, too small to hit, so an invisible
  // area (::after) takes the tap: a 44pt circle (Apple's minimum) around the flat tab,
  // and as a home-screen app the whole rounded corner: everything between the screen's
  // edge and the centre of its curve, ~62pt along each edge and no further. On an
  // iPhone a thumb lands up and to the right of the text, so a strip hugging only the
  // edge sent most taps to the page behind (once to a session's Resume button).
  var css = document.createElement('style');
  css.textContent =
    'html body #osmosis-ver{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .15s;' +
    '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html body #osmosis-ver::before{pointer-events:none}' +
    '@media (pointer:coarse){html body #osmosis-ver::after{content:"";position:absolute;left:50%;top:50%;' +
    'width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;pointer-events:auto}}' +
    // A quarter of a circle centred where the band is (54px in from the text), radius 84,
    // between straight down and straight left: the corner square, never past it.
    '@media (display-mode:standalone) and (pointer:coarse){html body #osmosis-ver::after{width:168px;height:168px;' +
    'margin:-138px 0 0 -84px;border-radius:0;clip-path:path("M84 84L143.4 143.4A84 84 0 0 1 24.6 143.4Z")}}' +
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

  // TEMPORARY (2026-10-26): taps on the badge are hard to land on a real iPhone, which a
  // test browser cannot show. Every touch in the bottom-left corner is listed at the top of
  // the screen: where it landed, what it reached, and whether the badge's tap went through
  // or the phone took the touch back (cancelled). Remove once the cause is known.
  (function () {
    var box = null, lines = [], hideT = null;
    var name = function (n) {
      if (!n || !n.tagName) { return '?'; }
      if (n === el || el.contains(n)) { return 'BADGE'; }
      return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') +
        (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/)[0] : '');
    };
    var say = function (s) {
      if (!box) {
        box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:50%;top:120px;transform:translateX(-50%);z-index:2147483001;' +
          'pointer-events:none;background:rgba(0,0,0,.82);color:#fff;font:600 12px/1.45 ui-monospace,Menlo,monospace;' +
          'padding:8px 10px;border-radius:8px;white-space:pre;max-width:94vw;overflow:hidden';
        document.body.appendChild(box);
      }
      lines.push(s);
      if (lines.length > 7) { lines.shift(); }
      box.textContent = 'tap test  screen ' + innerWidth + 'x' + innerHeight + '\n' + lines.join('\n');
      box.style.display = '';
      clearTimeout(hideT);
      hideT = setTimeout(function () { box.style.display = 'none'; lines = []; }, 15000);
    };
    var live = null;
    var near = function (t) { return t.clientX < 170 && t.clientY > innerHeight - 170; };
    document.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0];
      if (!near(t)) { live = null; return; }
      live = { onBadge: name(e.target) === 'BADGE', clicked: false };
      say(Math.round(t.clientX) + ',' + Math.round(t.clientY) + ' -> ' + name(e.target));
    }, { passive: true, capture: true });
    document.addEventListener('touchcancel', function () {
      if (live) { say('   cancelled by the phone'); live = null; }
    }, { passive: true, capture: true });
    document.addEventListener('touchend', function () {
      var l = live;
      if (!l || !l.onBadge) { return; }
      setTimeout(function () { if (!l.clicked) { say('   no tap reached the badge'); } }, 700);
    }, { passive: true, capture: true });
    el.addEventListener('click', function () {
      if (live) { live.clicked = true; }
      say('   badge tapped OK');
    }, true);
  })();

  check();
  setInterval(check, 60000);
  // Also on coming back to the front (or out of the back-forward cache), so a reopened
  // home-screen app shows the right colour at once instead of up to a minute later.
  addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(); } });
})();
