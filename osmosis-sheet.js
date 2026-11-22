/*
 * Bottom sheets that move the same way in every example.test app (taken from Home Control,
 * 2026-11-18). Loaded next to the version badge:
 *   <script src="https://example.test/osmosis-sheet.js" defer></script>
 *
 *   var s = osmosisSheet(panel, { body: scroller, grips: '.grab, .head', close: closeIt });
 *   s.open();                 // after the app has put the panel on the page
 *   s.close(ms, whenGone);    // from the app's own close; whenGone runs once it is off the screen
 *
 * - It opens at thumb height: its top at 40% of the screen. One no taller than that opens whole.
 * - Drag a grip: up to full height, down to the thumb height, further down to close it.
 * - In the content (body): pulled down while it is scrolled to its top, the whole sheet follows
 *   the finger; pushed up while the sheet is low, it grows first. Anything else scrolls, and
 *   sideways gestures (sliders, charts, rows that swipe) stay theirs.
 * - Let go and it glides on at the finger's speed, easing to a stop. A flick carries it one stop
 *   past where the drag began and no further.
 * - Pulled away, it calls the app's close(ms), which must call s.close(ms, ...) in turn.
 *
 * The panel sits at the bottom of what holds it (bottom:0, its height set by its content and a
 * max-height). At rest it has no transform, so live text in it is not on a layer of its own
 * (iOS repaints such text badly); low, it is held by `top` instead. Grips outside the body need
 * `touch-action:none`. `keep` names areas of the body that keep every gesture (a 3D view).
 */
