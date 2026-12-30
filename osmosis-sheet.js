/*
 * Bottom sheets that move the same way in every app of the site. Loaded next to the version badge:
 *   <script src="https://example.org/osmosis-sheet.js" defer></script>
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
 * (iOS repaints such text badly); low, it is held by `top` instead. Everywhere but on iOS it does keep a layer of its own, for
 * good: Chrome drops a layer as its slide ends and draws the panel anew, and on a tablet it was missing for a frame or two. Grips outside the body need
 * `touch-action:none`. `keep` names areas of the body that keep every gesture (a 3D view).
 *
 * On a big screen (720px wide and 600 tall or more: tablets and computers) it opens as a card in
 * the middle instead: about 600px wide near the top, every corner rounded, rising and fading in, with no
 * dragging; its `.grab` handle is hidden. A screen that changes size while it is open (a turned
 * tablet, a resized window) moves it between the two at once.
 *
 * On a phone held sideways it is a panel against the right edge, where the right thumb is: the full height, about
 * 390px wide next to the safe area, sliding in from the right, the page still in view on the left. Dragging a grip to the
 * right, or swiping right anywhere in the content that does not itself scroll sideways, puts it away. It carries the class `osmosis-sheet-side`, for an app's own padding and button places.
 *
 * While a field in it has the phone's keyboard, the sheet sits right on the keyboard, no taller than what still shows,
 * so its title bar stays below the status bar and the field in sight; it does not drag meanwhile (iOS slid
 * Deploy's "Add an app" sheet up under the clock).
 */
