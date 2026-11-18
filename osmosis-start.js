/*
 * Opening an example.test app from the home screen, the same way in every app:
 *
 *   1. iOS shows the launch picture, which is only the app's empty dark background.
 *   2. The page's first frame is that same background, so the hand-over can't be seen.
 *   3. When the page is ready, its parts come in the way iOS's home screen does after unlocking
 *      (measured frame by frame from a recording of an iPhone, 2026-11-15). Each part (a card, a row,
 *      a title, a button, a bar) moves on its own: it starts twice its size and pushed out from the
 *      middle of the screen, shrinks into place in about 100 ms and eases to rest over the next 100 ms,
 *      without dipping below its size (the iPhone's 5% dip made the list wobble; a recording,
 *      2026-11-18). Parts near the middle go first; those further out follow up to 40 ms later, so the
 *      screen ripples in from its centre without the edges arriving after the rest has landed. Only the content moves: what stays put on the
 *      screen (a title bar, a tab bar, the background) is simply there when the cover lifts.
 *   4. In light mode the dark screen turns light over about a second; in dark mode it stays dark.
 *
 * Load it straight after the page's inline html background (the fleet's first <head> line), as a
 * plain blocking script: it has to draw the first frame, so never defer or async it.
 *   <script src="https://example.test/osmosis-start.js"></script>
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
 */
