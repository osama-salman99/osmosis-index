/*
 * Lists that fit on the screen don't scroll. Shared by every app of the site, loaded
 * next to the version badge:
 *   <script src="https://example.org/osmosis-fit.js" defer></script>
 *
 * A scrolling list keeps empty space below its last item, so that item can be scrolled
 * clear of the version badge, the home bar or a dock. When the whole list fits on the
 * screen, that empty space alone could make it a few pixels too tall, and the list could
 * still be dragged up and bounce (Gold). This script finds every scrolling
 * area and switches its scrolling off, up-down and sideways separately, while all of its
 * content is visible without that space. It switches it back on as soon as the content
 * grows.
 *
 * "Visible" means not hidden under a bar: the script looks up from the bottom of the area,
 * along its middle, for the first point not covered by something fixed to the screen, so
 * a dock over the bottom of a list counts and the badge in the corner does not. Text
 * fields are left alone, since their text changes without the page noticing.
 *
 * It also stops the bounce at the top of sheets, dialogs and small scrolling boxes while
 * keeping it at the bottom (Home Control): there a pull down at the top moves
 * the sheet, and a bounce would only show the box's edge. iOS can only switch the bounce off
 * for both ends at once, so it follows the way the area is going: off the moment it heads
 * for the top (a fling from far down still stops dead there), back on while it heads for
 * the bottom (a fling down still lands with a bounce). A finger landing on a still area
 * sets it by where it stands: off in the upper half, on in the lower. A page's own main scroll keeps its bounce at the top, as iOS apps do (the page,
 * or an area filling most of the screen outside a sheet). data-osmosis-bounce="keep" on an
 * area (or anything holding it) keeps its bounce; "off" stops it even there.
 *
 * After the phone is turned it puts a page that iOS left pushed down back at the top.
 */
