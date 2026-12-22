/* Dashboard walkthrough: tabs, animated cursor, lifted element and floating panel. */
(function () {
  'use strict';
  Astra.createWalkthrough = function (reduced) {
    var cfg = Astra.config.walkthrough, STAGES = Astra.config.stages;
    var $ = function (s) { return document.querySelector(s); };
    var frame = $('[data-frame]'), panel = $('[data-panel]'), cursor = $('[data-cursor]'), home = $('[data-target="home"]');
    var tabs = [].slice.call(document.querySelectorAll('.tab'));
    var bars = document.querySelectorAll('[data-bars] rect'), progress = $('[data-progress]');
    var pos = { x: 0, y: 0 }, tl = null, stage = 0, lifted = null, active = false, started = false, cursorOn = false, panelOn = false;

    function box(el) { var f = frame.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height }; }
    function visible(el) { return el.offsetParent !== null; }
    function setCursor() { gsap.set(cursor, { x: pos.x, y: pos.y }); }

    /* ---------- State ---------- */
    function selectTab(i) {
      stage = i;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      $('#dashboard').setAttribute('aria-labelledby', 'tab-' + i);
    }
    function lift(el) {
      if (lifted === el) return;
      drop();
      lifted = el; el.classList.add('is-lifted');
      gsap.to(el, { y: cfg.lift.y * Astra.L.d, scale: cfg.lift.scale, duration: reduced ? 0 : cfg.lift.for, ease: cfg.lift.ease, overwrite: true });
    }
    function drop() {
      if (!lifted) return;
      var el = lifted; lifted = null; el.classList.remove('is-lifted');
      gsap.to(el, { y: 0, scale: 1, duration: reduced ? 0 : cfg.lift.for, ease: cfg.lift.ease, overwrite: true });
    }
    function fillPanel(st) {
      $('[data-panel-eyebrow]').textContent = st.eyebrow; $('[data-panel-title]').textContent = st.title; $('[data-panel-desc]').textContent = st.text;
      $('[data-panel-stats]').innerHTML = st.stats.map(function (s) { return '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>'; }).join('');
    }
    /* Panel position in frame px. 'figma' is the exact spot in the design. */
    function placePanel(st) {
      var L = Astra.L, d = L.d, w = panel.offsetWidth, h = panel.offsetHeight, x, y, t = box($('[data-target="' + st.target + '"]'));
      if (L.mobile) {
        x = (L.rect.w - w) / 2;
        y = t.y + t.h + 16;
      } else if (st.place === 'figma') { x = 881 * L.u; y = 201 * L.u; }
      else if (st.place === 'right') { x = t.x + t.w + 75 * d; y = t.y + 46 * d; }
      else { x = t.x - w * 0.62; y = t.y - h - 20 * d; }
      if (!L.mobile) x = Math.min(x, L.vw - L.rect.x - w - 10);        // stay inside the window on tablets
      gsap.set(panel, { left: x, top: y });
    }
    function hidePanel(fast) {
      if (!panelOn) return; panelOn = false;
      gsap.to(panel, { autoAlpha: 0, x: fast ? 0 : -8, duration: reduced ? 0 : 0.28, ease: 'power1.out', overwrite: true });
    }
    function showPanel(st) {
      fillPanel(st); placePanel(st); panelOn = true;
      if (reduced) { gsap.set(panel, { autoAlpha: 1, x: 0 }); return; }
      gsap.fromTo(panel, { autoAlpha: 0, x: Astra.L.mobile ? 0 : cfg.panel.x, y: Astra.L.mobile ? 12 : 0 }, { autoAlpha: 1, x: 0, y: 0, duration: cfg.panel.for, ease: cfg.panel.ease, overwrite: true });
      gsap.fromTo('[data-panel-ticks]', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, delay: 0.2, ease: 'power2.out', overwrite: true });
    }

    /* ---------- Cursor ---------- */
    /* Where the pointer rests on each element: share of width, share of height. `running` is the Figma position. */
    var REST = { running: [0.4355, 0.826], findings: [0.5, 0.84], actions: [0.5, 0.42], home: [0.42, 0.42], tab: [0.66, 0.5] };
    function restOn(el, key) { var b = box(el), r = REST[key]; return { x: b.x + b.w * r[0], y: b.y + b.h * r[1] }; }

    /* one curved move, measured when it starts so it stays correct after a resize or scroll */
    function travel(el, key) {
      var p = { t: 0 }, from, to, mid, tw;
      tw = gsap.to(p, {
        t: 1, duration: cfg.cursor.max, ease: cfg.cursor.ease,
        onStart: function () {
          from = { x: pos.x, y: pos.y }; to = restOn(el, key);
          var dx = to.x - from.x, dy = to.y - from.y, side = dx < 0 ? 1 : -1;
          mid = { x: (from.x + to.x) / 2 - dy * cfg.cursor.curve * side, y: (from.y + to.y) / 2 + dx * cfg.cursor.curve * side };
        },
        onUpdate: function () {
          if (!from) return;
          var t = p.t, k = 1 - t;
          pos.x = k * k * from.x + 2 * k * t * mid.x + t * t * to.x; pos.y = k * k * from.y + 2 * k * t * mid.y + t * t * to.y; setCursor();
        }
      });
      var a = restOn(el, key), dist = Math.hypot(a.x - (tl.lastX || pos.x), a.y - (tl.lastY || pos.y));
      tw.duration(Math.min(cfg.cursor.max, cfg.cursor.min + dist / 1800)); tl.lastX = a.x; tl.lastY = a.y;
      return tw;
    }
    function press() { return gsap.timeline().to(cursor, { scale: 0.86, duration: 0.11, ease: 'power1.out' }).to(cursor, { scale: 1, duration: 0.22, ease: 'power2.out' }); }
    function showCursor() { if (!cursorOn) { cursorOn = true; gsap.to(cursor, { autoAlpha: 1, duration: 0.35, overwrite: 'auto' }); } }

    /* small response in the part of the dashboard that belongs to the stage */
    function accent(i) {
      if (reduced) return;
      if (i === 2) gsap.fromTo(bars, { scaleY: 0.86, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.9, ease: 'power3.out', stagger: 0.03, overwrite: true });
      if (i === 3) gsap.fromTo(progress, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true });
    }

    /* ---------- One stage ---------- */
    function play(i, opts) {
      opts = opts || {};
      var st = STAGES[i], target = $('[data-target="' + st.target + '"]');
      if (tl) tl.kill();
      if (reduced) { selectTab(i); home.classList.add('is-active'); lift(target); showPanel(st); pos = restOn(target, st.target); setCursor(); gsap.set(cursor, { autoAlpha: 1, scale: 1 }); cursorOn = true; return; }

      gsap.set(cursor, { scale: 1, transformOrigin: '10% 10%' });
      tl = gsap.timeline({ delay: opts.delay || 0 });
      if (!cursorOn) {                                                    // first appearance: drift in from the middle of the frame
        pos = opts.from || { x: Astra.L.rect.w * 0.52, y: Astra.L.rect.tab + 190 * Astra.L.d }; setCursor();
      }
      tl.add(showCursor);
      hidePanel();
      if (opts.clickTab) {
        tl.add(travel(tabs[i], 'tab'), '+=0.1').add(function () { selectTab(i); }, '+=' + cfg.pause * 0.6).add(press(), '<');
      } else selectTab(i);

      if (!home.classList.contains('is-active') && visible(home)) {
        tl.add(travel(home, 'home'), '+=' + cfg.pause).add(function () { home.classList.add('is-active'); }, '-=0.06').to({}, { duration: cfg.pause * 1.6 });
      } else home.classList.add('is-active');

      tl.add(function () { if (lifted && lifted !== target) drop(); });
      tl.add(travel(target, st.target), '+=0.02')
        .add(function () { lift(target); accent(i); }, '-=0.08')
        .add(function () { showPanel(st); }, '+=' + (cfg.lift.for * 0.6));
    }

    /* leaving the dashboard: put everything back so the scroll transition reverses cleanly */
    function hide() {
      if (tl) { tl.kill(); tl = null; }
      cursorOn = false; gsap.to(cursor, { autoAlpha: 0, duration: 0.25, overwrite: true });
      hidePanel(true); drop();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) {
        started = true;
        var b = box(t), f = frame.getBoundingClientRect();
        var from = e.detail ? { x: e.clientX - f.left, y: e.clientY - f.top } : { x: b.x + b.w * 0.66, y: b.y + b.h * 0.5 };
        if (!reduced) { pos = from; setCursor(); }                      // the guide picks up where the visitor clicked
        active = true; play(i, { from: from });
      });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click();
      });
    });
    gsap.set(panel, { autoAlpha: 0 }); gsap.set(cursor, { autoAlpha: 0 });

    return {
      play: play,
      /* called on scroll: starts once enough of the dashboard is on screen, resets when it scrolls away */
      sync: function (scrollProgress) {
        var L = Astra.L, r = frame.getBoundingClientRect(), need = L.mobile ? 300 * L.d : (201 + 150) * L.u;
        var want = scrollProgress >= cfg.startAt && r.top + need < window.innerHeight && r.bottom > 80;
        if (want && !active) {
          active = true;
          if (!started) { started = true; play(cfg.initialStage, { clickTab: true, delay: cfg.firstDelay }); } else play(stage, { delay: 0.15 });
        } else if (active && scrollProgress < cfg.startAt - 0.04) { active = false; hide(); }
      },
      relayout: function () { if (lifted && panelOn) { placePanel(STAGES[stage]); if (!tl || !tl.isActive()) { pos = restOn(lifted, STAGES[stage].target); setCursor(); } } }
    };
  };
})();