(function () {
  'use strict';
  if (window.osmosisStart) { return; }
  window.osmosisStart = true;

  var doc = document, root = doc.documentElement, tag = doc.currentScript;

  // Phones stay upright. iOS lets a home-screen app neither lock its orientation nor
  // read one from its manifest, so a phone turned on its side gets a plain "turn it back" screen over the
  // app until it is upright again; the app underneath keeps its state. Tablets and computers turn freely.
  // It goes by the screen's own orientation, so a keyboard that leaves a short, wide window doesn't count.
  (function () {
    var so = window.screen && screen.orientation, wide = matchMedia('(orientation: landscape)');
    var coarse = matchMedia('(pointer: coarse)');
    function phone() { return coarse.matches && Math.min(screen.width, screen.height) < 500; }
    function check() {
      var side = so && so.type ? /landscape/.test(so.type) : wide.matches;
      root.classList.toggle('osmosis-turn', side && phone());
    }
    var icon = function (c) {
      return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" fill="none" stroke="' + c +
        '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="13" y="14" width="26" height="46" rx="6"/>' +
        '<path d="M22 53h8"/><path d="M45 12a22 22 0 0 1 10 22"/><path d="M50 30l5 5 5-5"/></svg>') + '")';
    };
    var css = doc.createElement('style');
    css.textContent =
      'html.osmosis-turn{overflow:hidden!important}html.osmosis-turn body{visibility:hidden!important}' +
      'html.osmosis-turn::after{content:"Turn your phone upright";position:fixed;inset:0;z-index:2147483647;' +
      'display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding-top:76px;' +
      'font:600 17px/1.3 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;letter-spacing:-.2px;visibility:visible;' +
      'color:#f5f5f7;background:#0b0b0d ' + icon('#f5f5f7') + ' no-repeat center calc(50% - 36px)/72px 72px}' +
      '@media (prefers-color-scheme: light){html.osmosis-turn::after{color:#1c1c1e;background-color:#f2f2f7;' +
      'background-image:' + icon('#1c1c1e') + '}}';
    (doc.head || root).appendChild(css);
    check();
    if (so && so.addEventListener) { so.addEventListener('change', check); }
    addEventListener('resize', check);
    addEventListener('orientationchange', check);
  })();
  // Opened inside the launcher (example.test shows each app full screen in a frame, because iOS opens a link
  // to another address in an in-app browser), the app must look exactly as it does from its own icon. A frame
  // may not report itself as the home-screen app or know the status bar's height, so the launcher names the
  // frame "osmosis-app:<status bar height>" and this sets both before the page's own status-bar check runs.
  // The opening still doesn't play there: the launcher draws its own (the frame always has a referrer).
  var framed = /^osmosis-app:(\d{1,3})$/.exec(window.name || '');
  try { if (window.top === window.self) { framed = null; } } catch (e) {}
  if (framed) {
    if (navigator.standalone !== true) {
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
        window.parent.postMessage({ osmosisFrame: { underBar: !!bar && bar.content === 'black-translucent', bg: bg } }, 'https://example.test');
      } catch (e) {}
    });
  }
  var app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  // Opened from the home screen there is no referrer; any referrer means the page was reached by a link,
  // from inside the app or back from signing in at auth.example.test, and must not play the opening again.
  var inside = !!doc.referrer;
  if (!app || inside || nav.type === 'back_forward') { return; }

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
  // in the iOS 27 simulator, 2026-11-15):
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
  // with the cover and the page tinted apart, 2026-11-18. With nothing painted, that strip shows only the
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

  var QUIET = 120, ARRIVED = 34, READY_BY = 1000, HOLD_BY = 1800, SHOW_BY = 2500;
  var shown = false, quiet = 0, watch = null, start = performance.now();
  var fontsIn = false;
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(function () { fontsIn = true; }); } else { fontsIn = true; }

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
    var late = now - start > STEADY_BY;
    if (late || (steadyFor >= STEADY_FRAMES && now - steadySince >= STEADY_MS && (top > 0 || !upright))) {
      looking = false; gauge.remove();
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
      if (doc.visibilityState !== 'visible' || !veil.animate) { veil.remove(); return; }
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
          fade.onfinish = function () { veil.remove(); };
        } catch (e) { reveal(moves); }
      }); });
    } catch (e) {
      reveal([]);
    }
  }

  function reveal(moves) {
    moves.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    veil.remove();
  }

  var SKIP = /^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|TITLE|BASE)$/;
  var WHOLE = /^(CANVAS|SVG|IMG|VIDEO|IFRAME|PICTURE|INPUT|TEXTAREA|SELECT|BUTTON|A|LABEL|TABLE|UL|OL)$/i;
  var LIST = /^(UL|OL)$/i;

  function shows(cs, r) {
    return !(r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) &&
      cs.visibility !== 'hidden' && +cs.opacity !== 0;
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
  // the screen is left out and is simply there when the cover lifts: anything
  // fixed to the screen, and, in an app whose content scrolls inside a frame, everything outside that
  // scrolling area (the title bar, the tab bar, the background), and always the version badge. A part that holds
  // something fixed, or the scrolling area, is always opened up into its children, because moving it would
  // carry those along. If a page has too many parts, groups are split less finely.
  function parts() {
    var holders = new Set(), scrollers = new Set(), all = doc.body.getElementsByTagName('*'), big = innerWidth * innerHeight * 0.3;
    for (var a = 0; a < all.length; a++) {
      var cs = getComputedStyle(all[a]);
      var scrolls = /auto|scroll/.test(cs.overflowY) && all[a].clientWidth * all[a].clientHeight >= big;
      if (scrolls) { scrollers.add(all[a]); }
      if (scrolls || cs.position === 'fixed') {
        for (var up = all[a].parentElement; up && up !== doc.body && !holders.has(up); up = up.parentElement) { holders.add(up); }
      }
    }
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
        var r = c.getBoundingClientRect();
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

  // Each part follows iOS's curve around the middle of the screen, starting later the further out it sits.
  function settle(list) {
    var mx = innerWidth / 2, my = innerHeight / 2;
    return list.map(function (p) {
      var to = +p.cs.opacity || 1, a;
      if (p.still) {
        a = p.el.animate([{ opacity: 0 }, { opacity: to }], { duration: 260, easing: 'ease-out' });
        a.pause(); a.currentTime = 0;
        return a;
      }
      var o = p.cs.transformOrigin.split(' ').map(parseFloat);
      var ox = p.r.left + (isNaN(o[0]) ? p.r.width / 2 : o[0]);
      var oy = p.r.top + (isNaN(o[1]) ? p.r.height / 2 : o[1]);
      var base = p.cs.transform === 'none' ? '' : ' ' + p.cs.transform;
      var away = Math.hypot(p.r.left + p.r.width / 2 - mx, p.r.top + p.r.height / 2 - my);
      var delay = Math.max(0, Math.min(40, (away - 125) * 0.4));
      var frames = SMOOTH.map(function (s, i) {
        var f = {
          offset: i / (SMOOTH.length - 1),
          transform: s === 1 ? (base ? base.trim() : 'none') :
            'translate(' + ((s - 1) * (ox - mx)).toFixed(1) + 'px, ' + ((s - 1) * (oy - my)).toFixed(1) + 'px) scale(' + s + ')' + base
        };
        if (i <= FADE_FRAMES * SUB) { f.opacity = to * i / (FADE_FRAMES * SUB); }
        return f;
      });
      a = p.el.animate(frames, { duration: MOVE_MS, delay: delay, easing: 'linear', fill: 'backwards' });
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
  // Once the placeholders are gone (or the app's hold is done), the data is in: open two frames later, and let
  // nothing the page adds after that (a chart further down, a late figure) push the opening back.
  var waited = false, soon = false;
  function settled() {
    if (soon) { return; }
    var wait = held || !!doc.querySelector('.ghost');
    if (wait) { waited = true; } else if (waited && fontsIn) {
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
  doc.addEventListener('DOMContentLoaded', function () {
    requestAnimationFrame(count);
    setTimeout(count, 100);
    try {
      watch = new MutationObserver(settled);
      watch.observe(doc.body, { childList: true, subtree: true });
    } catch (e) {}
    settled();
    setTimeout(deadline, Math.max(0, READY_BY - (performance.now() - start)));
  });
  setTimeout(show, SHOW_BY);
})();
