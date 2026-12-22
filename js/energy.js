/* Energy: draws the current between the hands and its transformation into the dashboard outline.
   One SVG, one render() call. GSAP only tweens the numbers in `state`, so load and scroll motion share the same picture. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  var inOut = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  /* Connections as drawn in Figma: [AI fingertip, human fingertip]. The first one becomes the top edge. */
  var LINES = [[0, 0], [1, 0], [3, 1], [0, 2], [1, 2], [2, 3], [4, 4]];
  /* The current runs along these: line, amplitude, seed */
  var ARCS = [[0, 1, 1.7], [0, 0.65, 9.3], [1, 0.75, 4.1], [3, 0.7, 14.9]];
  var STEPS = 26;

  /* smooth 1-D value noise, -1…1 */
  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }
  function noise(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), f); }

  function el(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
  var f1 = function (v) { return Math.round(v * 10) / 10; };

  Astra.createEnergy = function (svg, move) {
    var cfg = Astra.config.energy;
    var state = {
      nodes: 0, draw: 0,                                   // page load
      hands: 0, calm: 0, bundle: 0, sides: 0, bottom: 0    // scroll
    };
    var time = 0, dirty = true;

    var defs = el('defs', {}, svg), g = el('radialGradient', { id: 'tip-glow' }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }, g); el('stop', { offset: .35, 'stop-color': '#d9efff', 'stop-opacity': .45 }, g); el('stop', { offset: 1, 'stop-color': '#bfe3ff', 'stop-opacity': 0 }, g);

    var glows = [0, 1].map(function () { return el('ellipse', { fill: 'url(#tip-glow)' }, svg); });
    var base = el('g', { fill: 'none', stroke: '#fff', 'stroke-linecap': 'round' }, svg);
    var lines = LINES.map(function () { return el('path', {}, base); });
    var arcs = ARCS.map(function () {
      return { halo: el('path', { stroke: '#c9e8ff', 'stroke-width': 5, 'stroke-linejoin': 'round' }, base), core: el('path', { stroke: '#fff', 'stroke-width': 1.15, 'stroke-linejoin': 'round' }, base) };
    });
    var outlineHalo = el('path', { 'stroke-width': 5, opacity: .16 }, base), outline = el('path', { 'stroke-width': 1.5, 'stroke-linecap': 'square' }, base);
    var sparks = [];
    for (var i = 0; i < cfg.sparks; i++) sparks.push({
      tail: el('path', { stroke: '#fff', 'stroke-width': 1.6 }, base), dot: el('circle', { r: 1.9, fill: '#fff' }, svg),
      arc: i % ARCS.length, back: i % 2 === 1, t: -i * 0.37, v: 0.8 + 0.4 * ((i * 0.618) % 1)
    });
    var nodes = [];
    for (i = 0; i < 10; i++) nodes.push(el('rect', { fill: '#acd7fb', stroke: '#fff', 'stroke-width': 2 }, svg));

    function show(e, v) { e.setAttribute('opacity', v.toFixed(3)); e.style.display = v < 0.004 ? 'none' : ''; }

    /* point on arc k at 0…1 */
    function arcPoint(k, u, ends, amp) {
      var a = ARCS[k], A = ends[a[0]][0], B = ends[a[0]][1], dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      var sp = cfg.speed, env = Math.pow(Math.sin(Math.PI * u), 0.6);
      var n = noise(u * 4 + a[2] + time * 1.5 * sp) * 1.0 + noise(u * 13 - a[2] + time * 6.5 * sp) * 0.42 + noise(u * 29 + a[2] * 3 - time * 13 * sp) * 0.16;
      var off = n * env * amp * a[1];
      return { x: A.x + dx * u - dy / len * off, y: A.y + dy * u + dx / len * off };
    }
    function path(pts) { var d = ''; for (var i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + f1(pts[i].x) + ' ' + f1(pts[i].y); return d; }

    function render() {
      var L = Astra.L; if (!L) return;
      var S = state, R = L.rect, H = S.hands;
      var ax = L.moveAi.x * H, ay = L.moveAi.y * H, hx = L.moveHuman.x * H, hy = L.moveHuman.y * H;
      move(ax, ay, hx, hy, H);

      /* fingertips; while bundling, every end slides onto the index fingertip of its hand */
      var spread = 0.45, ai = [], hu = [], merge = [];
      for (var i = 0; i < 5; i++) {
        var b = i === 0 ? 0 : inOut(clamp((S.bundle * (1 + spread) - spread * (4 - i) / 3)));
        merge.push(b);
        ai.push({ x: mix(L.ai[i].x, L.ai[0].x, b) + ax, y: mix(L.ai[i].y, L.ai[0].y, b) + ay });
        hu.push({ x: mix(L.human[i].x, L.human[0].x, b) + hx, y: mix(L.human[i].y, L.human[0].y, b) + hy });
      }
      var TL = ai[0], TR = hu[0];

      /* straight lines: draw from the AI hand to the human hand on load */
      var ends = [], live = 1 - S.calm;
      LINES.forEach(function (ln, k) {
        var A = ai[ln[0]], B = hu[ln[1]]; ends.push([A, B]);
        var p = clamp(S.draw * 1.5 - k * 0.5 / 6);
        /* a line disappears once all its loose ends have reached the index fingertips */
        var home = Math.min(ln[0] ? merge[ln[0]] : 1, ln[1] ? merge[ln[1]] : 1), gone = k ? smooth(0.82, 1, home) : 0;
        var breathe = 1 - 0.28 * live * (0.5 + 0.5 * noise(time * 1.3 + k * 7));
        lines[k].setAttribute('d', 'M' + f1(A.x) + ' ' + f1(A.y) + 'L' + f1(mix(A.x, B.x, p)) + ' ' + f1(mix(A.y, B.y, p)));
        lines[k].setAttribute('stroke-width', k ? 1 : mix(1, 1.5, S.bundle));
        show(lines[k], p <= 0 ? 0 : breathe * (1 - gone));
      });

      /* the current */
      var amp = cfg.amplitude * Math.max(L.s, 0.55) * live, on = live * smooth(0.25, 0.9, S.draw);
      arcs.forEach(function (a, k) {
        if (on < 0.01) { show(a.core, 0); show(a.halo, 0); return; }
        var reach = clamp(S.draw * 1.5 - 0.25), pts = [];
        for (var i = 0; i <= STEPS; i++) pts.push(arcPoint(k, i / STEPS * reach, ends, amp));
        var d = path(pts), fl = 0.55 + 0.45 * noise(time * 5 * cfg.speed + k * 11);
        a.core.setAttribute('d', d); a.halo.setAttribute('d', d);
        show(a.core, on * (0.45 + 0.4 * fl)); show(a.halo, on * (0.1 + 0.12 * fl));
      });
      sparks.forEach(function (sp) {
        var t = sp.t, vis = on * smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t)) * smooth(0.85, 1, S.draw);
        if (vis < 0.01) { show(sp.dot, 0); show(sp.tail, 0); return; }
        var pts = []; for (var i = 0; i <= 4; i++) { var q = clamp(t - i * 0.016); pts.push(arcPoint(sp.arc, sp.back ? 1 - q : q, ends, amp)); }
        sp.dot.setAttribute('cx', f1(pts[0].x)); sp.dot.setAttribute('cy', f1(pts[0].y)); sp.tail.setAttribute('d', path(pts));
        show(sp.dot, vis); show(sp.tail, vis * 0.7);
      });
      [TL, TR].forEach(function (p, i) {
        var r = 40 * Math.max(L.s, 0.5) * (1 + 0.08 * noise(time * 2.1 + i * 5));
        glows[i].setAttribute('cx', f1(p.x)); glows[i].setAttribute('cy', f1(p.y)); glows[i].setAttribute('rx', f1(r)); glows[i].setAttribute('ry', f1(r));
        show(glows[i], cfg.glow * smooth(0, 1, S.draw) * (0.82 + 0.18 * noise(time * 3.3 + i * 9)) * (1 - 0.55 * S.calm) * (1 - S.sides));
      });

      /* rectangle: the sides are pulled down out of the two corners, then the bottom edge closes */
      var drop = R.h * S.sides, half = (TR.x - TL.x) / 2 * S.bottom, BL = { x: TL.x, y: TL.y + drop }, BR = { x: TR.x, y: TR.y + drop };
      if (S.sides > 0) {
        var d = 'M' + f1(BL.x + half) + ' ' + f1(BL.y) + 'H' + f1(BL.x) + 'V' + f1(TL.y) + 'M' + f1(BR.x - half) + ' ' + f1(BR.y) + 'H' + f1(BR.x) + 'V' + f1(TR.y);
        outline.setAttribute('d', d); outlineHalo.setAttribute('d', d + 'M' + f1(TL.x) + ' ' + f1(TL.y) + 'L' + f1(TR.x) + ' ' + f1(TR.y));
      }
      show(outline, S.sides > 0 ? 1 : 0); show(outlineHalo, S.sides > 0 ? 0.16 : 0);

      /* square nodes: ten on the fingertips, four of them end up as the corners */
      var size = L.node, tone = smooth(0.2, 1, S.sides);
      for (i = 0; i < 10; i++) {
        var human = i > 4, j = i % 5, corner = j === 0, falling = j === 4, p = (human ? hu : ai)[j];
        if (falling) p = { x: p.x, y: p.y + drop };
        var pop = clamp(S.nodes * 1.6 - (corner ? 0 : 0.12 * j)), z = size * mix(0.4, 1, pop) - 2;
        var n = nodes[i];
        n.setAttribute('x', f1(p.x - z / 2)); n.setAttribute('y', f1(p.y - z / 2)); n.setAttribute('width', f1(z)); n.setAttribute('height', f1(z));
        if (falling) n.setAttribute('fill', 'rgb(' + Math.round(mix(172, 211, tone)) + ',' + Math.round(mix(215, 233, tone)) + ',' + Math.round(mix(251, 247, tone)) + ')');
        show(n, pop * (corner || falling ? 1 : 1 - smooth(0.8, 1, merge[j])));
      }
    }

    return {
      state: state,
      touch: function () { dirty = true; },
      /* called every frame: redraws while the current is alive or a value changed */
      tick: function (dt) {
        var alive = state.draw > 0 && state.calm < 1;
        if (alive) {
          dt = Math.min(dt, 0.05); time += dt;
          sparks.forEach(function (sp) { sp.t += dt * cfg.sparkSpeed * sp.v; if (sp.t > 1) { sp.t = -0.25 - 0.5 * Math.abs(hash(time)); sp.arc = (sp.arc + 1) % ARCS.length; } });
        }
        if (alive || dirty) { dirty = false; render(); }
      }
    };
  };
})();
