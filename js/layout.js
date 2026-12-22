/* Layout: turns the Figma coordinates into window coordinates.
   Sets the CSS custom properties used by styles.css and returns the numbers the animations need. */
(function () {
  'use strict';
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); };

  /* Node centres on the fingertips, Figma px. Index 0 is the index finger on both hands. */
  var AI = [[812, 674], [769, 737], [730, 741], [670, 727], [625, 741]];
  var HUMAN = [[1021, 650], [1150, 742], [1186, 852], [1210, 847], [1286, 840]];
  var MOBILE = 768;

  function set(name, value) { root.style.setProperty(name, typeof value === 'number' ? value.toFixed(3) + 'px' : value); }

  Astra.layout = function () {
    var vw = root.clientWidth, vh = window.innerHeight, mobile = vw < MOBILE, L = { vw: vw, vh: vh, mobile: mobile };
    var s, u, d, ox = 0, oy = 0, copyBottom;
    var copy = $('[data-copy]'), frame = $('[data-frame]');
    var bottomOf = function (el) { return el.offsetTop + el.offsetHeight; };

    if (mobile) {
      s = Math.min(0.62, Math.max(0.36, vw / 960));
      u = 0.72; d = Math.min(1.1, (vw - 48) / 366);
      apply();
      copyBottom = bottomOf(copy);
      ox = vw / 2 - 916.5 * s;                       // centre the gap between the fingertips
      oy = copyBottom + 26 - 425 * s;
      L.tagsY = oy + 862 * s + 26;
      set('--tags-y', L.tagsY);
    } else {
      /* Type shrinks more slowly than the artwork. If the window is short, give that extra size back
         so the descriptions under the hands stay on screen. */
      s = vw / 1920;
      for (var keep = 0.35; keep >= 0; keep -= 0.05) {
        u = s < 1 ? s + (1 - s) * keep : s;
        copyBottom = 518 * u; oy = copyBottom - 518 * s;
        if (oy + 800 * s + 124 * u <= vh) break;
      }
      d = u;
    }
    function apply() { set('--s', s); set('--u', u); set('--d', d); set('--ox', ox); set('--oy', oy); }
    apply();

    /* The rectangle sits directly below the headline block */
    var rw = mobile ? vw - 24 : 1134 * u;
    var R = L.rect = { x: (vw - rw) / 2, y: copyBottom + (mobile ? 30 : 34 * u), w: rw };
    set('--rect-x', R.x); set('--rect-y', R.y); set('--rect-w', R.w);
    R.h = frame.offsetHeight;                         // tabs + dashboard + padding
    R.tab = $('.strip').offsetHeight;

    var pt = function (p) { return { x: ox + p[0] * s, y: oy + p[1] * s }; };
    L.ai = AI.map(pt); L.human = HUMAN.map(pt);

    /* Scroll movement of the hands: the index fingertips travel to the top corners of the rectangle */
    L.moveAi = { x: R.x - L.ai[0].x, y: R.y - L.ai[0].y };
    L.moveHuman = { x: R.x + R.w - L.human[0].x, y: R.y - L.human[0].y };
    var tagAi = $('[data-move="tag-ai"]'), tagHuman = $('[data-move="tag-human"]');
    if (mobile) {
      L.tagAi = { x: 0, y: 0 }; L.tagHuman = { x: 0, y: 0 };      // tags fade out on mobile, there is no room beside the frame
    } else {
      L.tagAi = { x: -79 * s, y: R.y - 14.5 * u - tagAi.offsetTop };
      if (tagAi.offsetLeft - 79 * s + tagAi.offsetWidth > R.x - 6) L.tagAi.y = R.y - tagAi.offsetHeight - 14 * u - tagAi.offsetTop;   // no room beside the frame: sit above it
      L.tagHuman = { x: 24 * s, y: R.y - 106.5 * u - tagHuman.offsetTop };
    }

    var cfg = Astra.config.scroll;
    L.scroll = Math.round(vh * cfg.length);
    L.sceneH = Math.max(vh, Math.round(R.y + R.h + (mobile ? 90 : 272 * u)));
    set('--hero-h', Math.max(vh, 1040 * s));
    set('--scene-h', L.sceneH);
    set('--story-h', Math.max(L.sceneH + Math.round(L.scroll * cfg.pinned), L.scroll + vh + 2));
    L.s = s; L.u = u; L.d = d;
    L.node = mobile ? 10 : 14 * u;
    return (Astra.L = L);
  };
})();
