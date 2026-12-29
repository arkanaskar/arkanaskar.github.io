/* Shared 3D kit: renderer, studio light, small helpers. */
import * as T from './three.module.min.js';
export { T };

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = Math.min(innerWidth, innerHeight) < 560;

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

export const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);

/* ---- textures drawn in code ---- */
export function drawTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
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
