/* Shared 3D kit: renderer, studio light, chess pieces, small helpers. */
import * as T from './three.module.min.js';
import * as C from './cannon-es.js';
export { T, C };

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = Math.min(innerWidth, innerHeight) < 560;
/* Santa hats, baubles and snow show from 1 December to 6 January, then pack themselves away. */
const now = new Date();
export const xmas = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
export const COL = { yellow: 0xf6c90e, ink: 0x15130f, red: 0xd62828, cream: 0xfff3d6, green: 0x2f9e44 };

export function makeRenderer(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = T.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.75 : 2));
  return r;
}

/* A photo studio made of glowing boxes. Glossy things reflect it. */
export function studio(renderer, wall = 0xb9ae98) {
  const env = new T.Scene();
  env.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: wall, side: T.BackSide })));
  const box = (w, h, x, y, z, v) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(7, 4, -8, 7, 8, 7); box(2, 12, 10, 2, 5, 4); box(14, 3, 0, 13, -3, 5); box(3, 9, -11, 1, -3, 2.5);
  const pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(env, .03).texture;
  pm.dispose();
  return tex;
}

export function sun(scene, { x = -5, y = 9, z = 7, power = 2.6, area = 7, size = phone ? 1024 : 2048 } = {}) {
  const l = new T.DirectionalLight(0xfff4e2, power);
  l.position.set(x, y, z); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.radius = 5; l.shadow.normalBias = .03; l.shadow.bias = -.0004;
  const c = l.shadow.camera; c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.near = 1; c.far = 32;
  scene.add(l, l.target);
  return l;
}

export const gloss = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, ...o });

/* Join several shapes into one so the graphics card draws them in one go. */
export function merge(list) {
  const g = new T.BufferGeometry(), parts = list.map(x => (x.index ? x.toNonIndexed() : x));
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const out = new Float32Array(parts.reduce((s, p) => s + p.attributes.position.count * n, 0));
    let at = 0;
    for (const p of parts) { if (p.attributes[k]) out.set(p.attributes[k].array, at); at += p.attributes.position.count * n; }
    g.setAttribute(k, new T.BufferAttribute(out, n));
  }
  return g;
}

/* ---- chess pieces ---- */
const BASE = [[0, 0], [1.32, 0], [1.36, .08], [1.36, .2], [1.28, .3], [1.12, .36], [1.08, .46], [1.14, .54], [1.1, .62], [.92, .7]];
const arc = (cy, R, a0) => {
  const o = [];
  for (let a = a0; a <= 90; a += 6) { const t = a * Math.PI / 180; o.push([Math.max(0, R * Math.cos(t)), cy + R * Math.sin(t)]); }
  o[o.length - 1][0] = 0; return o;
};
export const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);
const ball = (r, x, y, z) => new T.SphereGeometry(r, 20, 12).translate(x, y, z);

