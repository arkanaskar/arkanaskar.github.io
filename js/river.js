/* One river behind the whole page. The pictures are modelled and rendered in Blender (dawn.jpg, tiger.jpg, and a tall one of each).
   This file makes them live: the sunrise when you arrive, moving water, rings where you touch it, mist, leaves on the wind,
   and the light of the day changing as you scroll. In the -map files red is water and green is how near things are. */
import { reduce, phone, play } from './run.js';

/* horizon: where the sky meets the water, from the top. lens and eye: the Blender camera, so rings lie flat on the water. fit: which part stays in view. */
const VIEWS = {
  dawn: { wide: { horizon: .3955, lens: .536, eye: 1.18, fit: .7, sun: [.635, .16], life: [.77, .665, .085, .05] }, tall: { horizon: .455, lens: .954, eye: 1.18, fit: .5, sun: [.79, .26], life: [.56, .615, .2, .035] } },
  tiger: { wide: { horizon: .481, lens: .425, eye: 1.7, fit: .66, sun: [.06, .17], life: [0, 9, 1, 1] }, tall: { horizon: .4725, lens: .728, eye: 1.7, fit: .5, sun: [0, .2], life: [0, 9, 1, 1] } },
};
const RINGS = 10, LEAVES = reduce ? 0 : phone ? 9 : 16, SOFT = 40;

