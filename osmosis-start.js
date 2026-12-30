/*
 * Opening an app from the home screen, the same way in every app of the site:
 *
 *   1. iOS shows the launch picture, which is only the app's empty dark background.
 *   2. The page's first frame is that same background, so the hand-over can't be seen.
 *   3. When the page is ready, its parts come in the way iOS's home screen does after unlocking
 *      (measured frame by frame from a recording of an iPhone). Each part (a card, a row,
 *      a title, a button, a bar) moves on its own: it starts twice its size and pushed out from the
 *      middle of the screen, shrinks into place in about 100 ms and eases to rest over the next 100 ms,
 *      without dipping below its size (the iPhone's 5% dip made the list wobble). Parts near the middle go
 *      first; those further out follow up to 40 ms later, so the
 *      screen ripples in from its centre without the edges arriving after the rest has landed. Only the content moves: what stays put on the
 *      screen (a title bar, a tab bar, the background) is simply there when the cover lifts.
 *   4. In light mode the dark screen turns light over about a second; in dark mode it stays dark.
 *
 * Load it straight after the page's inline html background (the fleet's first <head> line), as a
 * plain blocking script: it has to draw the first frame, so never defer or async it.
 *   <script src="https://example.org/osmosis-start.js"></script>   (the site's own address)
 * The dark colour is read from that inline background (html{background:#hex}); data-bg="#hex" on
 * the tag overrides it. The launch picture must be a plain fill of the same colour.
 * A tall group of parts is split into its parts unless it draws a surface of its own (a card moves as
 * one, like an iOS widget); data-start-whole on an element keeps it in one piece.
 *
 * It runs only as the home-screen app, and only when the app is opened: never after a link (inside
 * the app, or back from signing in), never on a back/forward return. Reduced motion keeps the colour fade and skips the movement.
 * While the page still shows the fleet's grey placeholder rows (.ghost), it waits for the real rows,
 * up to 1.8 seconds, so the parts never spring in as placeholders and swap mid-move. The moment they are
 * gone it opens, without waiting for the page to stop adding things further down. An app with no
 * placeholders can hold the opening for its first data with window.osmosisStartHold = <a promise>.
 * If anything goes wrong the page simply shows, and it always shows within 2.5 seconds.
 * window.osmosisStartDone is a promise that resolves once the cover is gone (at once when there is no opening), for
 * an app that saves heavy work (a 3D view) for after the opening.
 * Each opening that plays sends its own timings, numbers only, to the address set at release (if any) once the
 * page has loaded, so the real phone's opening times can be read there instead of guessed from a test browser.
 */
