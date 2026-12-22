/* Astra hero: page-load sequence and scroll timeline.
   Timing and easing come from js/config.js; nothing here needs editing to retime the page. */
(function () {
  'use strict';
  gsap.registerPlugin(ScrollTrigger);
  var C = Astra.config, root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return gsap.utils.toArray(s); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Side rails: Execute · Test · Run at the Figma rhythm ---------- */
  function buildRails() {
    var words = [['Execute', 51], ['Test', 27], ['Run', 24]];
    $$('[data-rail]').forEach(function (rail) {
      var y = +rail.getAttribute('data-rail'), html = '';
      for (var i = 0; y < Astra.L.sceneH; i++) { var w = words[i % 3]; html += '<span style="top:' + y.toFixed(1) + 'px">' + w[0] + '</span><i style="top:' + (y + w[1] + 34.8).toFixed(1) + 'px"></i>'; y += w[1] + 73.2; }
      rail.innerHTML = html;
    });
  }

  /* ---------- Hands and tags follow the energy state, so tips and lines can never drift apart ---------- */
  var setters = {};
  ['hand-ai', 'hand-human', 'tag-ai', 'tag-human'].forEach(function (k) { var e = $('[data-move="' + k + '"]'); setters[k] = { x: gsap.quickSetter(e, 'x', 'px'), y: gsap.quickSetter(e, 'y', 'px') }; });
  function moveHands(ax, ay, hx, hy, t) {
    var L = Astra.L;
    setters['hand-ai'].x(ax); setters['hand-ai'].y(ay); setters['hand-human'].x(hx); setters['hand-human'].y(hy);
    setters['tag-ai'].x(L.tagAi.x * t); setters['tag-ai'].y(L.tagAi.y * t); setters['tag-human'].x(L.tagHuman.x * t); setters['tag-human'].y(L.tagHuman.y * t);
  }

  Astra.layout(); buildRails();
  var energy = Astra.createEnergy($('[data-energy]'), moveHands), E = energy.state;
  var walk = Astra.createWalkthrough(reduced);

  /* ==========================================================================
     1. Page load
     ========================================================================== */
  function buildIntro() {
    var I = C.intro, tl = gsap.timeline({ paused: true });
    var add = function (target, from, key, extra) {
      var k = I[key], to = { duration: k.for, ease: k.ease, stagger: k.stagger || 0 };
      for (var p in from) to[p] = p === 'autoAlpha' ? 1 : 0;
      tl.fromTo(target, from, Object.assign(to, extra || {}), k.at);
    };
    // background and leaves
    add('[data-sky]', { autoAlpha: 0 }, 'sky');
    tl.fromTo('.leaves', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, ease: 'sine.out' }, I.leaves.at);
    add('[data-leaf="right"]', { rotation: -I.leaves.angle, y: -I.leaves.drop }, 'leaves');
    add('[data-leaf="left"]', { rotation: -I.leaves.angle, y: -I.leaves.drop }, 'leaves');
    add('.rail', { autoAlpha: 0 }, 'sky', { delay: 0.3 });
    // navigation, headline, underline, buttons
    add('[data-nav]', { autoAlpha: 0, y: I.nav.y }, 'nav');
    add('[data-badge]', { autoAlpha: 0, y: I.badge.y }, 'badge');
    add('.title__line', { autoAlpha: 0, y: I.headline.y }, 'headline');
    var line = $('[data-underline-path]'), light = $('[data-underline-light]'), len = line.getTotalLength(), pen = { p: 0 };
    gsap.set(line, { strokeDasharray: len + 2 });
    tl.fromTo(pen, { p: 0 }, {
      p: 1, duration: I.underline.for, ease: I.underline.ease, onUpdate: function () {
        var pt = line.getPointAtLength(len * pen.p);
        line.style.strokeDashoffset = (len + 2) * (1 - pen.p);
        light.setAttribute('cx', pt.x); light.setAttribute('cy', pt.y); light.setAttribute('opacity', Math.sin(Math.PI * pen.p) * 0.9);
      }
    }, I.underline.at);
    line.style.strokeDashoffset = len + 2;
    add('[data-cta]', { autoAlpha: 0, y: I.ctas.y }, 'ctas');
    // hands, with their tags and descriptions
    [['ai', -1], ['human', 1]].forEach(function (h) {
      tl.fromTo('[data-enter="' + h[0] + '"]', { x: function () { return h[1] * Astra.L.vw * I.hands.distance; } }, { x: 0, duration: I.hands.for, ease: I.hands.ease }, I.hands.at);
      tl.fromTo('[data-enter="' + h[0] + '"]', { autoAlpha: 0 }, { autoAlpha: 1, duration: I.hands.for * 0.55, ease: 'sine.out' }, I.hands.at);
    });
    // energy
    tl.fromTo(E, { nodes: 0 }, { nodes: 1, duration: I.nodes.for, ease: I.nodes.ease, onUpdate: energy.touch }, I.nodes.at);
    tl.fromTo(E, { draw: 0 }, { draw: 1, duration: I.energy.for, ease: I.energy.ease, onUpdate: energy.touch }, I.energy.at);
    return tl;
  }

  /* ==========================================================================
     2. Scroll: hero → dashboard (0–100 on the timeline = config percentages)
     ========================================================================== */
  function buildScroll() {
    var S = C.scroll;
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '[data-story]', start: 'top top', end: function () { return '+=' + Astra.L.scroll; },
        scrub: S.smoothing || true, invalidateOnRefresh: true
      },
      onUpdate: function () { energy.touch(); walk.sync(tl.progress()); }
    });
    var step = function (target, from, to, key) {
      var k = S[key]; to.duration = k.range[1] - k.range[0]; to.ease = k.ease; to.immediateRender = false;
      tl.fromTo(target, from, to, k.range[0]);
    };
    var state = function (prop, key) { var a = {}, b = {}; a[prop] = 0; b[prop] = 1; step(E, a, b, key); };

    // stage 1: energy transformation
    step('[data-desc]', { autoAlpha: 1 }, { autoAlpha: 0 }, 'descriptions');
    state('calm', 'calm'); state('hands', 'hands'); state('bundle', 'bundle');
    if (Astra.L.mobile) step('.tag', { opacity: 1 }, { opacity: 0 }, 'descriptions');
    step('[data-arcs-top]', { autoAlpha: 1 }, { autoAlpha: 0 }, 'hands');
    // stage 2: rectangle and light sky
    state('sides', 'sides'); state('bottom', 'bottom');
    step('[data-sky-product]', { opacity: 0 }, { opacity: 1 }, 'sky');
    // stage 3: tabs unfold left to right with the lines behind them, then the dashboard rises
    var tabs = $$('.tab'), r = S.tabs.range, span = r[1] - r[0];
    tl.fromTo('[data-strip-line]', { scaleX: 0 }, { scaleX: 1, duration: span, immediateRender: false }, r[0]);
    tl.fromTo('[data-hatch]', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: span, immediateRender: false }, r[0]);
    tabs.forEach(function (t, i) {
      tl.fromTo(t, { clipPath: 'inset(0 100% 0 0 round 4px)', x: -10 }, { clipPath: 'inset(0 0% 0 0 round 4px)', x: 0, duration: span * 0.42, ease: S.tabs.ease, immediateRender: false }, r[0] + i * span * 0.58 / 3);
    });
    step('[data-dash]', { autoAlpha: 0, y: S.dashboard.y }, { autoAlpha: 1, y: 0 }, 'dashboard');
    tl.set({}, {}, 100);

    // start state (immediateRender is off so load and scroll tweens never overwrite each other)
    gsap.set('[data-sky-product]', { opacity: 0 }); gsap.set('[data-strip-line]', { scaleX: 0 });
    gsap.set(['[data-hatch]', '.tab'], { clipPath: 'inset(0 100% 0 0)' }); gsap.set('[data-dash]', { autoAlpha: 0 });
    return tl;
  }

  /* Reduced motion: no scroll scene. The finished second frame is shown, tabs switch without movement. */
  function showStatic() {
    root.style.setProperty('--story-h', 'auto');
    Object.assign(E, { nodes: 1, draw: 1, hands: 1, calm: 1, bundle: 1, sides: 1, bottom: 1 });
    gsap.set(['[data-desc]', '[data-arcs-top]'].concat(Astra.L.mobile ? ['.tag'] : []), { autoAlpha: 0 });
    energy.touch(); energy.tick(0); walk.play(0);
  }

  /* ---------- Menu (tablet and mobile) ---------- */
  function initMenu() {
    var b = $('.burger'), m = $('#mobile-menu');
    var toggle = function (open) { b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); m.hidden = !open; };
    b.addEventListener('click', function () { toggle(m.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { toggle(false); b.focus(); } });
  }

  /* ---------- Start ---------- */
  function start() {
    Astra.layout(); buildRails(); initMenu();
    if (reduced) { root.classList.add('is-ready'); showStatic(); onResize(showStatic); return; }

    var intro = buildIntro(), scroll = buildScroll(), scene = $('[data-scene]'), inView = true;
    var wave = Astra.createHandWave($('.hand--ai'));
    Astra.timelines = { intro: intro, scroll: scroll };
    root.classList.add('is-ready');

    if (window.scrollY > window.innerHeight * 0.15) intro.progress(1);        // reloaded part-way down: skip the opening
    else {
      intro.play();
      // someone who scrolls early should not wait: finish the opening quickly instead of cutting it
      var hurry = function () { if (window.scrollY > 40) { gsap.to(intro, { timeScale: 4, duration: 0.3 }); window.removeEventListener('scroll', hurry); } };
      window.addEventListener('scroll', hurry, { passive: true });
    }

    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }).observe(scene);
    gsap.ticker.add(function (t, dt) { if (inView) { energy.tick(dt / 1000); if (intro.time() > C.intro.hands.at) wave.tick(dt / 1000); } });
    window.addEventListener('scroll', function () { walk.sync(scroll.progress()); }, { passive: true });

    onResize(function (modeChanged) {
      if (modeChanged) { location.reload(); return; }                         // desktop ↔ mobile use different timelines
      ScrollTrigger.refresh(); energy.touch(); wave.resize(); walk.relayout();
    });
  }
  function onResize(fn) {
    var w = Astra.L.vw, h = window.innerHeight, timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer); timer = setTimeout(function () {
        var nw = root.clientWidth, nh = window.innerHeight;
        if (nw === w && (Astra.L.mobile ? Math.abs(nh - h) < 140 : nh === h)) return;   // ignore the mobile address bar
        w = nw; h = nh; var was = Astra.L.mobile; Astra.layout(); buildRails(); fn(was !== Astra.L.mobile);
      }, 120);
    });
  }

  /* wait for the headline font and the hands so nothing pops in, but never longer than 2.5s */
  var ready = [document.fonts.load('64px "Season Mix"'), document.fonts.load('16px Switzer')].concat(['.sky__plate--hero', '.hand--ai img', '.hand--human', '.leaf--right', '.leaf--left'].map(function (s) { return $(s).decode().catch(function () {}); }));
  Promise.race([Promise.all(ready), new Promise(function (r) { setTimeout(r, 2500); })]).then(start, start);
})();
