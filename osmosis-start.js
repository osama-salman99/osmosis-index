/*
 * Opening an example.test app from the home screen, the same way in every app:
 *
 *   1. iOS shows the launch picture, which is only the app's empty dark background.
 *   2. The page's first frame is that same background, so the hand-over can't be seen.
 *   3. When the page is ready, its parts settle into place the way iOS's own home screen does
 *      after unlocking: everything starts a little larger and pushed out from the middle of the
 *      screen, then springs into place. Parts above the middle come down from above, bars at the
 *      bottom rise from below.
 *   4. In light mode the dark screen turns light over about a second; in dark mode it stays dark.
 *
 * Load it straight after the page's inline html background (the fleet's first <head> line), as a
 * plain blocking script: it has to draw the first frame, so never defer or async it.
 *   <script src="https://example.test/osmosis-start.js"></script>
 * The dark colour is read from that inline background (html{background:#hex}); data-bg="#hex" on
 * the tag overrides it. The launch picture must be a plain fill of the same colour.
 *
 * It runs only as the home-screen app, and only when the app is opened: never after a link inside
 * the app, never on a back/forward return. Reduced motion keeps the colour fade and skips the movement.
 * While the page still shows the fleet's grey placeholder rows (.ghost), it waits for the real rows,
 * up to 1.8 seconds, so the parts never spring in as placeholders and swap mid-move. An app with no
 * placeholders can hold the opening for its first data with window.osmosisStartHold = <a promise>.
 * If anything goes wrong the page simply shows, and it always shows within 2.5 seconds.
 */
(function () {
  'use strict';
  if (window.osmosisStart) { return; }
  window.osmosisStart = true;

  var doc = document, root = doc.documentElement, tag = doc.currentScript;
  var app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  var inside = false;
  try { inside = !!doc.referrer && new URL(doc.referrer).origin === location.origin; } catch (e) {}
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

  var QUIET = 120, READY_BY = 1000, HOLD_BY = 1800, SHOW_BY = 2500, SCALE = 1.16;
  var shown = false, quiet = 0, watch = null, start = performance.now();
  var fontsIn = false;
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(function () { fontsIn = true; }); } else { fontsIn = true; }

  // A spring with no bounce, like iOS's default "smooth" spring, as an easing curve (falls back to a
  // close cubic-bezier where linear() isn't known).
  var SPRING = 'cubic-bezier(.2,.85,.25,1)', SPRING_MS = 620;
  try {
    if (CSS.supports('animation-timing-function', 'linear(0, 1)')) {
      var w = 2 * Math.PI / 0.42, pts = [];
      for (var k = 0; k <= 30; k++) {
        var t = (k / 30) * SPRING_MS / 1000;
        pts.push((1 - Math.exp(-w * t) * (1 + w * t)).toFixed(4));
      }
      pts[pts.length - 1] = '1';
      SPRING = 'linear(' + pts.join(', ') + ')';
    }
  } catch (e) {}

  function show() {
    if (shown) { return; }
    shown = true;
    clearTimeout(quiet);
    if (watch) { watch.disconnect(); }
    try {
      if (doc.visibilityState !== 'visible' || !veil.animate) { veil.remove(); return; }
      var t = performance.now(), moves = [];
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { moves = settle(parts()); }
      window.osmosisStart = { parts: moves.length, ms: Math.round(performance.now() - t), at: Math.round(t) };
      // Every part now sits at its starting point under the still-solid cover. Start them all, and lift
      // the cover, in the same frame, so no part is ever seen in its final place before it moves.
      requestAnimationFrame(function () {
        try {
          moves.forEach(function (a) { a.play(); });
          var light = matchMedia('(prefers-color-scheme: light)').matches;
          var fade = veil.animate([{ opacity: 1 }, { opacity: 0 }],
            { duration: light ? 950 : 280, easing: light ? 'cubic-bezier(.45,0,.2,1)' : 'ease-out', fill: 'forwards' });
          fade.onfinish = function () { veil.remove(); };
        } catch (e) { reveal(moves); }
      });
    } catch (e) {
      reveal([]);
    }
  }

  function reveal(moves) {
    moves.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    veil.remove();
  }

  var SKIP = /^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|TITLE|BASE)$/;

  // The page's visible parts. A part that holds something fixed to the screen is opened up into its
  // children, because moving it would carry the fixed thing along; fixed things move on their own.
  function parts() {
    var holders = new Set(), all = doc.body.getElementsByTagName('*');
    for (var a = 0; a < all.length; a++) {
      if (getComputedStyle(all[a]).position === 'fixed') {
        for (var up = all[a].parentElement; up && up !== doc.body && !holders.has(up); up = up.parentElement) { holders.add(up); }
      }
    }
    var out = [], vw = innerWidth, vh = innerHeight;
    (function walk(el, depth) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (SKIP.test(c.tagName) || c === veil) { continue; }
        var cs = getComputedStyle(c);
        if (cs.display === 'none') { continue; }
        if (cs.display === 'contents') { walk(c, depth); continue; }
        var r = c.getBoundingClientRect();
        if (holders.has(c)) {
          if (depth < 6) { walk(c, depth + 1); } else { out.push({ el: c, r: r, cs: cs, still: true }); }
          continue;
        }
        if (r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) { continue; }
        if (cs.visibility === 'hidden' || +cs.opacity === 0) { continue; }
        out.push({ el: c, r: r, cs: cs, still: false });
      }
    })(doc.body, 0);
    return out;
  }

  // Every part gets the move it would have if the whole screen were one picture zooming in to its
  // place around the middle of the screen, so the parts stay together as one page while they move.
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
      var from = 'translate(' + ((SCALE - 1) * (ox - mx)).toFixed(1) + 'px, ' + ((SCALE - 1) * (oy - my)).toFixed(1) + 'px) scale(' + SCALE + ')' + base;
      a = p.el.animate([
        { transform: from, opacity: 0 },
        { opacity: to, offset: 0.4 },
        { transform: base ? base.trim() : 'none', opacity: to }
      ], { duration: SPRING_MS, easing: SPRING });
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
  function settled() {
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
    try {
      watch = new MutationObserver(settled);
      watch.observe(doc.body, { childList: true, subtree: true });
    } catch (e) {}
    settled();
    setTimeout(deadline, Math.max(0, READY_BY - (performance.now() - start)));
  });
  setTimeout(show, SHOW_BY);
})();