const QUAD = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const PICTURE = `precision highp float; varying vec2 v; uniform sampler2D pic, map, soft, soft2; uniform vec4 crop, crop2, life; uniform vec3 cam, mist, tint; uniform vec2 lean, sun; uniform float t, shape, frost, turn, rise, push; uniform vec4 ring[${RINGS}];
float h(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*1.7+p.y*31.3); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float f(vec2 p){ return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15; }
vec3 glass(sampler2D s, vec2 u){ vec2 z=vec2(${SOFT}.), p=u*z-.5, i=floor(p), q=p-i; vec2 a=(1.-q)*(1.-q)*(1.-q)/6., b=(4.-6.*q*q+3.*q*q*q)/6., d=q*q*q/6., c=1.-a-b-d; vec2 g=a+b, k=c+d, x=(i-.5+b/g)/z, y=(i+1.5+d/k)/z; return g.y*(g.x*texture2D(s,x).rgb+k.x*texture2D(s,vec2(y.x,x.y)).rgb)+k.y*(g.x*texture2D(s,vec2(x.x,y.y)).rgb+k.x*texture2D(s,y).rgb); }
void main(){
  vec2 u = crop.xy + v*crop.zw;
  vec3 c = vec3(0.);
  if (frost < .995) {
    float near = texture2D(map, u).g;
    near = max(near, texture2D(map, u - lean*near).g*.999);
    vec2 mid = vec2(.6, cam.x);
    u -= lean*near + (u-mid)*near*push*.13;
    vec2 e = (u-life.xy)/life.zw; u.y += exp(-dot(e,e)*1.6)*sin(t*1.7)*.00085*step(.45, near);
    float down = max(u.y-cam.x, .004), far = cam.z/(down*cam.y);
    vec2 g = vec2((u.x-.5)*shape*cam.y*far, far);
    vec2 s = vec2(0.);
    float calm = exp(-far*.045);
    s.y += (n(vec2(g.x*.8+t*.22, g.y*2.1-t*.62))-.5)*.55 + (n(vec2(g.x*2.1-t*.3, g.y*5.2-t*.9))-.5)*.3;
    s.x += (n(vec2(g.x*1.3-t*.34, g.y*1.9+t*.2)+9.)-.5)*.5;
    float light = 0.;
    for (int i=0;i<${RINGS};i++){ vec4 r=ring[i]; float a=t-r.z; if(a<0.||a>7.) continue; vec2 d=g-r.xy; float l=length(d)+.0001, q=l-a*.85; float w=sin(q*15.)*exp(-q*q*7.)*r.w*exp(-a*.55)/(1.+l*.5); s += d/l*w*1.5; light += w; }
    float wet = texture2D(map, u).r;
    vec2 o = vec2(s.x*.0075, s.y*.017)*calm*wet;
    o *= texture2D(map, u+o).r;
    c = texture2D(pic, u+o).rgb;
    c += mist*light*wet*calm*.24;
    float band = exp(-pow((u.y-cam.x-.012)*8.5, 2.));
    float m = f(vec2(u.x*2.6-t*.016, u.y*9.+t*.007)) * f(vec2(u.x*4.3+t*.011, u.y*13.)+4.);
    c = mix(c, mist, clamp(m*1.9-.16, 0., 1.)*band*.5);
    if (rise < 1.) { // before the sun is up: a violet hour, then light spreads out from the sun and along the water
      vec2 d = (u-sun)*vec2(shape, 1.); float w = smoothstep(-.35, .35, rise*2.6-.45-length(d)); float y = dot(c, vec3(.3,.5,.2));
      vec3 night = y*y*vec3(.42,.36,.72) + vec3(.035,.028,.07);
      c = mix(night, c, w); vec3 glow = vec3(1.,.74,.45)*exp(-dot(d,d)*30.)*sin(rise*3.1416)*.62; c += (1.-c)*glow;
    }
  }
  if (frost > .005) {
    vec2 w = vec2(sin(v.y*3.+t*.11), cos(v.x*2.6-t*.09))*.035;
    vec3 b = mix(glass(soft, crop.xy+(v+w)*crop.zw), glass(soft2, crop2.xy+(v+w)*crop2.zw), turn);
    c = mix(c, mix(b, tint, .8*smoothstep(.15, 1., frost)), smoothstep(0., .75, frost));
  }
  gl_FragColor = vec4(c + (h(gl_FragCoord.xy+fract(t))-.5)/150., 1.);
}`;
const LEAF = `attribute vec2 p; uniform vec4 at; uniform vec3 turn; uniform float ratio; varying vec2 v; varying float lit;
void main(){ v = p; float a=turn.x, b=turn.y; vec3 q = vec3(p.x, p.y*.42, .16*p.x*p.x); q = vec3(q.x*cos(a)-q.y*sin(a), q.x*sin(a)+q.y*cos(a), q.z); q = vec3(q.x, q.y*cos(b)-q.z*sin(b), q.y*sin(b)+q.z*cos(b)); lit = .62+.38*abs(cos(b+a*.3)); gl_Position = vec4(at.x*2.-1.+q.x*at.z/ratio*2., 1.-at.y*2.+q.y*at.z*2., 0., 1.); }`;
const LEAFC = `precision highp float; varying vec2 v; varying float lit; uniform vec4 col; uniform float soft;
void main(){ float w = 1.-v.x*v.x; float e = w*(.92-.2*v.x)-abs(v.y); float a = smoothstep(0., soft, e); float rib = smoothstep(.09, .0, abs(v.y))*.22; gl_FragColor = vec4(col.rgb*(lit+rib), a*col.a); }`;