(function () {
  'use strict';
  if (window.osmosisSheet) { return; }

  var REACH = 0.4, MS = 320, EASE = 'cubic-bezier(.2, .8, .3, 1)';
  function still() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function shift(el) {
    var m = getComputedStyle(el).transform;
    return !m || m === 'none' ? 0 : new DOMMatrixReadOnly(m).m42;
  }

  window.osmosisSheet = function (panel, o) {
    if (panel.osmosisSheet) { return panel.osmosisSheet; }
    o = o || {};
    var body = o.body || panel;
    var state = 'shut';          // 'moving', 'low', 'full' or 'shut'
    var drag = null, touch = null, timer = 0, onEnd = null, outCurve = '';

    // The height of what holds it, its own height, and where it rests low. The positions below are
    // how far it sits under its full height: 0 is full, low is the thumb height, shut is off screen.
    function sizes() {
      var room = o.room ? o.room() : (getComputedStyle(panel).position === 'fixed' || !panel.offsetParent ? innerHeight : panel.offsetParent.clientHeight);
      var h = panel.offsetHeight, show = Math.round(room * (1 - REACH));
      return { room: room, h: h, low: h > show + 60 ? h - show : 0, shut: h + 24 };
    }

    function stop() {
      clearTimeout(timer);
      if (onEnd) { panel.removeEventListener('transitionend', onEnd); onEnd = null; }
    }
    // Back from resting low (held by top) to sliding from the bottom, without moving on the screen.
    function unrest() {
      if (!panel.style.top) { return; }
      var was = panel.getBoundingClientRect().top;
      panel.style.transition = 'none';
      panel.style.transform = 'none';
      panel.style.top = '';
      panel.style.bottom = '';
      panel.style.transform = 'translateY(' + (was - panel.getBoundingClientRect().top) + 'px)';
    }
    // At rest: no transform. Low, top holds it where the slide left it.
    function rest(y) {
      var was = panel.getBoundingClientRect().top;
      panel.style.transition = 'none';
      panel.style.transform = 'none';
      if (y > 0) {
        panel.style.top = '0px';
        panel.style.bottom = 'auto';
        panel.style.top = (was - panel.getBoundingClientRect().top) + 'px';
      }
      state = y > 0 ? 'low' : 'full';
    }
    function slide(y, ms, curve, then) {
      stop();
      unrest();
      if (still()) { ms = 0; }
      var done = function (e) {
        if (e && (e.target !== panel || e.propertyName !== 'transform')) { return; }
        stop();
        // The backup timer ran before the slide got anywhere (a stalled page starts the slide late): land it where it
        // was going, or it would be held wherever it was, even off the screen.
        if (!e && Math.abs(shift(panel) - y) >= 1) {
          panel.style.transition = 'none';
          panel.style.transform = 'translateY(' + y + 'px)';
        }
        if (then) { then(); }
      };
      if (!ms || Math.abs(shift(panel) - y) < 1) {
        panel.style.transition = 'none';
        panel.style.transform = 'translateY(' + y + 'px)';
        done();
        return;
      }
      panel.style.transition = 'transform ' + Math.round(ms) + 'ms ' + (curve || EASE);
      panel.style.transform = 'translateY(' + y + 'px)';
      onEnd = done;
      panel.addEventListener('transitionend', done);
      timer = setTimeout(done, ms + 80);
    }

    function open() {
      if (state !== 'shut') { return; }
      // Opened again while it is still going down: it turns round where it is.
      var going = !!onEnd, at = shift(panel);
      stop();
      drag = touch = null;
      panel.style.transition = 'none';
      panel.style.top = '';
      panel.style.bottom = '';
      var s = sizes();
      panel.style.transform = 'translateY(' + (going ? Math.min(at, s.shut) : s.shut) + 'px)';
      void panel.offsetHeight;
      state = 'moving';
      slide(s.low, MS, EASE, function () { rest(s.low); });
    }
    function close(ms, then) {
      if (state === 'shut' && !drag) { if (then) { then(); } return; }
      drag = touch = null;
      state = 'shut';
      var curve = outCurve || 'cubic-bezier(.4, 0, .9, .6)';
      outCurve = '';
      slide(sizes().shut, ms || MS, curve, then);
    }

    // Content that loads or shrinks while it rests low: once it is no taller than the thumb height
    // it rises to sit on the bottom whole.
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (state === 'low' && !drag && !sizes().low) {
          state = 'moving';
          slide(0, MS, EASE, function () { rest(0); });
        }
      }).observe(panel);
    }

    // ── dragging ──
    function begin(y, t, id) {
      stop();
      unrest();
      var at = shift(panel);
      panel.style.transition = 'none';
      panel.style.transform = 'translateY(' + at + 'px)';
      var s = sizes();
      drag = { y: y, id: id, s: s, from: at, at: at, v: 0, t: t, last: y };
      state = 'moving';
    }
    function move(y, t) {
      // Never above its full height.
      var at = Math.max(0, drag.from + y - drag.y);
      panel.style.transform = 'translateY(' + at + 'px)';
      var dt = t - drag.t;
      if (dt > 0) { drag.v = 0.7 * (y - drag.last) / dt + 0.3 * drag.v; }
      drag.t = t;
      drag.last = y;
      drag.at = at;
    }
    function finish(t) {
      var d = drag, s = d.s, at = d.at;
      drag = null;
      // A finger that stopped before letting go has no flick.
      var v = t - d.t > 90 ? 0 : d.v;
      var stops = s.low ? [0, s.low] : [0], last = stops[stops.length - 1];
      var pick = function (y) {
        if (y > last + 90) { return stops.length; }
        return stops.reduce(function (best, k, i) { return Math.abs(y - k) < Math.abs(y - stops[best]) ? i : best; }, 0);
      };
      var here = pick(at), began = pick(d.from), flung = pick(at + v * 160);
      var to = flung > here ? Math.min(flung, Math.max(here, began + 1)) : Math.max(flung, Math.min(here, began - 1));
      // The slide starts at the finger's own speed and eases to a stop, so letting go never jolts it.
      var curve = function (goal, ms) {
        var far = Math.abs(goal - at);
        var steep = far > 1 && v * (goal - at) > 0 ? Math.abs(v) * ms / far : 0;
        var x1 = steep > 5 ? 1 / steep : 0.2, y1 = Math.min(1, 0.2 * steep);
        return 'cubic-bezier(' + x1.toFixed(3) + ', ' + y1.toFixed(3) + ', .3, 1)';
      };
      // Pulled away, it leaves no faster than the finger was going: a slow pull closes over up to half a second.
      if (to === stops.length) {
        var away = v > 0 ? Math.max(220, Math.min(480, 1.6 * (s.shut - at) / v)) : MS;
        outCurve = curve(s.shut, away);
        if (o.close) { o.close(away); } else { close(away); }
        return;
      }
      var goal = stops[to];
      slide(goal, MS, curve(goal, MS), function () { rest(goal); });
    }

    // A grip: pointer drags (mouse, pen, and touch on a grip outside the scrolling body).
    panel.addEventListener('pointerdown', function (e) {
      if (!o.grips || drag || state === 'shut' || e.button > 0) { return; }
      var g = e.target.closest(o.grips);
      if (!g || !panel.contains(g) || e.target.closest('button, a, input, select, textarea, label, [contenteditable]')) { return; }
      if (e.pointerType === 'touch' && body.contains(e.target)) { return; }  // the body's own touch handling has it
      begin(e.clientY, e.timeStamp, e.pointerId);
      try { panel.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    });
    panel.addEventListener('pointermove', function (e) {
      if (drag && e.pointerId === drag.id) { move(e.clientY, e.timeStamp); }
    });
    function up(e) { if (drag && e.pointerId === drag.id) { finish(e.timeStamp); } }
    panel.addEventListener('pointerup', up);
    panel.addEventListener('pointercancel', up);

    // The body hands a vertical pull to the sheet, as an iOS sheet does.
    function scrolledInside(n) {
      for (; n && n !== body; n = n.parentElement) {
        if (n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { return true; }
      }
      return false;
    }
    body.addEventListener('touchstart', function (e) {
      touch = null;
      if (drag || state === 'shut' || e.touches.length !== 1) { return; }
      if (e.target.closest('textarea, [contenteditable], input[type=range]' + (o.keep ? ', ' + o.keep : ''))) { return; }
      var f = e.touches[0];
      touch = { id: f.identifier, x: f.clientX, y: f.clientY, taken: false, inner: scrolledInside(e.target) };
    }, { passive: true });
    body.addEventListener('touchmove', function (e) {
      if (!touch) { return; }
      var f = [].filter.call(e.changedTouches, function (c) { return c.identifier === touch.id; })[0];
      if (!f) { return; }
      if (!touch.taken) {
        var dx = f.clientX - touch.x, dy = f.clientY - touch.y;
        var low = state === 'low' || (state === 'moving' && shift(panel) > 1);
        var down = dy > 0 && body.scrollTop <= 0 && !touch.inner, grow = dy < 0 && low;
        if (Math.abs(dy) < 8 || Math.abs(dy) < Math.abs(dx) * 1.5) {
          if (Math.abs(dx) >= 8) { touch = null; return; }  // a sideways gesture: not the sheet's
          // Not decided yet, but a scroll that may become the sheet's must not start: once it has, iOS won't hand it back.
          if ((down || grow) && e.cancelable) { e.preventDefault(); }
          return;
        }
        // Once the content has begun scrolling the move can't be taken back; leave it to the scroll.
        if (!(down || grow) || !e.cancelable || state === 'shut') { touch = null; return; }
        touch.taken = true;
        begin(f.clientY, e.timeStamp, 'touch');
      }
      e.preventDefault();
      if (drag) { move(f.clientY, e.timeStamp); }
    }, { passive: false });
    function letGo(e) {
      if (!touch) { return; }
      var was = touch.taken;
      touch = null;
      if (!was || !drag || drag.id !== 'touch') { return; }
      finish(e.timeStamp);
      // The pull was a drag, not a tap: the button it began on stays untouched.
      var eat = function (c) { c.stopPropagation(); c.preventDefault(); };
      panel.addEventListener('click', eat, true);
      setTimeout(function () { panel.removeEventListener('click', eat, true); }, 400);
    }
    body.addEventListener('touchend', letGo);
    body.addEventListener('touchcancel', letGo);

    panel.osmosisSheet = { open: open, close: close, get state() { return state; } };
    return panel.osmosisSheet;
  };
})();