export function pieceGeo(kind, seg = 80) {
  if (kind === 'pawn') return merge([lathe(BASE.concat([[.7, .82], [.56, 1.1], [.47, 1.5], [.43, 1.85], [.72, 1.95], [.76, 2.03], [.7, 2.1], [.46, 2.16]], arc(2.68, .6, -50)), seg)]);
  if (kind === 'queen') {
    const l = [lathe(BASE.concat([[.75, .85], [.6, 1.3], [.48, 1.9], [.42, 2.4], [.74, 2.5], [.78, 2.6], [.7, 2.68], [.46, 2.74], [.5, 2.95], [.66, 3.25], [.7, 3.34], [.6, 3.37], [.3, 3.32], [0, 3.3]]), seg)];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; l.push(ball(.09, Math.cos(a) * .64, 3.43, Math.sin(a) * .64)); }
    l.push(lathe([[0, 3.3], [.1, 3.34], [.07, 3.42]].concat(arc(3.56, .17, -40)), 32));
    return merge(l);
  }
  if (kind === 'king') return merge([
    lathe(BASE.concat([[.78, .85], [.62, 1.35], [.5, 2], [.44, 2.6], [.78, 2.7], [.82, 2.8], [.74, 2.88], [.48, 2.94], [.56, 3.2], [.68, 3.42], [.62, 3.5], [.3, 3.55], [0, 3.56]]), seg),
    new T.BoxGeometry(.16, .7, .16).translate(0, 3.9, 0), new T.BoxGeometry(.5, .16, .16).translate(0, 3.98, 0)]);
  /* knight */
  const s = new T.Shape(), f = (x, y) => [(x - 20.5) / 12.2, (36 - y) / 12.2 + 1.2];
  const L = (x, y) => s.lineTo(...f(x, y)), Q = (a, b, c, d, x, y) => s.bezierCurveTo(...f(a, b), ...f(c, d), ...f(x, y));
  s.moveTo(...f(10, 36)); Q(10, 29, 13, 25.5, 17.5, 22.5); L(11, 23.7); Q(8, 24.2, 5.8, 21.7, 7.3, 19.1); L(16.5, 8.5);
  Q(18, 5.9, 19.7, 4.3, 21.8, 3.7); L(22.8, 6.8); Q(30, 8.4, 34.2, 16.1, 33.7, 25); Q(33.4, 30, 31.3, 33.5, 30.3, 36); L(10, 36);
  const fine = seg > 40;
  const head = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .34, bevelSize: .2, bevelSegments: fine ? 12 : 5, curveSegments: fine ? 40 : 14 }).translate(0, 0, -.25);
  const e = f(19.5, 13);
  return merge([lathe(BASE.concat([[.86, .82], [.9, .95], [.98, 1.08], [.98, 1.2], [0, 1.22]]), seg), head, ball(.09, e[0], e[1], .56), ball(.09, e[0], e[1], -.56)]);
}

let felt, fur;
export function hat(r, h) {
  felt ||= new T.MeshStandardMaterial({ color: COL.red, roughness: .8 });
  fur ||= new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const g = new T.Group(), add = (geo, m, to = g) => { const x = new T.Mesh(geo, m); x.castShadow = true; to.add(x); return x; };
  add(new T.TorusGeometry(r, r * .24, 16, 40), fur).rotation.x = Math.PI / 2;
  add(lathe([[0, 0], [r * .98, 0], [r * .8, h * .35], [r * .45, h * .7], [r * .12, h], [0, h]], 40), felt);
  const tip = new T.Group(); tip.position.y = h * .95; tip.rotation.z = -1.1; g.add(tip);
  add(new T.ConeGeometry(r * .14, h * .45, 20), felt, tip).position.y = h * .2;
  add(new T.SphereGeometry(r * .3, 20, 14), fur, tip).position.y = h * .45;
  g.userData.tip = tip;
  return g;
}

/* ---- textures drawn in code ---- */
export function drawTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function rounded(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/* a flat rounded face whose picture fills it edge to edge */
export function faceGeo(w, h, r) {
  const g = new T.ShapeGeometry(rounded(w, h, r), 8), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}

/* ---- run a scene only while it is on screen, and lower the resolution on slow devices ---- */
export function play(canvas, renderer, tick) {
  let raf = 0, last = 0, seen = false, slow = 0, n = 0;
  const go = () => { if (!raf && seen && !document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function frame(t) {
    raf = 0;
    const real = t - last; last = t;
    if (real < 200) { slow += real; if (++n === 50) { if (slow / n > 27 && renderer.getPixelRatio() > .8) { renderer.setPixelRatio(renderer.getPixelRatio() * .75); } slow = n = 0; } }
    tick(Math.min(.04, real / 1000));
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '80px' }).observe(canvas);
  document.addEventListener('visibilitychange', go);
}

export function near(el, start) {
  const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '700px' });
  o.observe(el);
}
