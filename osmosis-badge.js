/*
 * The version badge, shared by every app of the site. Each page carries
 *   <div id="osmosis-ver">v12</div>
 *   <script src="https://example.org/osmosis-badge.js"></script>   (the site's own address)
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
  // when stale. As a home-screen app and on a computer the tab becomes a band that follows
  // the rounded corner, with the text tilted along it.
  // A tablet (a touch screen whose short side is at least 600; phones are 360-440) shows the
  // page right into the screen's corner, but a much tighter one than a phone's: about 15px on
  // one tablet, where the band floated inside it . There the badge is a
  // pill set 5px in from both edges, its 10px curve running alongside the screen's. Android's installed app
  // draws the page under the gesture bar and reports the bar as the bottom safe area: the pill stands above it.
  var tablet = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) >= 600;
  var curved = tablet ? '@media not all' : '@media (display-mode:standalone),(hover:hover) and (pointer:fine)';
  // Only the text is tilted. The band and its tap area are upright boxes in the screen's corner, 24px out from the
  // middle of the text, and stop at the screen's edge. They once turned with the text, and a corner of the turned tap
  // area hung 57px below the screen: an app that places the badge inside its page could then be pushed up by those
  // 57px, and an iPhone left it there. The curve's centre is 38.2px up and to the right of the text's middle.
  function corner(size) { return 'margin:' + (24 - size) + 'px 0 0 -24px;'; }
  var text = document.createElement('span');
  text.textContent = baked;
  el.textContent = '';
  el.appendChild(text);
  var ends = 'conic-gradient(from 45deg at 62.2px 9.8px,transparent 128deg,#000 150deg 210deg,transparent 232deg)';
  var look = document.createElement('style');
  look.textContent =
    '#osmosis-ver{position:fixed;left:0;bottom:0;z-index:2147483000;margin:0 0 env(safe-area-inset-bottom,0px);padding:2px 5px;' +
    'border-top-right-radius:4px;background:#fff;border-top:1px solid rgba(0,0,0,.12);border-right:1px solid rgba(0,0,0,.12);' +
    'box-shadow:0 -1px 3px rgba(0,0,0,.06);font:600 10px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;' +
    'letter-spacing:.02em;color:#116329}' +
    '#osmosis-ver.stale{color:#d1242f}' +
    '@media (prefers-color-scheme:dark){#osmosis-ver{background:#161B22;border-top-color:rgba(255,255,255,.14);' +
    'border-right-color:rgba(255,255,255,.14);box-shadow:none;color:#3fb950}#osmosis-ver.stale{color:#f87171}}' +
    curved + '{#osmosis-ver{--vb:rgba(255,255,255,.9);--vl:rgba(0,0,0,.12);' +
    'left:24px;bottom:24px;margin:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;font-size:11px;line-height:1;' +
    'color:#116329;transform:translate(-50%,50%)}#osmosis-ver>span{display:block;transform:rotate(45deg)}#osmosis-ver.stale{color:#cf222e}' +
    '#osmosis-ver::before{content:"";position:absolute;z-index:-1;left:50%;top:50%;width:72px;height:72px;' + corner(72) +
    'background:radial-gradient(circle at 62.2px 9.8px,transparent 45.5px,var(--vl) 46.5px,var(--vb) 47.5px 74.5px,transparent 75.5px);' +
    '-webkit-mask:' + ends + ';mask:' + ends + '}' +
    '@media (prefers-color-scheme:dark){#osmosis-ver{--vb:rgba(22,27,34,.92);--vl:rgba(255,255,255,.16);color:#3fb950}' +
    '#osmosis-ver.stale{color:#f87171}}}' +
    '@media (hover:hover) and (pointer:fine){#osmosis-ver{left:14px;bottom:14px}}' +
    (tablet ? '#osmosis-ver{left:calc(5px + env(safe-area-inset-left,0px));bottom:calc(5px + env(safe-area-inset-bottom,0px));margin:0;padding:3px 7px;border:1px solid rgba(0,0,0,.12);border-radius:10px;' +
      'box-shadow:0 1px 4px rgba(0,0,0,.12)}' +
      '@media (prefers-color-scheme:dark){#osmosis-ver{border-color:rgba(255,255,255,.14);box-shadow:0 1px 4px rgba(0,0,0,.35)}}' : '');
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
  // It fades by a registered number, which only paints: faded by opacity itself, the browser gives it a drawing of its own
  // for as long as that runs, and on a tablet whatever lies there is missing for a frame at the start and at the end.
  css.textContent =
    '@property --osmosis-ver-show{syntax:"<number>";inherits:false;initial-value:1}' +
    'html body #osmosis-ver{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;' +
    'opacity:var(--osmosis-ver-show);transition:--osmosis-ver-show .15s;' +
    '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html body #osmosis-ver::before{pointer-events:none}' +
    // Its own drawing for good: given one only while a sheet slid under it, it blinked. An iPhone never blinks.
    '@supports not (-webkit-touch-callout:none){html body #osmosis-ver{will-change:transform}}' +
    '@media (pointer:coarse){html body #osmosis-ver::after{content:"";position:absolute;left:50%;top:50%;' +
    'width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;pointer-events:auto}}' +
    // A quarter of a circle centred where the band is, radius 84, between straight down and straight left:
    // the corner square, never past it.
    // An app with a floating bar beside the band says #osmosis-ver{--tag-area:var(--tag-ring)} where the bar stands:
    // then the area reaches the bar's own curve (36px from that centre) with no gap between them, and past it only
    // within 30px of the text: a thumb aimed at the tag lands up and to the right of it, on the empty corner of the
    // first tab, short of its icon and name. Stopping before the bar left a tag that was too thin to hit.
    (tablet ? '' : '@media (display-mode:standalone) and (pointer:coarse){html body #osmosis-ver::after{width:62.2px;height:62.2px;' +
    'border-radius:0;' + corner(62.2) + 'clip-path:var(--tag-area,path("M62.2 0V84A84 84 0 0 1 -21.8 0Z"))}' +
    '#osmosis-ver{--tag-ring:path("M62.2 36.1V84A84 84 0 0 1 -21.8 0H26.1A36 36 0 0 0 27.1 8.3A30 30 0 0 1 53.8 35.1A36 36 0 0 0 62.2 36.1Z")}}') +
    'html body #osmosis-ver:active,html body #osmosis-ver.checking{--osmosis-ver-show:.45}' +
    '@media (hover:hover) and (pointer:fine){html body #osmosis-ver:hover{--osmosis-ver-show:.75}}';
  document.head.appendChild(css);
  // iOS only applies :active (the pressed look) once some touch listener exists.
  document.addEventListener('touchstart', function () {}, { passive: true });

  el.title = 'Version ' + baked;

  // Resolves to true (newer version running), false (this is the latest) or null (unknown).
  // A return fires pageshow and visibilitychange together: one question to the server is enough.
  var last = 0, asking = null;
  function check() {
    if (asking && Date.now() - last < 2000) { return asking; }
    last = Date.now();
    asking = ask();
    return asking;
  }
  function ask() {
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

  // With a phone's keyboard open the page's corner is no longer the screen's corner, and the band
  // would lie across whatever sits above the keys, so it steps aside until the keyboard goes.
  if (window.visualViewport && matchMedia('(pointer:coarse)').matches) {
    var tallest = 0, wide = innerWidth;
    var besideKeys = function () {
      var v = window.visualViewport;
      if (innerWidth !== wide) { wide = innerWidth; tallest = 0; }
      if (v.scale > 1.01) { return; } // pinching to zoom shrinks what is visible too
      tallest = Math.max(tallest, v.height, innerHeight);
      var a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName);
      el.style.visibility = typing && tallest - v.height > 120 ? 'hidden' : '';
    };
    window.visualViewport.addEventListener('resize', besideKeys);
    // Measured once the app has opened, not while the page is still loading: reading the window's height
    // then forced a full layout of a half-built page (40-200 ms on a slow phone). No keyboard is open yet.
    var o = window.osmosisStartDone;
    if (o && typeof o.then === 'function') { o.then(besideKeys, besideKeys); } else { setTimeout(besideKeys, 0); }
  }

  // The first question waits until the app has opened, so it never shares the opening's
  // round trips with the page's own data.
  // (At most 3 s, whatever happens to the opening.)
  var opened = window.osmosisStartDone, first = function () { if (!last) { check(); } };
  if (opened && typeof opened.then === 'function') { opened.then(first, first); setTimeout(first, 3000); } else { check(); }
  setInterval(check, 60000);
  // Also on coming back to the front (or out of the back-forward cache), so a reopened
  // home-screen app shows the right colour at once instead of up to a minute later.
  // (pageshow also fires on the first load, which the call above already covers: only a return counts.)
  addEventListener('pageshow', function (e) { if (e.persisted) { check(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(); } });
})();