(function () {
  'use strict';
  if (window.osmosisStart) { return; }
  window.osmosisStart = true;
  var ended = function () {};
  try { window.osmosisStartDone = new Promise(function (r) { ended = r; }); } catch (e) {}

  var doc = document, root = doc.documentElement, tag = doc.currentScript;
  // The site's start page: wherever this script was loaded from (an app at app.example.org loads it from
  // example.org). Its frame messages go only there.
  var site = tag && tag.src ? new URL(tag.src, location.href).origin : location.origin;
  var siteHost = new URL(site).hostname;
  // Which of the site's apps collects each opening's timings (filled in at release; empty: none). They go to that
  // app's /api/opens on this site, so the release holds only the app's short name, never an address.
  var OPENS_APP = '__OSMOSIS_OPENS__';
  var OPENS = /^[a-z0-9-]+$/.test(OPENS_APP) ? 'https://' + OPENS_APP + '.' + siteHost + '/api/opens' : '';
  // Opened inside the launcher (the start page shows each app full screen in a frame, because iOS opens a link
  // to another address in an in-app browser), the app must look exactly as it does from its own icon. A frame
  // may not report itself as the home-screen app or know the status bar's height, so the launcher names the
  // frame "osmosis-app:<status bar height>" and this sets both before the page's own status-bar check runs.
  // The opening still doesn't play there: the launcher draws its own (the frame always has a referrer).
  var framed = /^osmosis-app:(\d{1,3})$/.exec(window.name || '');
  try { if (window.top === window.self) { framed = null; } } catch (e) {}
  if (framed) {
    // Android's Back puts the app away (the launcher keeps one step in the history for it). A link here to another
    // page would add a step of its own, and Back would walk through those first, so it takes this page's place
    // instead. Not on an iPhone or iPad, which have no Back button.
    if (window.navigation && !('standalone' in navigator)) {
      window.navigation.addEventListener('navigate', function (e) {
        if (e.navigationType !== 'push' || !e.cancelable || e.defaultPrevented) { return; }
        if (e.destination.sameDocument || e.formData || e.downloadRequest != null || !/^https?:/.test(e.destination.url)) { return; }
        e.preventDefault();
        location.replace(e.destination.url);
      });
    }
    // Only on an iPhone or iPad, whose browsers always have this property: the apps read it as "this is the iPhone
    // app" and then leave room for its status bar and measure by the whole screen. On an Android tablet that pushed
    // Sessions' version tag off the bottom and every app's title down.
    if ('standalone' in navigator && navigator.standalone !== true) {
      try { Object.defineProperty(navigator, 'standalone', { configurable: true, get: function () { return true; } }); } catch (e) {}
    }
    if (+framed[1] > 0) { root.style.setProperty('--safe-top-last', framed[1] + 'px'); }
    root.classList.add('osmosis-framed');
    // Once the page is read, tell the launcher whether it draws under the status bar (an app without
    // "black-translucent" expects iOS to start it below the bar, so the launcher does that) and its
    // background colour, for the launcher's bar along the bottom.
    doc.addEventListener('DOMContentLoaded', function () {
      var bar = doc.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      var cs = getComputedStyle(root), bg = cs.backgroundColor;
      if (/,\s*0\)$/.test(bg) && doc.body) { bg = getComputedStyle(doc.body).backgroundColor; }
      try {
        window.parent.postMessage({ osmosisFrame: { underBar: !!bar && bar.content === 'black-translucent', bg: bg } }, site);
      } catch (e) {}
    });
    // Put away and brought back. Closing an app in the launcher only hides its frame (kept, to reopen at once), and
    // a hidden frame still reads as on screen to the page inside: it kept polling and holding the screen awake, never
    // sent work it saves for when it is left (Cart's deletes), and showed old data when reopened. So the launcher
    // says when it puts the app away and brings it back, and the page then reads as hidden, exactly as when the app
    // goes to the background from its own icon: its own visibilitychange handlers do the rest. A screen lock is let
    // go here, since the phone releases one by itself only for a real background.
    var away = false, locks = [];
    try {
      var hid = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
      var vis = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
      if (hid && hid.get && vis && vis.get) {
        Object.defineProperty(doc, 'hidden', { configurable: true, get: function () { return away || hid.get.call(doc); } });
        Object.defineProperty(doc, 'visibilityState', { configurable: true, get: function () { return away ? 'hidden' : vis.get.call(doc); } });
      }
    } catch (e) {}
    var wake = navigator.wakeLock;
    if (wake && typeof wake.request === 'function') {
      var ask = wake.request;
      try {
        wake.request = function () {
          return ask.apply(wake, arguments).then(function (lock) {
            if (away) { lock.release().catch(function () {}); return lock; }
            locks.push(lock);
            lock.addEventListener('release', function () { var i = locks.indexOf(lock); if (i >= 0) { locks.splice(i, 1); } });
            return lock;
          });
        };
      } catch (e) {}
    }
    window.addEventListener('message', function (e) {
      if (e.source !== window.parent || e.origin !== site) { return; }
      var d = e.data && e.data.osmosisLauncher;
      if (!d || typeof d.away !== 'boolean' || d.away === away) { return; }
      away = d.away;
      if (away) {
        locks.splice(0).forEach(function (l) { l.release().catch(function () {}); });
        // A video or sound still playing stops, as iOS stops it when the app goes to the background; otherwise it
        // went on playing out of sight for the ten minutes the launcher keeps the app. It stays paused on return.
        try { doc.querySelectorAll('video, audio').forEach(function (m) { if (!m.paused) { m.pause(); } }); } catch (e) {}
      }
      doc.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    });
  }
  var app = !!framed || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  // The last data an app drew, kept on the phone, so a reopen draws it at once instead of waiting a round trip
  // for the same rows. Only as the home-screen app, never in a browser tab.
  //   osmosisSnap.get(name, maxAgeMs)  the kept text, or null (none, too old, or not the home-screen app)
  //   osmosisSnap.keep(name, text)     after each good answer
  //   osmosisSnap.drawn()              the kept rows are on screen: the opening starts now, not after the reply
  //   osmosisSnap.forget()             signed out (a redirect, 401 or 403): drop everything kept for this app
  // Draw the fresh answer after window.osmosisStartDone, and only when it differs, so rows never swap mid-move.
  var SNAP = 'osmosis-snap:';
  window.osmosisSnap = {
    get: function (name, maxAgeMs) {
      if (!app) { return null; }
      try {
        var v = JSON.parse(localStorage.getItem(SNAP + name) || 'null');
        if (v && typeof v.text === 'string' && Date.now() - v.at < (maxAgeMs || 864e5)) { return v.text; }
      } catch (e) {}
      return null;
    },
    keep: function (name, text) {
      if (!app || typeof text !== 'string') { return; }
      try { localStorage.setItem(SNAP + name, JSON.stringify({ at: Date.now(), text: text })); } catch (e) {}
    },
    forget: function () {
      try {
        for (var k = localStorage.length - 1; k >= 0; k--) {
          var key = localStorage.key(k);
          if (key && key.indexOf(SNAP) === 0) { localStorage.removeItem(key); }
        }
      } catch (e) {}
    },
    drawn: function () { try { window.osmosisStartHold = Promise.resolve(); } catch (e) {} if (kick) { kick(); } }
  };
  var kick = null;
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  // Opened from the home screen there is no referrer; any referrer means the page was reached by a link,
  // from inside the app or back from signing in, and must not play the opening again.
  var inside = !!doc.referrer;
  if (!app || inside || nav.type === 'back_forward') { ended(); return; }

  var dark = tag && tag.getAttribute('data-bg');
  if (!dark) {
    var styles = doc.getElementsByTagName('style');
    for (var i = 0; i < styles.length && !dark; i++) {
      var m = /html\s*\{\s*background(?:-color)?\s*:\s*(#[0-9a-f]{3,8})/i.exec(styles[i].textContent);
      if (m) { dark = m[1]; }
    }
  }

  var veil = doc.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.style.cssText = 'position:fixed;inset:-50px;z-index:2147483646;pointer-events:none;background:' + (dark || '#000');
  root.appendChild(veil);
  // iOS starts fading its launch picture the moment the page first counts as having content, and shows an
  // empty web view until that first frame is actually drawn: a flash (two frames on a phone, lighter by a
  // tenth; five in the simulator). Three things shorten that wait to the least a page can make it (measured
  // in the iOS 27 simulator):
  //   1. The page can't count as having content while it is busy starting up (a hidden <body> never
  //      counts). It is let through at the start of a quiet frame once it has been read, so the frame that
  //      counts and the frame that is drawn are the same one.
  //   2. That frame is as cheap as a frame can be. The cover is a plain colour, which needs no drawing at all,
  //      and the page under it is laid out but not painted.
  //   3. One line of text in the background's colour sits under the cover, so that cheap frame is certain to
  //      count as content whatever the page holds.
  var mark = doc.createElement('div');
  mark.setAttribute('aria-hidden', 'true');
  mark.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:14px;overflow:hidden;z-index:2147483645;' +
    'pointer-events:none;font:12px/14px sans-serif;color:' + (dark || '#000');
  mark.textContent = new Array(15).join('lorem ipsum dolor sit amet ');
  root.appendChild(mark);
  // The page's parts stay unpainted until the opening starts, not only for that first frame. Around iOS's
  // hand-over from the launch picture there is a frame in which the cover is drawn only down to 62 points
  // above the bottom of the screen (the status bar's height), whatever its size; filmed on an iPhone
  // with the cover and the page tinted apart. With nothing painted, that strip shows only the
  // page's background, which is the cover's colour, so it can't be seen; painted, the parts showed through.
  var UNPAINTED = 'body > *{visibility:hidden!important}';
  var hold = doc.createElement('style'), stage = 0;
  hold.textContent = 'body{visibility:hidden!important}' + UNPAINTED;
  (doc.head || root).appendChild(hold);
  function count() {
    if (stage > 0) { return; }
    stage = 1;
    hold.textContent = UNPAINTED;
  }
  function unhide() {
    if (stage > 1) { return; }
    stage = 2;
    hold.remove();
    mark.remove();
  }

  var QUIET = 120, ARRIVED = 0, READY_BY = 1000, HOLD_BY = 1800, SHOW_BY = 2500;
  var shown = false, quiet = 0, watch = null, start = performance.now(), marks = {};
  var fontsIn = false;
  // Fonts are often ready only after the page is read. If the data already arrived by then, open now rather than
  // after the quiet wait.
  var parsed = false;
  // Laying the page out starts loading any font its new text needs; then the font set says whether one is on its way.
  function fontsLoading() {
    if (!doc.fonts) { return false; }
    try { void root.offsetHeight; return doc.fonts.status === 'loading'; } catch (e) { return false; }
  }
  if (doc.fonts && doc.fonts.ready) {
    doc.fonts.ready.then(function () { fontsIn = true; if (parsed && waited && !held && !soon && !doc.querySelector('.ghost')) { settled(); } });
  } else { fontsIn = true; }

  // iOS's unlock zoom, one value per 60 Hz frame: the size of a part relative to its own (the first six measured
  // from the icons nearest the middle of the screen; the position away from the middle scales the same way). From
  // there it keeps halving the distance left instead of dipping below 1, so nothing wobbles once it has landed.
  var CURVE = [1.94, 1.56, 1.33, 1.2, 1.115, 1.055, 1.0275, 1.014, 1.007, 1.0035, 1.0015, 1.0005, 1];
  var FRAME = 1000 / 60, MOVE_MS = (CURVE.length - 1) * FRAME, FADE_FRAMES = 5, MAX_PARTS = 90;
  // A 120 Hz screen draws two frames per measured value, and straight lines between the values would show
  // as small kinks in the motion. So the curve gets a smooth in-between value for every 120th of a second
  // (a monotone cubic through the measured points: it passes through each one and never overshoots).
  var SUB = 2, SMOOTH = (function () {
    var n = CURVE.length, d = [], m = [], out = [], i, k;
    for (i = 0; i < n - 1; i++) { d[i] = CURVE[i + 1] - CURVE[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) { m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2; }
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var q = 3 / Math.sqrt(s); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
    }
    for (i = 0; i < n - 1; i++) {
      for (k = 0; k < SUB; k++) {
        var u = k / SUB, u2 = u * u, u3 = u2 * u;
        var v = (2 * u3 - 3 * u2 + 1) * CURVE[i] + (u3 - 2 * u2 + u) * m[i] + (3 * u2 - 2 * u3) * CURVE[i + 1] + (u3 - u2) * m[i + 1];
        out.push(Math.round(v * 10000) / 10000);
      }
    }
    out.push(CURVE[n - 1]);
    return out;
  })();

  // The opening also waits until iOS has finished fitting the window around the status bar: the size and
  // the top safe area unchanged for three frames and 50 ms (a 120 Hz screen draws three frames in 25), and that safe area known (upright, as the home-screen app),
  // at most 900 ms after the script started. Starting during that hand-over put its parts in the strip.
  // An app whose page stops at the status bar (no viewport-fit=cover, as Health) never gets a top safe area: for it,
  // the fit is done once iOS has taken the status bar out of the window (the window shorter than the screen). It
  // used to wait for a safe area that never came, so it always opened at the 900 ms limit (~0.8 s late).
  var gauge = doc.createElement('div');
  gauge.style.cssText = 'position:fixed;left:0;top:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
  root.appendChild(gauge);
  var STEADY_FRAMES = 3, STEADY_MS = 50, STEADY_BY = 900, steadyKey = '', steadyFor = 0, steadySince = 0, wanted = false, looking = true;
  function look() {
    var vv = window.visualViewport, top = gauge.getBoundingClientRect().height;
    var key = innerWidth + 'x' + innerHeight + '/' + (vv ? Math.round(vv.width) + 'x' + Math.round(vv.height) : '') + '/' + top;
    var now = performance.now();
    if (key === steadyKey) { steadyFor++; } else { steadyFor = 0; steadySince = now; }
    steadyKey = key;
    var upright = navigator.standalone === true && matchMedia('(orientation: portrait)').matches;
    var vp = doc.querySelector('meta[name="viewport"]');
    var fitted = vp && !/viewport-fit\s*=\s*cover/i.test(vp.content) ? innerHeight < screen.height : top > 0;
    var late = now - start > STEADY_BY;
    note('frame'); if (fitted) { note('fit'); }
    if (late || (steadyFor >= STEADY_FRAMES && now - steadySince >= STEADY_MS && (fitted || !upright))) {
      looking = false; gauge.remove(); note('steady');
      if (wanted) { show(); }
      return;
    }
    requestAnimationFrame(look);
  }
  requestAnimationFrame(look);
  // Frames stop while the app is in the background, so a timer makes sure the wait always ends.
  setTimeout(function () { if (looking) { looking = false; gauge.remove(); if (wanted) { show(); } } }, STEADY_BY + 50);

  function show() {
    if (shown) { return; }
    if (looking) { wanted = true; return; }
    shown = true;
    unhide();
    clearTimeout(quiet);
    if (watch) { watch.disconnect(); }
    try {
      if (doc.visibilityState !== 'visible' || !veil.animate) { gone(); return; }
      var t = performance.now(), moves = [];
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { moves = settle(parts()); }
      window.osmosisStart = { parts: moves.length, ms: Math.round(performance.now() - t), at: Math.round(t) };
      // Every part now sits at its starting point under the still-solid cover. One frame paints them there,
      // then they all start, and the cover lifts, in the same frame, so no part is ever seen in its final place
      // before it moves, and the first moving frame has nothing new to paint.
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        try {
          moves.forEach(function (a) { a.play(); });
          var light = matchMedia('(prefers-color-scheme: light)').matches;
          var ms = light ? 950 : 280, easing = light ? 'cubic-bezier(.45,0,.2,1)' : 'ease-out';
          var fade = veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: easing, fill: 'forwards' });
          fade.onfinish = function () { gone(); };
        } catch (e) { reveal(moves); }
      }); });
    } catch (e) {
      reveal([]);
    }
  }

  function gone() { veil.remove(); ended(); note('gone'); report(); }

  // The real phone's timings for this opening, in ms from the start of the page's load: the connection and the
  // page from the browser's own record, then the opening's own steps. Sent once, after the page's load event.
  function note(k) { if (marks[k] == null) { marks[k] = Math.round(performance.now()); } }
  function report() {
    try {
      // Test browsers (driven by a tool: navigator.webdriver) and local copies don't count.
      var ours = location.hostname === siteHost || location.hostname.slice(-siteHost.length - 1) === '.' + siteHost;
      if (!OPENS || !navigator.sendBeacon || navigator.webdriver || !ours) { return; }
      var send = function () {
        setTimeout(function () {
          var r = function (v) { return v > 0 ? Math.round(v) : 0; }, o = {};
          var nav = performance.getEntriesByType('navigation')[0] || {};
          o.dns = r(nav.domainLookupEnd - nav.domainLookupStart); o.conn = r(nav.connectEnd - nav.connectStart);
          o.first = r(nav.responseStart); o.page = r(nav.responseEnd);
          if (typeof nav.transferSize === 'number') { o.kept = nav.transferSize === 0 ? 1 : 0; }
          o.read = r(nav.domContentLoadedEventStart); o.load = r(nav.loadEventStart);
          for (var k in marks) { o[k] = marks[k]; }
          var s = window.osmosisStart;
          if (s && typeof s === 'object') { o.at = s.at; o.ms = s.ms; }
          o.light = matchMedia('(prefers-color-scheme: light)').matches ? 1 : 0;
          var own = tag && tag.src && performance.getEntriesByName ? performance.getEntriesByName(tag.src)[0] : null;
          if (own) { o.script = r(own.duration); }
          navigator.sendBeacon(OPENS, JSON.stringify(o));
        }, 0);
      };
      if (doc.readyState === 'complete') { send(); } else { window.addEventListener('load', send, { once: true }); }
    } catch (e) {}
  }

  function reveal(moves) {
    moves.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    gone();
  }

  var SKIP = /^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|TITLE|BASE)$/;
  var WHOLE = /^(CANVAS|SVG|IMG|VIDEO|IFRAME|PICTURE|INPUT|TEXTAREA|SELECT|BUTTON|A|LABEL|TABLE|UL|OL)$/i;
  var LIST = /^(UL|OL)$/i;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function shows(cs, r) {
    return !(r.width === 0 || r.height === 0 || offScreen(r)) && cs.visibility !== 'hidden' && +cs.opacity !== 0;
  }
  // A box with a size that lies wholly outside the screen. Nothing in it is a part (collect() never opens it), so it is
  // passed over before its style is read: on a long list most of the page is below the screen, and reading every
  // row's style cost Orders ~100 ms at phone speed between the decision and the fade. An empty box
  // (a display:contents wrapper, a zero-height holder) is still opened, since what it holds can show.
  function offScreen(r) {
    return r.width > 0 && r.height > 0 && (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth);
  }
  // Draws something of its own (a card's surface, a border, a shadow, frosted glass), so its children can't
  // move without it.
  function surface(cs) {
    return !/rgba?\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor) || cs.backgroundImage !== 'none' ||
      parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) > 0 ||
      cs.boxShadow !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none');
  }
  // A tall, see-through group of block parts (a list of rows, a column of cards, or a plain wrapper around
  // one) is opened up so each part moves on its own, as on the iOS home screen. A group with a surface moves
  // as one card; text, inline content and pictures stay in one piece.
  function split(c, cs, r, tall) {
    if (r.height < tall || c.hasAttribute('data-start-whole') || (WHOLE.test(c.tagName) && !LIST.test(c.tagName)) || surface(cs)) { return false; }
    var blocks = 0, placed = 0;
    for (var n = c.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) { return false; }
      if (n.nodeType !== 1 || SKIP.test(n.tagName)) { continue; }
      var ns = getComputedStyle(n);
      if (ns.display === 'none') { continue; }
      if (/^inline(?!-(block|flex|grid))/.test(ns.display)) { return false; }
      blocks++;
      if (ns.position === 'absolute') { placed++; }
    }
    // Many parts placed by hand (a map's tiles, a chart's labels) belong together.
    return blocks > 0 && placed <= 12;
  }

  // The page's visible parts, as fine as iOS moves them. Only the page's content moves. What stays put on
  // the screen is left out and is simply there when the cover lifts : anything
  // fixed to the screen, and, in an app whose content scrolls inside a frame, everything outside that
  // scrolling area (the title bar, the tab bar, the background), and always the version badge. A part that holds
  // something fixed, or the scrolling area, is always opened up into its children, because moving it would
  // carry those along. If a page has too many parts, groups are split less finely.
  function parts() {
    var holders = new Set(), scrollers = new Set(), big = innerWidth * innerHeight * 0.3;
    // Looks for what is fixed or scrolls. Nothing inside a drawing (an SVG) or a hidden part can be either, so
    // those are not opened: on a long page that is most of the cost (Home Control's plan, a long list's icons).
    (function find(el) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (SKIP.test(c.tagName) || offScreen(c.getBoundingClientRect())) { continue; }
        var cs = getComputedStyle(c);
        if (cs.display === 'none') { continue; }
        var scrolls = /auto|scroll/.test(cs.overflowY) && c.clientWidth * c.clientHeight >= big;
        if (scrolls) { scrollers.add(c); }
        if (scrolls || cs.position === 'fixed') {
          for (var up = c.parentElement; up && up !== doc.body && !holders.has(up); up = up.parentElement) { holders.add(up); }
        }
        if (c.namespaceURI !== SVG_NS) { find(c); }
      }
    })(doc.body);
    var tries = [150, 300, 600, Infinity], out;
    for (var t = 0; t < tries.length; t++) {
      out = collect(holders, scrollers, tries[t]);
      if (out.length <= MAX_PARTS) { break; }
    }
    return out;
  }
  function collect(holders, scrollers, tall) {
    var out = [];
    (function walk(el, depth, content, inner) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (SKIP.test(c.tagName) || c === veil) { continue; }
        var r = c.getBoundingClientRect();
        if (!holders.has(c) && offScreen(r)) { continue; }
        var cs = getComputedStyle(c);
        if (cs.display === 'none') { continue; }
        if (cs.display === 'contents') { walk(c, depth, content, inner); continue; }
        var mine = content || scrollers.has(c);
        if (holders.has(c)) {
          if (depth < 8) { walk(c, depth + 1, mine, inner || scrollers.has(c)); }
          continue;
        }
        // A bar that sticks to the screen's edge stays put too; a sticky heading inside the scrolling area is content.
        if (!mine || cs.position === 'fixed' || (cs.position === 'sticky' && !inner) || c.id === 'osmosis-ver') { continue; }
        if (!shows(cs, r)) { continue; }
        if (depth < 8 && split(c, cs, r, tall)) { walk(c, depth + 1, mine, inner || scrollers.has(c)); continue; }
        // A part that already animates itself only fades in: moving it would stop its own animation and
        // make it jump when ours ends.
        var busy = c.getAnimations ? c.getAnimations().length > 0 : false;
        out.push({ el: c, r: r, cs: cs, still: busy });
      }
    })(doc.body, 0, scrollers.size === 0, false);
    return out;
  }

  // Only an iPhone moves the parts by the real transform. Elsewhere the browser lifts each part out of the page for that and puts
  // it back as it lands, and on a tablet it was missing for a frame or two just then. So there each part moves by numbers
  // that only paint (translate, scale and opacity hold the registered number; its own transform stays as it is).
  var PAINTED = !(window.CSS && CSS.supports('-webkit-touch-callout', 'none'));
  if (PAINTED) {
    try {
      [['x', '<length>', '0px'], ['y', '<length>', '0px'], ['s', '<number>', '1'], ['o', '<number>', '1']].forEach(function (n) {
        CSS.registerProperty({ name: '--osmosis-start-' + n[0], syntax: n[1], inherits: false, initialValue: n[2] });
      });
    } catch (e) { PAINTED = false; }
  }
  function painted(p, frames, how) {
    var st = p.el.style, was = {}, use = { opacity: 'var(--osmosis-start-o)' };
    if (!p.still) { use.translate = 'var(--osmosis-start-x) var(--osmosis-start-y)'; use.scale = 'var(--osmosis-start-s)'; }
    Object.keys(use).forEach(function (k) { was[k] = st[k]; st[k] = use[k]; });
    var a = p.el.animate(frames, how);
    var back = function () { Object.keys(use).forEach(function (k) { if (st[k] === use[k]) { st[k] = was[k]; } }); };
    a.onfinish = back;
    a.oncancel = back;
    return a;
  }

  // Each part follows iOS's curve around the middle of the screen, starting later the further out it sits.
  function settle(list) {
    var mx = innerWidth / 2, my = innerHeight / 2;
    // Every style is read before the first animation is made: a computed style is live, and reading one after an
    // animation was added makes the browser work out the whole page's style again, once per part (27 ms for Orders'
    // ten parts at phone speed).
    list.forEach(function (p) { p.to = +p.cs.opacity || 1; p.origin = p.cs.transformOrigin; p.transform = p.cs.transform;
      // Already moved by its own translate or scale: it only fades in, or it would jump as ours ends.
      if (PAINTED && (!/^(none|0px)$/.test(p.cs.translate || 'none') || !/^(none|1)$/.test(p.cs.scale || 'none'))) { p.still = true; } });
    return list.map(function (p) {
      var to = p.to, a;
      if (p.still) {
        var fade = { duration: 260, easing: 'ease-out' };
        a = PAINTED ? painted(p, [{ '--osmosis-start-o': 0 }, { '--osmosis-start-o': to }], fade) :
          p.el.animate([{ opacity: 0 }, { opacity: to }], fade);
        a.pause(); a.currentTime = 0;
        return a;
      }
      var o = p.origin.split(' ').map(parseFloat);
      var ox = p.r.left + (isNaN(o[0]) ? p.r.width / 2 : o[0]);
      var oy = p.r.top + (isNaN(o[1]) ? p.r.height / 2 : o[1]);
      var base = p.transform === 'none' ? '' : ' ' + p.transform;
      var away = Math.hypot(p.r.left + p.r.width / 2 - mx, p.r.top + p.r.height / 2 - my);
      var delay = Math.max(0, Math.min(40, (away - 125) * 0.4));
      var frames = SMOOTH.map(function (s, i) {
        if (PAINTED) {
          return {
            offset: i / (SMOOTH.length - 1),
            '--osmosis-start-x': ((s - 1) * (ox - mx)).toFixed(1) + 'px',
            '--osmosis-start-y': ((s - 1) * (oy - my)).toFixed(1) + 'px',
            '--osmosis-start-s': s,
            '--osmosis-start-o': to * Math.min(1, i / (FADE_FRAMES * SUB))
          };
        }
        var f = {
          offset: i / (SMOOTH.length - 1),
          transform: s === 1 ? (base ? base.trim() : 'none') :
            'translate(' + ((s - 1) * (ox - mx)).toFixed(1) + 'px, ' + ((s - 1) * (oy - my)).toFixed(1) + 'px) scale(' + s + ')' + base
        };
        if (i <= FADE_FRAMES * SUB) { f.opacity = to * i / (FADE_FRAMES * SUB); }
        return f;
      });
      var how = { duration: MOVE_MS, delay: delay, easing: 'linear', fill: 'backwards' };
      a = PAINTED ? painted(p, frames, how) : p.el.animate(frames, how);
      a.pause(); a.currentTime = 0;
      return a;
    });
  }

  // Still waiting for data: placeholder rows on screen, or the app's own hold not yet done.
  var held = false, heldOn = null;
  function waiting() {
    var h = window.osmosisStartHold;
    if (h && h !== heldOn && typeof h.then === 'function') {
      heldOn = h; held = true;
      var done = function () { held = false; settled(); };
      h.then(done, done);
    }
    return held || ghostOnScreen();
  }
  // A placeholder counts only while it is on screen: one left in a hidden tab must not hold the opening.
  // Placeholders are often display:contents wrappers, so their children's boxes are what show.
  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  }
  function ghostOnScreen() {
    var gs = doc.querySelectorAll('.ghost');
    for (var g = 0; g < gs.length; g++) {
      if (onScreen(gs[g])) { return true; }
      for (var c = gs[g].firstElementChild; c; c = c.nextElementSibling) { if (onScreen(c)) { return true; } }
    }
    return false;
  }

  // Ready = the page stopped adding things for a moment, its fonts are in and its data has arrived, or
  // one second passed (1.8 seconds while it still waits for data).
  // Once the placeholders are gone (or the app's hold is done), the data is in: open at once, and let nothing the
  // page adds after that (a chart further down, a late figure) push the opening back. It used to wait two frames
  // more; the same parts move on all 16 apps without them.
  var waited = false, soon = false;
  function settled() {
    if (soon) { return; }
    waiting(); // picks up a hold the app set after the page was read, so it counts from now, not after the quiet wait
    var wait = held || !!doc.querySelector('.ghost');
    // No font on its way: they are in, without waiting a turn for the font set's own promise.
    if (!wait && waited && parsed && !fontsIn && !fontsLoading()) { fontsIn = true; }
    if (wait) { waited = true; } else if (waited && fontsIn && fontsLoading()) {
      // The data just drawn uses a font that only now started to load (text that wasn't on the page before):
      // open when it is in, so the parts don't spring in with a stand-in font and swap mid-move.
      fontsIn = false;
      doc.fonts.ready.then(function () { fontsIn = true; if (!soon) { settled(); } });
    } else if (waited && fontsIn) {
      soon = true; clearTimeout(quiet); quiet = setTimeout(show, ARRIVED); return;
    }
    clearTimeout(quiet);
    quiet = setTimeout(function () {
      var since = performance.now() - start;
      if (waiting() && since < HOLD_BY) { settled(); return; }
      if (fontsIn || since > READY_BY) { show(); } else { settled(); }
    }, QUIET);
  }
  function deadline() {
    if (waiting() && performance.now() - start < HOLD_BY) { setTimeout(deadline, 50); } else { show(); }
  }
  // An app that starts its first fetch at the top of <head> can draw its data, and drop its placeholders, before the
  // page is fully read. Watch from the start so that still counts as "the data arrived" and the page opens 34 ms
  // later, not after the 120 ms quiet wait.
  var early = null;
  try {
    early = new MutationObserver(function () { if (!waited && doc.querySelector('.ghost')) { waited = true; } });
    early.observe(root, { childList: true, subtree: true });
  } catch (e) {}
  var read = false;
  function pageRead() {
    if (read) { return; }
    read = true;
    if (early) { early.disconnect(); }
    parsed = true;
    waiting(); // a hold set (and maybe already done) before the page was read counts too
    requestAnimationFrame(count);
    setTimeout(count, 100);
    try {
      watch = new MutationObserver(settled);
      watch.observe(doc.body, { childList: true, subtree: true });
    } catch (e) {}
    settled();
    setTimeout(deadline, Math.max(0, READY_BY - (performance.now() - start)));
  }
  doc.addEventListener('DOMContentLoaded', pageRead);
  // An app that drew its kept rows (osmosisSnap.drawn) has what the opening shows: it starts the moment the page is
  // read, not after the deferred scripts the browser runs before it calls the page read (Closet's finding).
  kick = function () {
    if (doc.readyState !== 'loading') { setTimeout(pageRead, 0); return; }
    doc.addEventListener('readystatechange', function () { if (doc.readyState !== 'loading') { pageRead(); } });
  };
  setTimeout(show, SHOW_BY);
})();
