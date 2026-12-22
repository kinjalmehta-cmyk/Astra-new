/* Slow wave through the AI hand. One WebGL quad draws the same picture with a travelling displacement.
   The five fingertips are held still, so the lines between the hands never come loose.
   Without WebGL, or with reduced motion, the plain <img> underneath stays visible. Settings: Astra.config.handWave */
(function () {
  'use strict';
  var W = 873, H = 411, PAD = 24;                                          // hand size in Figma px, spare room around it
  var TIPS = [[849, 200.6], [806, 263.6], [767, 267.6], [707, 253.6], [662, 267.6]];

  var VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }';
  var FRAG = [
    'precision highp float; varying vec2 v; uniform sampler2D img; uniform float t, amp, ripple, sheen; uniform vec2 tips[5];',
    'void main(){',
    '  vec2 q = v * vec2(' + (W + 2 * PAD) + '., ' + (H + 2 * PAD) + '.) - ' + PAD + '.;',      // position in Figma px
    '  float d = 1e4; for (int i = 0; i < 5; i++) d = min(d, distance(q, tips[i]));',
    '  float hold = smoothstep(14., 230., d);',                                                 // 0 at the fingertips, 1 on the arm
    '  float a = (q.x + q.y * .35) * .0146 - t * .52;',                                         // long swell, shoulder to fingers
    '  float b = (q.x * .8 - q.y * .6) * .0370 - t * .83;',                                     // finer ripple across it
    '  vec2 o = amp * vec2(.35 * cos(a), sin(a)) + ripple * vec2(.7 * sin(b + 1.3), cos(b));',
    '  vec2 s = (q - o * hold) / vec2(' + W + '., ' + H + '.);',
    '  vec4 c = texture2D(img, vec2(max(s.x, 0.), s.y), -.6);',
    '  c *= step(0., s.y) * step(s.y, 1.) * step(s.x, 1.);',
    '  c.rgb *= 1. + sheen * hold * sin(a + .9);',
    '  gl_FragColor = vec4(min(c.rgb, c.a), c.a);',
    '}'].join('\n');

  Astra.createHandWave = function (host) {
    var img = host.querySelector('img'), canvas = host.querySelector('canvas'), cfg = Astra.config.handWave;
    var idle = { tick: function () {}, resize: function () {} };
    if (!cfg.amplitude && !cfg.ripple) return idle;
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: false }), u = {}, time = 0, live = 0;
    if (!gl) return idle;

    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return idle;
      gl.useProgram(prog);
      ['t', 'amp', 'ripple', 'sheen', 'tips'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);          // throws when opened from file://
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform2fv(u.tips, [].concat.apply([], TIPS));
    } catch (e) { return idle; }

    function resize() {
      var k = Astra.L.s * Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((W + 2 * PAD) * k); canvas.height = Math.round((H + 2 * PAD) * k);
      gl.viewport(0, 0, canvas.width, canvas.height); draw();
    }
    function draw() {
      var e = live * live * (3 - 2 * live);                                 // eases in from the still picture
      gl.uniform1f(u.t, time); gl.uniform1f(u.amp, cfg.amplitude * e); gl.uniform1f(u.ripple, cfg.ripple * e); gl.uniform1f(u.sheen, cfg.sheen * e);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    canvas.addEventListener('webglcontextlost', function () { host.classList.remove('has-wave'); api.tick = api.resize = idle.tick; });

    var api = {
      resize: resize,
      tick: function (dt) { dt = Math.min(dt, 0.1); time += dt * cfg.speed; live = Math.min(1, live + dt / cfg.fadeIn); draw(); }
    };
    resize(); host.classList.add('has-wave');
    return api;
  };
})();