(function () {
  'use strict';
  if (window.osmosisFit) { return; }
  window.osmosisFit = true;

  var ATTR = 'data-osmosis-fit';
  var look = document.createElement('style');
  look.textContent = '[' + ATTR + '~="y"]{overflow-y:hidden!important}[' + ATTR + '~="x"]{overflow-x:hidden!important}';
  document.head.appendChild(look);

  var areas = new Set();
  var queued = false;
  var sizes = new ResizeObserver(later);

  function px(v) { return parseFloat(v) || 0; }

  // A scrolling area is anything the page lets scroll, apart from text fields.
  function consider(el) {
    if (areas.has(el) || el.matches('textarea, input, select, [contenteditable], [contenteditable] *')) { return; }
    var cs = getComputedStyle(el);
    var y = /auto|scroll/.test(cs.overflowY), x = /auto|scroll/.test(cs.overflowX);
    if (!y && !x) { return; }
    el.osmosisFit = { y: y, x: x };
    areas.add(el);
    watch(el);
  }

  // The area's own size and each item directly inside it: an item that grows (a picture
  // loading, a card opening) resizes, even though nothing is added to the page.
  function watch(el) {
    sizes.observe(el);
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) { sizes.observe(c); }
  }

  // Shapes inside a drawing (an SVG) never scroll, so a drawing is not opened: a list of rows with
  // icons drawn in SVG would otherwise have each shape's style looked up whenever it is redrawn.
  var SVG = 'http://www.w3.org/2000/svg';
  function scan(root) {
    if (root.nodeType !== 1) { return; }
    consider(root);
    if (root.namespaceURI === SVG) { return; }
    for (var c = root.firstElementChild; c; c = c.nextElementSibling) { scan(c); }
  }

  // Whether what is on top at a point is a bar fixed to the screen (a dock, a sheet).
  // Decoration drawn over a list but scrolling with the page does not hide it. A bar placed
  // absolutely counts too when nothing around it scrolls: Care keeps its tab bar that way,
  // since an iPhone home-screen app cuts off fixed things near the bottom, and the editor's
  // buttons sat behind it with scrolling switched off.
  function bar(hit, el) {
    for (var n = hit; n && n !== document.body && !n.contains(el); n = n.parentElement) {
      var p = getComputedStyle(n).position;
      if (p === 'fixed' || p === 'sticky' || (p === 'absolute' && still(n))) { return true; }
    }
    return false;
  }

  // Whether something stays put on the screen: neither the page nor any box holding it scrolls.
  function still(n) {
    var root = document.scrollingElement || document.documentElement;
    if (root.scrollHeight > root.clientHeight + 1 && !/hidden|clip/.test(getComputedStyle(root).overflowY + getComputedStyle(document.body).overflowY)) { return false; }
    for (var a = n.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1) { return false; }
    }
    return true;
  }

  // How far down the area shows itself: looking up from its bottom along its middle, the
  // top of the bar over its lower part, or its bottom when no bar is there. A bar may float
  // a little above the bottom with the list showing under it (Health's tab bar): the list is
  // still hidden behind it, so up to GAP of showing list below a bar is looked past. Points
  // off the screen are skipped. Null when it is covered up to half its height (a sheet over it).
  var GAP = 48;
  function shownTo(el, r) {
    var x = r.left + r.width / 2, under = false, seen = 0;
    for (var y = r.bottom - 1; y > r.top + r.height / 2; y -= 4) {
      var hit = document.elementFromPoint(x, y);
      if (!hit) { continue; }
      if (!el.contains(hit) && bar(hit, el)) { under = true; continue; }
      if (under) { return y + 1; }
      if ((seen += 4) > GAP) { return r.bottom; }
    }
    return under ? null : r.bottom;
  }

  // Scrolling set on the body (or the page) moves the whole screen, not the body's own
  // box: the browser hands it to the window, unless the page sets its own scrolling. That
  // box is as tall as everything in it, so measured on its own the page always "fits", and
  // switching it off left a tablet held sideways unable to scroll. The page
  // is measured against the window instead.
  function isPage(el) {
    var root = document.documentElement;
    return el === root || (el === document.body && /visible/.test(getComputedStyle(root).overflow));
  }

  function check(el) {
    var page = isPage(el);
    var r = page ? { top: 0, bottom: innerHeight, left: 0, width: innerWidth, height: innerHeight } : el.getBoundingClientRect();
    if (!r.width || !r.height) { return; }
    var cs = getComputedStyle(el);
    var box = page ? document.documentElement : el;
    var on = [];
    if (el.osmosisFit.x && box.scrollWidth - px(cs.paddingRight) <= (page ? innerWidth : el.clientWidth) + 0.5) { on.push('x'); }
    if (el.osmosisFit.y) {
      var bottom = shownTo(el, r);
      if (bottom === null) { return; }
      var shown = bottom - r.top - (page ? 0 : px(cs.borderTopWidth));
      if (box.scrollHeight - px(cs.paddingBottom) <= shown + 0.5) { on.push('y'); }
    }
    var want = on.join(' ');
    if ((el.getAttribute(ATTR) || '') === want) { return; }
    if (want) {
      el.setAttribute(ATTR, want);
      if (on.indexOf('y') >= 0) { el.scrollTop = 0; }
      if (on.indexOf('x') >= 0) { el.scrollLeft = 0; }
    } else {
      el.removeAttribute(ATTR);
    }
  }

  function run() {
    queued = false;
    areas.forEach(function (el) {
      if (!el.isConnected) { areas.delete(el); sizes.unobserve(el); return; }
      check(el);
    });
  }

  function later() {
    if (!queued) { queued = true; requestAnimationFrame(run); }
  }

  function start() {
    scan(document.body);
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var t = records[i].target;
        if (areas.has(t)) { watch(t); }
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) { scan(added[j]); }
      }
      later();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    ['load', 'transitionend', 'animationend', 'toggle'].forEach(function (e) { document.addEventListener(e, later, true); });
    addEventListener('resize', later);
    if (document.fonts) { document.fonts.ready.then(later); }
    if (document.scrollingElement) { edge(document.scrollingElement); }
    later();
  }

  // ── No bounce at the top ──
  // An area counts once it really scrolls up and down (a row that only scrolls sideways
  // keeps the page's own scrolling). The page itself is the document's scrolling element.
  var EDGE = 'data-osmosis-edge';
  look.textContent += '[' + EDGE + '="top"]{overscroll-behavior-y:none!important}[' + EDGE + '="bottom"]{overscroll-behavior-y:contain!important}';
  // A sheet or dialog holds it: a pull down at its top belongs to the sheet.
  function inSheet(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n.osmosisSheet || n.tagName === 'DIALOG' || /^(alert)?dialog$/.test(n.getAttribute('role') || '') || n.getAttribute('aria-modal') === 'true') { return true; }
    }
    return false;
  }
  // The page's own scroll: the document, or an area filling most of the screen outside a sheet.
  function main(el) {
    if (el === document.scrollingElement) { return true; }
    var r = el.getBoundingClientRect();
    return r.height >= innerHeight * 0.6 && r.width >= innerWidth * 0.9 && !inSheet(el);
  }
  // Whether an area keeps its top bounce, worked out when a finger lands (sheets come and go,
  // the screen turns) and kept for the scroll events in between, which come every frame.
  var BOUNCE = 'data-osmosis-bounce', kept = window.WeakMap ? new WeakMap() : null;
  function keeps(el, fresh) {
    if (kept && !fresh && kept.has(el)) { return kept.get(el); }
    var page = el === document.scrollingElement, b = document.body;
    var set = page ? (b && b.hasAttribute(BOUNCE) ? b : document.documentElement) : el.closest('[' + BOUNCE + ']');
    var say = set ? set.getAttribute(BOUNCE) : '';
    var keep = say === 'keep' || (say !== 'off' && main(el));
    if (kept) { kept.set(el, keep); }
    return keep;
  }
  // Where each area was at the last look, to tell which way it is going.
  var were = window.WeakMap ? new WeakMap() : null;
  function edge(el, fresh) {
    var page = el === document.scrollingElement;
    var max = el.scrollHeight - el.clientHeight, at = el.scrollTop;
    var was = were ? were.get(el) : undefined;
    if (were) { were.set(el, at); }
    var y = page || /auto|scroll/.test(getComputedStyle(el).overflowY), want;
    if (!y || keeps(el, fresh)) { want = ''; }
    else if (max < 8) { want = page ? 'top' : ''; }
    // Going up (and not just settling back from a bounce at the bottom): off at once, so iOS
    // has it before the top is reached. Going down: on, for the bounce at the bottom.
    else if (!fresh && was !== undefined && at < was && at < max - 1) { want = 'top'; }
    else if (!fresh && was !== undefined && at > was && at > 0) { want = 'bottom'; }
    else if (!fresh && el.hasAttribute(EDGE)) { return; }
    else { want = at > max / 2 ? 'bottom' : 'top'; }
    if ((el.getAttribute(EDGE) || '') === want) { return; }
    if (want) { el.setAttribute(EDGE, want); } else { el.removeAttribute(EDGE); }
  }
  document.addEventListener('scroll', function (e) {
    var el = e.target === document ? document.scrollingElement : e.target;
    if (el && el.nodeType === 1) { edge(el); }
  }, { capture: true, passive: true });
  // Before a finger moves anything, every area under it is set for where it stands now,
  // so the very first pull down at the top already has no bounce.
  document.addEventListener('touchstart', function (e) {
    for (var n = e.target; n && n.nodeType === 1; n = n.parentElement) {
      if (n !== document.documentElement && n.scrollHeight - n.clientHeight >= 8) { edge(n, true); }
    }
    if (document.scrollingElement) { edge(document.scrollingElement, true); }
  }, { capture: true, passive: true });

  // ── A turn of the phone ──
  // On iOS 26 a home-screen app that isn't drawn under the status bar keeps that bar's height as a scroll of -62
  // once turned sideways, where there is no status bar: an empty strip above the page, its last 62pt off the screen,
  // and each fixed button drawn 62pt above the place that takes its tap. Scrolling to the top puts all of it right.
  // A finger on the screen may be pulling the page down itself, so it is left alone then.
  var touching = false;
  ['touchstart', 'touchend', 'touchcancel'].forEach(function (n) {
    document.addEventListener(n, function (e) { touching = e.touches.length > 0; }, { capture: true, passive: true });
  });
  function settle() { if (!touching && window.scrollY < 0) { window.scrollTo(0, 0); } }
  var sideways = matchMedia('(orientation: landscape)');
  if (sideways.addEventListener) {
    sideways.addEventListener('change', function () { [300, 700, 1500].forEach(function (ms) { setTimeout(settle, ms); }); });
  }

  function go() { if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); } }
  // The first look reads every element's style and lays the page out, ~40 ms at phone speed on Orders: not while the
  // app is still opening, when nobody can scroll yet anyway.
  var opened = window.osmosisStartDone;
  if (opened && typeof opened.then === 'function') { opened.then(go, go); } else { go(); }
})();