export function river(canvas, hero, end) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl');
  const make = (a, b) => {
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const at = {}; return { p, u: k => at[k] ??= gl.getUniformLocation(p, k) };
  };
  const A = make(QUAD, PICTURE), B = make(LEAF, LEAFC);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const MIST = { dawn: [.93, .83, .72], tiger: [.88, .74, .75] };
  const DAY = [[.975, .945, .905], [.925, .945, .915], [.935, .92, .955], [.965, .92, .925]]; // morning cream, river green, violet haze, evening
  const cache = {}, two = {};
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.6), shown = null, name = 'dawn', V, crop = [0, 0, 1, 1], t = 0, px = 0, py = 0, mx = 0, my = 0, wind = 0, at = 0;
  let frost = 0, turn = 0, push = 0, tint = DAY[0], rise = reduce || scrollY > innerHeight * .3 ? 1 : 0, kind, odd = 0;
  const rings = Array.from({ length: RINGS }, () => [0, 0, -99, 0]);

  const texture = i => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const small = i => { let from = i; for (const n of [320, 160, 80, SOFT]) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, n, n); from = c; } return from; };
  function load(scene, k) {
    return cache[scene + k] ??= Promise.all(['', '-map'].map(s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(`../${scene}${k === 'tall' ? '-tall' : ''}${s}.jpg?v=3`, import.meta.url).href; }))).then(im => ({ shape: im[0].width / im[0].height, tex: im.map(texture), soft: texture(small(im[0])) }));
  }
  const ring = (x, y, a) => { // screen position, 0 to 1
    if (!shown) return;
    const u = crop[0] + x * crop[2], v = crop[1] + y * crop[3], down = v - V.horizon;
    if (frost > .6 || down < .02) return;
    const far = V.eye / (down * V.lens);
    rings[at++ % RINGS] = [(u - .5) * shown.shape * V.lens * far, far, t, a];
  };
  /* leaves: they drift, and a touch sends them flying */
  const R = (a, b) => a + Math.random() * (b - a);
  const COL = [[.80, .57, .22], [.67, .60, .25], [.43, .50, .24], [.86, .66, .36]];
  const fresh = (l, first) => Object.assign(l, { x: first ? R(-.1, 1.1) : R(-.35, 1), y: first ? R(-.2, .8) : R(-.3, -.04), z: Math.random() ** 1.7, vx: 0, vy: 0, a: R(0, 6), b: R(0, 6), s: R(.6, 1.5) * (Math.random() < .5 ? -1 : 1), k: R(0, 9), c: COL[Math.random() * 4 | 0], end: R(.72, 1.05) });
  const leaves = Array.from({ length: LEAVES }, () => fresh({}, true)).sort((a, b) => a.z - b.z);
  function blow(dt) {
    wind *= Math.exp(-dt * 1.1);
    for (const l of leaves) {
      const near = .35 + l.z * .9;
      l.vx += ((.024 + .016 * Math.sin(t * .35 + l.k) + wind) * near - l.vx) * dt * 1.6;
      l.vy += ((.03 + .014 * Math.sin(t * .9 + l.k * 2)) * near - l.vy) * dt * 1.4;
      l.x += l.vx * dt; l.y += l.vy * dt;
      const speed = 1 + Math.hypot(l.vx, l.vy) * 9; l.a += l.s * dt * .5 * speed; l.b += l.s * dt * .8 * speed;
      if (l.y > l.end) { if (l.z < .55) ring(l.x, l.y, .35); fresh(l); }
      if (l.x > 1.15 || l.x < -.5) fresh(l);
    }
  }
  function gust(x, y, power) {
    for (const l of leaves) { const dx = l.x - x, dy = l.y - y, d = Math.hypot(dx, dy) + .05, f = power * Math.exp(-d * 3.2) / d; l.vx += (dx - dy * .8) * f; l.vy += (dy + dx * .8) * f; }
  }
  function draw() {
    if (!shown) return;
    gl.disable(gl.BLEND); gl.useProgram(A.p);
    const S1 = two.dawn, S2 = two.tiger || S1, W1 = VIEWS.dawn[kind], W2 = VIEWS.tiger[kind];
    [shown.tex[0], shown.tex[1], S1.soft, S2.soft].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(A.u(['pic', 'map', 'soft', 'soft2'][i]), i); });
    gl.uniform4fv(A.u('crop'), crop); gl.uniform4fv(A.u('crop2'), cover(S2, W2)); gl.uniform4fv(A.u('life'), V.life); gl.uniform3f(A.u('cam'), V.horizon, V.lens, V.eye); gl.uniform3fv(A.u('mist'), MIST[name]); gl.uniform3fv(A.u('tint'), tint);
    gl.uniform2f(A.u('lean'), px * .011, py * .006); gl.uniform2fv(A.u('sun'), V.sun);
    for (const [k, x] of [['t', t], ['shape', shown.shape], ['frost', frost], ['turn', turn], ['rise', rise], ['push', push]]) gl.uniform1f(A.u(k), x);
    gl.uniform4fv(A.u('ring'), rings.flat());
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!leaves.length) return;
    gl.enable(gl.BLEND); gl.useProgram(B.p); gl.uniform1f(B.u('ratio'), canvas.width / canvas.height);
    for (const l of leaves) { gl.uniform4f(B.u('at'), l.x - px * l.z * .03, l.y - py * l.z * .02, .0045 + l.z * l.z * .0125, 0); gl.uniform3f(B.u('turn'), l.a, l.b, 0); gl.uniform4f(B.u('col'), ...l.c, .55 + l.z * .4); gl.uniform1f(B.u('soft'), .1 + Math.abs(l.z - .45) * .5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  function cover(s, view) { // the same crop as background-size: cover, pushed in a touch so it can lean with the pointer
    const box = canvas.width / canvas.height, k = reduce ? 1 : .975; let w = 1, h = 1;
    if (box > s.shape) h = s.shape / box; else w = box / s.shape;
    return [(1 - w) * view.fit + w * (1 - k) * .5, (1 - h) * .6 + h * (1 - k) * .5, w * k, h * k];
  }
  const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function scroll() { // where the page is decides what the river does
    const H = innerHeight, top = hero.getBoundingClientRect(), foot = end.getBoundingClientRect(), out = -top.top / top.height, into = 1 - foot.top / H;
    const path = foot.top - top.bottom, page = Math.min(1, Math.max(0, (H * .5 - top.bottom) / Math.max(1, path)));
    turn = two.tiger ? ease(.55, .85, page) : 0;
    const last = two.tiger && turn > .5; name = last ? 'tiger' : 'dawn'; shown = two[name]; if (!shown) return; V = VIEWS[name][kind];
    frost = last ? 1 - ease(-.12, .42, into) : ease(.1, .62, out);
    push = last ? 1 - ease(.1, 1.05, into) : ease(0, 1, out);
    const q = page * (DAY.length - 1), i = Math.min(DAY.length - 2, q | 0); tint = DAY[i].map((x, j) => x + (DAY[i + 1][j] - x) * (q - i));
    crop = cover(shown, V);
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); gl.viewport(0, 0, canvas.width, canvas.height);
    const k = w / h < .8 ? 'tall' : 'wide';
    if (k === kind && two.dawn) { scroll(); draw(); return; }
    kind = k;
    const use = scene => load(scene, k).then(s => { if (kind !== k) return; two[scene] = s; scroll(); draw(); if (scene === 'dawn') { document.documentElement.classList.add('river'); document.documentElement.classList.remove('early'); return use('tiger'); } });
    use('dawn').catch(e => { console.error(e); if (!two.dawn) document.documentElement.classList.remove('river'); });
  }
  const where = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  let lx = 0, ly = 0;
  if (!reduce) {
    addEventListener('pointermove', e => { const [x, y] = where(e); mx = x * 2 - 1; my = y * 2 - 1; const d = Math.hypot(x - lx, y - ly); if (d > .06) { ring(x, y, .45); gust(x, y, Math.min(.05, d * .22)); lx = x; ly = y; } });
    addEventListener('pointerdown', e => { const [x, y] = where(e); ring(x, y, 1.15); gust(x, y, .16); wind = .16; });
  }
  canvas.addEventListener('webglcontextlost', () => { document.documentElement.classList.remove('river'); shown = null; });
  size();
  new ResizeObserver(size).observe(canvas);
  if (reduce) addEventListener('scroll', () => { scroll(); draw(); }, { passive: true });
  play(canvas, { getPixelRatio: () => ratio, setPixelRatio: r => { ratio = r; size(); } }, dt => {
    if (!shown) return;
    t += dt; if (rise < 1) rise = Math.min(1, Math.max(rise, frost) + dt / 3.6);
    px += (mx - px) * dt * 1.8; py += (my - py) * dt * 1.8; blow(dt); scroll();
    if (frost > .99 && (odd ^= 1)) return; // behind the glass, half the frames are plenty
    draw();
  });
  return { ring, gust };
}