(function () {
  'use strict';
  if (window.osmosisSheet) { return; }

  var REACH = 0.4, MS = 320, EASE = 'cubic-bezier(.2, .8, .3, 1)';
  function still() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  // Big enough for a card in the middle (Home Control's spec: width only for columns; a card also needs the height).
  function roomy() { return innerWidth >= 720 && innerHeight >= 600; }
  // A phone on its side: short and wide, but narrower than any tablet, so a tablet with its keyboard up never counts.
  var SIDE = '(orientation: landscape) and (min-width: 560px) and (max-width: 1000px) and (max-height: 480px)';
  function wanted() { return roomy() ? 'card' : matchMedia(SIDE).matches ? 'side' : ''; }
  var keysStyled = false;
  function keysStyle() {
    if (keysStyled) { return; }
    keysStyled = true;
    var st = document.createElement('style');
    st.textContent = '.osmosis-sheet-keys{top:auto!important;bottom:var(--osmosis-keys-bottom,0px)!important;transform:none!important;' +
      'transition:none!important;max-height:calc(var(--osmosis-keys-h,100vh) - env(safe-area-inset-top,0px) - 8px)!important}' +
      '.osmosis-sheet-side.osmosis-sheet-keys{height:var(--osmosis-keys-h,100vh)!important;max-height:none!important}';
    document.head.appendChild(st);
  }
  var styled = false;
  function cardStyle() {
    if (styled) { return; }
    styled = true;
    var st = document.createElement('style');
    // Near the top rather than centred, so a card whose content arrives late grows downward and never jumps
    // (the same as Home Control's panel).
    st.textContent = '.osmosis-sheet-card{top:clamp(24px,10vh,96px)!important;bottom:auto!important;left:0!important;right:0!important;' +
      'margin:0 auto!important;width:min(600px,calc(100% - 48px))!important;max-width:none!important;' +
      'height:auto!important;max-height:calc(100% - clamp(24px,10vh,96px) - 24px)!important;' +
      'border-radius:var(--osmosis-card-r,26px)!important;box-shadow:0 24px 80px rgba(0,0,0,.35)!important}' +
      '.osmosis-sheet-card .grab{visibility:hidden}' +
      '.osmosis-sheet-side{top:0!important;bottom:0!important;left:auto!important;right:0!important;margin:0!important;' +
      'width:calc(min(390px,50%) + env(safe-area-inset-right,0px))!important;max-width:none!important;' +
      'height:auto!important;max-height:none!important;box-shadow:-16px 0 60px rgba(0,0,0,.35)!important;' +
      'border-radius:var(--osmosis-card-r,26px) 0 0 var(--osmosis-card-r,26px)!important}' +
      '.osmosis-sheet-side .grab{visibility:hidden}';
    document.head.appendChild(st);
  }

  var kept = false;
  function keepLayer(panel) {
    if (!kept) {
      kept = true;
      var st = document.createElement('style');
      st.textContent = '@supports not (-webkit-touch-callout:none){.osmosis-sheet-own{will-change:transform}}';
      document.head.appendChild(st);
    }
    panel.classList.add('osmosis-sheet-own');
  }

  window.osmosisSheet = function (panel, o) {
    if (panel.osmosisSheet) { return panel.osmosisSheet; }
    keepLayer(panel);
    o = o || {};
    var body = o.body || panel;
    var state = 'shut';          // 'moving', 'low', 'full' or 'shut'
    var drag = null, touch = null, timer = 0, onEnd = null, outCurve = '';
    var shape = '', card = false, side = false;   // '' is the bottom sheet, 'card' a big screen's, 'side' a phone's on its side

    function become(to) {
      if (to === shape) { return; }
      panel.classList.remove('osmosis-sheet-card', 'osmosis-sheet-side');
      shape = to;
      card = to === 'card';
      side = to === 'side';
      if (!to) { return; }
      cardStyle();
      panel.style.setProperty('--osmosis-card-r', getComputedStyle(panel).borderTopLeftRadius || '26px');
      panel.classList.add('osmosis-sheet-' + to);
    }
    // The bottom sheet moves up and down, the side panel left and right: how far it is from its place, and how to put it there.
    function shift() {
      var m = getComputedStyle(panel).transform;
      if (!m || m === 'none') { return 0; }
      m = new DOMMatrixReadOnly(m);
      return side ? m.m41 : m.m42;
    }
    function offset(d) { return (side ? 'translateX(' : 'translateY(') + d + 'px)'; }
    function along(e) { return side ? e.clientX : e.clientY; }

    // ── the card on a big screen ──
    function fade(show, ms, then) {
      stop();
      if (still()) { ms = 0; }
      var end = function (e) {
        if (e && (e.target !== panel || e.propertyName !== 'opacity')) { return; }
        stop();
        panel.style.transition = 'none';
        if (then) { then(); }
      };
      panel.style.top = '';
      panel.style.bottom = '';
      if (!ms) { panel.style.transition = 'none'; panel.style.opacity = show ? '' : '0'; panel.style.transform = 'none'; end(); return; }
      panel.style.transition = 'opacity ' + Math.round(ms * 0.75) + 'ms ease, transform ' + ms + 'ms ' + (show ? EASE : 'ease-in');
      panel.style.opacity = show ? '1' : '0';
      panel.style.transform = show ? 'none' : 'translateY(16px) scale(.98)';
      onEnd = end;
      panel.addEventListener('transitionend', end);
      timer = setTimeout(end, ms + 80);
    }
    addEventListener('resize', function () {
      if (!panel.isConnected || state === 'shut' || state === 'moving' || drag || wanted() === shape) { return; }
      // Open while the screen changed: move it at once to its new shape, resting whole.
      stop();
      panel.style.transition = 'none';
      panel.style.top = '';
      panel.style.bottom = '';
      panel.style.opacity = '';
      panel.style.transform = 'none';
      become(wanted());
      state = 'full';
    });

    // The height of what holds it, its own height, and where it rests low. The positions below are
    // how far it sits under its full height: 0 is full, low is the thumb height, shut is off screen.
    function sizes() {
      var room = o.room ? o.room() : (getComputedStyle(panel).position === 'fixed' || !panel.offsetParent ? innerHeight : panel.offsetParent.clientHeight);
      if (side) { return { room: room, h: panel.offsetWidth, low: 0, shut: panel.offsetWidth + 24 }; }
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
        if (!e && Math.abs(shift() - y) >= 1) {
          panel.style.transition = 'none';
          panel.style.transform = offset(y);
        }
        if (then) { then(); }
      };
      if (!ms || Math.abs(shift() - y) < 1) {
        panel.style.transition = 'none';
        panel.style.transform = offset(y);
        done();
        return;
      }
      panel.style.transition = 'transform ' + Math.round(ms) + 'ms ' + (curve || EASE);
      panel.style.transform = offset(y);
      onEnd = done;
      panel.addEventListener('transitionend', done);
      timer = setTimeout(done, ms + 80);
    }

    function open() {
      if (state !== 'shut') { return; }
      // Opened again while it is still going down: it turns round where it is.
      var to = wanted(), going = !!onEnd && to === shape, at = shift();
      stop();
      drag = touch = null;
      panel.style.transition = 'none';
      panel.style.top = '';
      panel.style.bottom = '';
      panel.style.opacity = '';
      become(to);
      if (card) {
        // A card rises a little and fades in, and rests whole with no transform.
        if (!going) { panel.style.opacity = '0'; panel.style.transform = 'translateY(24px) scale(.98)'; }
        void panel.offsetHeight;
        state = 'moving';
        fade(true, MS, function () { panel.style.opacity = ''; panel.style.transform = 'none'; state = 'full'; });
        return;
      }
      var s = sizes();
      panel.style.transform = offset(going ? Math.min(at, s.shut) : s.shut);
      void panel.offsetHeight;
      state = 'moving';
      slide(s.low, MS, EASE, function () { rest(s.low); });
    }
    function close(ms, then) {
      if (state === 'shut' && !drag) { if (then) { then(); } return; }
      drag = touch = null;
      state = 'shut';
      // Closed while typing (Cancel, Add): the keyboard goes with it and it slides away as usual.
      if (typing()) {
        var f = document.activeElement;
        if (f && panel.contains(f)) { f.blur(); }
        panel.classList.remove('osmosis-sheet-keys');
      }
      // Once a card or a side panel is gone it is put back below the screen as a sheet, then the app hides it.
      var gone = function () {
        become('');
        panel.style.transform = offset(sizes().shut);
        if (then) { then(); }
        panel.style.opacity = '';
      };
      if (card) {
        // The card fades out where it is.
        outCurve = '';
        fade(false, Math.min(ms || MS, 240), gone);
        return;
      }
      var curve = outCurve || 'cubic-bezier(.4, 0, .9, .6)';
      outCurve = '';
      slide(sizes().shut, ms || MS, curve, side ? gone : then);
    }

    // Content that loads or shrinks while it rests low: once it is no taller than the thumb height
    // it rises to sit on the bottom whole.
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (state === 'low' && !drag && !shape && !sizes().low) {
          state = 'moving';
          slide(0, MS, EASE, function () { rest(0); });
        }
      }).observe(panel);
    }

    // ── the keyboard ──
    // A phone with its keyboard up shows only the part of the page above it, and iOS slides the page up under the
    // status bar to reach the field. While a field in the sheet is typed in, the sheet's bottom sits on the
    // keyboard and its height fits what still shows.
    var vv = window.visualViewport, tallest = 0, wide = innerWidth;
    function typing() { return panel.classList.contains('osmosis-sheet-keys'); }
    function fitKeys() {
      if (!panel.isConnected) { return; }
      if (innerWidth !== wide) { wide = innerWidth; tallest = 0; }
      if (vv.scale > 1.01) { return; }  // pinched to zoom: what shows is smaller, but no keyboard came
      tallest = Math.max(tallest, vv.height, innerHeight);
      var f = document.activeElement;
      var on = !card && state !== 'shut' && !!f && panel.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) &&
        tallest - vv.height > 120 && getComputedStyle(panel).position === 'fixed';
      var was = typing();
      if (on) {
        keysStyle();
        panel.style.setProperty('--osmosis-keys-bottom', Math.max(0, innerHeight - vv.offsetTop - vv.height) + 'px');
        panel.style.setProperty('--osmosis-keys-h', vv.height + 'px');
      }
      if (on !== was) { panel.classList.toggle('osmosis-sheet-keys', on); }
      // The field stays in sight in the shorter sheet.
      if (on && !was && body.contains(f)) {
        var b = body.getBoundingClientRect(), r = f.getBoundingClientRect();
        if (r.bottom > b.bottom - 12) { body.scrollTop += r.bottom - b.bottom + 12; }
        else if (r.top < b.top + 12) { body.scrollTop -= b.top + 12 - r.top; }
      }
    }
    if (vv && matchMedia('(pointer: coarse)').matches) {
      vv.addEventListener('resize', fitKeys);
      vv.addEventListener('scroll', fitKeys);
      panel.addEventListener('focusin', function () { setTimeout(fitKeys, 0); });
      panel.addEventListener('focusout', function () { setTimeout(fitKeys, 0); });
    }

    // ── dragging ──
    function begin(y, t, id) {
      stop();
      unrest();
      var at = shift();
      panel.style.transition = 'none';
      panel.style.transform = offset(at);
      var s = sizes();
      drag = { y: y, id: id, s: s, from: at, at: at, v: 0, t: t, last: y };
      state = 'moving';
    }
    function move(y, t) {
      // Never above its full height.
      var at = Math.max(0, drag.from + y - drag.y);
      panel.style.transform = offset(at);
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
      if (!o.grips || drag || card || typing() || state === 'shut' || e.button > 0) { return; }
      var g = e.target.closest(o.grips);
      if (!g || !panel.contains(g) || e.target.closest('button, a, input, select, textarea, label, [contenteditable]')) { return; }
      if (e.pointerType === 'touch' && body.contains(e.target)) { return; }  // the body's own touch handling has it
      begin(along(e), e.timeStamp, e.pointerId);
      // The click goes to whatever holds the pointer: what was pressed, until it proves a drag. Held by the panel from
      // the start, a mouse click never reached a title in the grip.
      drag.press = { x: e.clientX, y: e.clientY };
      hold(e.target, e.pointerId);
    });
    function hold(el, id) { try { el.setPointerCapture(id); } catch (x) { /* already gone */ } }
    panel.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      if (drag.press && Math.hypot(e.clientX - drag.press.x, e.clientY - drag.press.y) >= 8) { drag.press = null; hold(panel, e.pointerId); }
      move(along(e), e.timeStamp);
    });
    function up(e) { if (drag && e.pointerId === drag.id) { finish(e.timeStamp); } }
    panel.addEventListener('pointerup', up);
    panel.addEventListener('pointercancel', up);
    // A mouse dragging the sheet picks no words on its way, and never lifts words already picked: the browser would
    // take the pointer for that, and the sheet sprang back.
    function never(e) { if (drag) { e.preventDefault(); } }
    panel.addEventListener('selectstart', never);
    panel.addEventListener('dragstart', never);

    // The body hands a vertical pull to the sheet, as an iOS sheet does; a side panel takes a swipe to the right instead.
    function scrolledInside(n) {
      for (; n && n !== body; n = n.parentElement) {
        if (n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { return true; }
      }
      return false;
    }
    function slidesInside(n) {
      for (; n && n !== panel; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) { return true; }
      }
      return false;
    }
    body.addEventListener('touchstart', function (e) {
      touch = null;
      if (drag || card || typing() || state === 'shut' || e.touches.length !== 1) { return; }
      if (e.target.closest('textarea, [contenteditable], input[type=range]' + (o.keep ? ', ' + o.keep : ''))) { return; }
      var f = e.touches[0];
      touch = { id: f.identifier, x: f.clientX, y: f.clientY, taken: false, inner: side ? slidesInside(e.target) : scrolledInside(e.target) };
    }, { passive: true });
    body.addEventListener('touchmove', function (e) {
      if (!touch) { return; }
      var f = [].filter.call(e.changedTouches, function (c) { return c.identifier === touch.id; })[0];
      if (!f) { return; }
      if (!touch.taken) {
        var dx = f.clientX - touch.x, dy = f.clientY - touch.y;
        if (side) {
          if (touch.inner || (Math.abs(dx) < 8 && Math.abs(dy) < 8)) { return; }
          if (dx < Math.abs(dy) * 1.5 || !e.cancelable || state === 'shut') { touch = null; return; }  // a scroll, or the other way
          touch.taken = true;
          begin(f.clientX, e.timeStamp, 'touch');
          e.preventDefault();
          return;
        }
        var low = state === 'low' || (state === 'moving' && shift() > 1);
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
      if (drag) { move(along(f), e.timeStamp); }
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
