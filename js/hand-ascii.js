/* ASCII shimmer on the AI hand. A fixed grid of small symbols ( . : - = + * % # @ ) lights up in patches that drift across
   the hand: the symbol grows with the light, blinks as it changes, and a few cells flash. The hand itself does not move.
   One WebGL quad draws it over the same picture. Without WebGL, or with reduced motion, the plain <img> stays visible.
   Settings: Astra.config.handAscii */
(function () {
  'use strict';
  var W = 873, H = 411, PAD = 24;                                          // hand size in Figma px, spare room around it

  /* 5 x 5 pixel symbols, from least to most light */
  var SYMBOLS = ['..... ..... ..... ..... .....', '..... ..... ..#.. ..... .....', '..... ..#.. ..... ..#.. .....', '..... ..... .###. ..... .....', '..... .###. ..... .###. .....',
    '..#.. ..#.. ##### ..#.. ..#..', '..#.. #.#.# .###. #.#.# ..#..', '##..# ##.#. ..#.. .#.## #..##', '.#.#. ##### .#.#. ##### .#.#.', '.###. #.### #.#.# #.##. .###.']
    .map(function (g) { return g.replace(/ /g, '').split('').reduce(function (n, c) { return n * 2 + (c === '#' ? 1 : 0); }, 0); });

  var VERT = '#version 300 es\nin vec2 p; out vec2 v; void main(){ v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }';
  var FRAG = [
    '#version 300 es',
    'precision highp float; precision highp int; in vec2 v; out vec4 color; uniform sampler2D img; uniform float t, cover, flash, strength, cell, px;',
    'const vec2 BOX = vec2(' + W + '., ' + H + '.); const int SYM[10] = int[10](' + SYMBOLS.join(',') + ');',
    'float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }',
    'float field(vec2 p){ return .62 * noise(p * .0125 + vec2(-t * .30, t * .06)) + .38 * noise(p * .031 + vec2(-t * .42, -t * .11)); }',
    'float ink(int s, vec2 f){ ivec2 g = ivec2(floor(f * 7.)) - 1; if (g.x < 0 || g.y < 0 || g.x > 4 || g.y > 4) return 0.; return float((SYM[s] >> (24 - g.y * 5 - g.x)) & 1); }',
    'void main(){',
    '  vec2 q = v * (BOX + ' + (2 * PAD) + '.) - ' + PAD + '.;',                                          // position in Figma px
    '  vec2 uv = q / BOX; vec4 c = texture(img, vec2(max(uv.x, 0.), uv.y), -.6);',
    '  c *= step(0., uv.y) * step(uv.y, 1.) * step(uv.x, 1.); if (c.a < .004) { color = vec4(0.); return; }',

    /* light in this cell: two drifting layers, plus a personal step every 0.3 to 0.9 s, which is the blink */
    '  vec2 id = floor(q / cell), f = fract(q / cell), mid = (id + .5) * cell;',
    '  float beat = t / mix(.3, .9, hash(id + 1.7)) + hash(id + 7.7), turn = floor(beat), since = fract(beat);',
        '  float level = (field(mid) - (1. - cover)) * 3.1 + (hash(id + turn * 13.7) - .5) * .42;',
    '  vec4 under = textureLod(img, clamp(mid / BOX, 0., 1.), 3.); float inside = step(.8, under.a) * step(0., level);',
    '  int s = int(clamp(floor(level * 9.) + 1., 0., 9.));',

    /* a few cells flash with a small halo */
    '  float hit = step(1. - flash, hash(id * 1.3 + turn * 5.1)) * smoothstep(.1, .3, level) * smoothstep(0., .15, since) * (1. - smoothstep(.35, 1., since));',

    '  float a = 0.; for (int i = 0; i < 4; i++) a += .25 * ink(s, f + (vec2(i & 1, i >> 1) - .5) * .5 * px / cell);',
    '  float soft = clamp(level * 2.4 + .35, 0., 1.) * mix(.55, 1., smoothstep(0., .3, since));',
    '  float pale = step(.67, dot(under.rgb, vec3(.333)));',
    '  float tint = hash(id + 21.); vec3 lit = tint < .5 ? vec3(1.) : tint < .8 ? vec3(.62, .96, 1.) : vec3(.88, .80, 1.);',
    '  lit = mix(lit, vec3(.27, .41, .95), pale);',
    /* the halftone settles into a smooth tone where the hand is lit, so the symbols read */
    '  vec4 tone = textureLod(img, uv, 3.); tone.rgb /= max(tone.a, .01); float deep = 1. - smoothstep(.45, .75, dot(tone.rgb, vec3(.333)));',
    '  float plate = strength * .82 * smoothstep(-.05, .45, (field(q) - (1. - cover)) * 3.1);',
    '  c.rgb = mix(c.rgb, tone.rgb * mix(vec3(1.02), vec3(.66, .78, 1.06), deep) * c.a, plate);',
    '  c.rgb = mix(c.rgb, lit * c.a, clamp(a * soft + hit * a, 0., 1.) * inside * strength);',
    '  c.rgb = mix(c.rgb, vec3(1.) * c.a, hit * inside * strength * .75 * exp(-dot(f - .5, f - .5) * 11.) * smoothstep(.5, .3, max(abs(f.x - .5), abs(f.y - .5))));',
    '  color = vec4(min(c.rgb, c.a), c.a);',
    '}'].join('\n');

  Astra.createHandAscii = function (host) {
    var img = host.querySelector('img'), canvas = host.querySelector('canvas'), cfg = Astra.config.handAscii;
    var idle = { tick: function () {}, resize: function () {} };
    if (!cfg.strength) return idle;
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: false }), u = {}, time = 0, live = 0, wait = 0;
    if (!gl) return idle;

    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return idle;
      gl.useProgram(prog);
      ['t', 'cover', 'flash', 'strength', 'cell', 'px'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);          // throws when opened from file://
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } catch (e) { return idle; }

    function resize() {
      var k = Astra.L.s * Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((W + 2 * PAD) * k); canvas.height = Math.round((H + 2 * PAD) * k);
      gl.viewport(0, 0, canvas.width, canvas.height); draw();
    }
    function draw() {
      var e = live * live * (3 - 2 * live);                                 // eases in from the still picture
      gl.uniform1f(u.t, time); gl.uniform1f(u.cover, cfg.cover); gl.uniform1f(u.flash, cfg.flash); gl.uniform1f(u.strength, cfg.strength * e);
      gl.uniform1f(u.cell, Math.max(cfg.cell, 7.5 / Astra.L.s));             // never smaller than 7.5 screen px, so symbols stay readable
      gl.uniform1f(u.px, (W + 2 * PAD) / canvas.width);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    canvas.addEventListener('webglcontextlost', function () { host.classList.remove('has-ascii'); api.tick = api.resize = idle.tick; });

    var api = {
      resize: resize,
      tick: function (dt) { dt = Math.min(dt, 0.1); time += dt * cfg.speed; live = Math.min(1, live + dt / cfg.fadeIn); wait += dt; if (wait > 0.03) { wait = 0; draw(); } }   // about 30 redraws a second
    };
    resize(); host.classList.add('has-ascii');
    return api;
  };
})();
