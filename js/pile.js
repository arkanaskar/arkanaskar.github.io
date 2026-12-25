/* The skills, as chunky 3D badges you can grab and throw. */
import { T, C, reduce, phone, COL, makeRenderer, studio, sun, gloss, drawTex, play } from './kit.js';

const LABELS = [['Cold calling', 'y'], ['Walking in uninvited', 'k', 1], ['PR', 'c'], ['Events', 'y'], ['Claude', 'w'], ['Prompt engineering', 'c', 1], ['Advertising', 'y', 1], ['AI search', 'k'],
  ['Storytelling', 'w', 1], ['Chinese (learning)', 'c', 1], ['Fried rice', 'g'], ['Negotiation', 'y', 1], ['Building agents', 'w'], ['Persuasion', 'c'], ['Hustle', 'k'], ['Listening first', 'w', 1]];
const PAINT = { y: [COL.yellow, '#15130f'], k: [0x1b1814, '#f6c90e'], c: [COL.cream, '#15130f'], w: [0xffffff, '#d62828'], g: [COL.green, '#ffffff'] };
const box = document.getElementById('pile'), canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true'); box.append(canvas);

const renderer = makeRenderer(canvas), scene = new T.Scene(), FOV = 22, cam = new T.PerspectiveCamera(FOV, 1, 1, 60);
scene.environment = studio(renderer, 0xa89a94); scene.environmentIntensity = .75;
sun(scene, { x: -4, y: 9, z: 9, power: 2.6, area: 8 }); scene.add(new T.HemisphereLight(0xffffff, 0xc06050, .7));
const back = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ color: 0x3a0000, opacity: .42 })); back.position.z = -.62; back.receiveShadow = true; scene.add(back);

/* everything lives on one flat sheet, so the words always face you */
const world = new C.World({ gravity: new C.Vec3(0, -22, 0) }); world.allowSleep = true; world.solver.iterations = 14;
world.defaultContactMaterial.friction = .3; world.defaultContactMaterial.restitution = .28;
const side = ang => { const b = new C.Body({ mass: 0, shape: new C.Plane() }); b.quaternion.setFromEuler(...ang); world.addBody(b); return b; };
const floor = side([-Math.PI / 2, 0, 0]), left = side([0, Math.PI / 2, 0]), right = side([0, -Math.PI / 2, 0]);

let X = 5, Y = 3; const HT = 6; /* the pit is always 6 units tall */
const S = () => (box.clientWidth < 620 ? .84 : 1);
const lines = t => { const w = t.split(' '); if (w.length < 2) return [t]; if (w.length === 2) return w; return w[0].length + w[1].length < 9 ? [w.slice(0, 2).join(' '), w[2]] : [w[0], w.slice(1).join(' ')]; };
const badges = [];
function lozenge(e, r) { const s = new T.Shape(); if (e < .02) { s.absarc(0, 0, r, 0, Math.PI * 2); return s; } s.absarc(e, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-e, 0, r, Math.PI / 2, Math.PI * 1.5); s.closePath(); return s; }
function build() {
  const k = S();
  LABELS.forEach(([text, c, pill], i) => {
    const ls = lines(text), long = Math.max(...ls.map(l => l.length)); let w, h;
    if (pill) { h = (ls.length > 1 ? 1.18 : .92) * k; w = Math.max(h * 1.35, (long * .195 + .62) * k); } else w = h = Math.max(1.12, long * .178 + .52) * k;
    const r = h / 2, bev = .09, g = new T.Group();
    const geo = new T.ExtrudeGeometry(lozenge(w / 2 - r, r - bev), { depth: .3, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 6, curveSegments: 72 }).translate(0, 0, -.15);
    const m = new T.Mesh(geo, gloss(PAINT[c][0], { roughness: .35 })); m.castShadow = m.receiveShadow = true;
    const tw = Math.round(200 * w), th = Math.round(200 * h);
    const tex = drawTex(tw, th, q => { q.fillStyle = PAINT[c][1]; q.textAlign = 'center'; q.textBaseline = 'middle'; let f = 200 * .285 * k; do { q.font = `400 ${f}px "Archivo Black",sans-serif`; f *= .96; } while (Math.max(...ls.map(l => q.measureText(l).width)) > tw * .84); ls.forEach((l, j) => q.fillText(l, tw / 2, th / 2 + (j - (ls.length - 1) / 2) * f * 1.12)); });
    const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, envMapIntensity: .4 })); face.position.z = .15 + bev + .004;
    g.add(m, face); scene.add(g); m.userData.i = i;
    const b = new C.Body({ mass: w * h, linearDamping: .04, angularDamping: .3, linearFactor: new C.Vec3(1, 1, 0), angularFactor: new C.Vec3(0, 0, 1), sleepSpeedLimit: .15, sleepTimeLimit: .6 });
    if (w > h + .01) { const e = w / 2 - r; b.addShape(new C.Box(new C.Vec3(e, r, .4))); b.addShape(new C.Sphere(r), new C.Vec3(-e, 0, 0)); b.addShape(new C.Sphere(r), new C.Vec3(e, 0, 0)); } else b.addShape(new C.Sphere(r));
    b.position.set((Math.random() * 2 - 1) * (X - w / 2), HT + 1 + i * .75, 0); b.quaternion.setFromAxisAngle(new C.Vec3(0, 0, 1), Math.random() * .8 - .4); b.angularVelocity.z = Math.random() * 3 - 1.5;
    world.addBody(b); badges.push({ g, m, b, w, tx: 0, ty: 0 });
  });
}
function size() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, HT / 2, HT / 2 / Math.tan(FOV / 2 * Math.PI / 180)); cam.lookAt(0, HT / 2, 0); cam.updateProjectionMatrix();
  X = HT / 2 * cam.aspect; left.position.x = -X + .06; right.position.x = X - .06; floor.position.y = .06; badges.forEach(b => b.b.wakeUp());
}

/* grab and throw */
const ray = new T.Raycaster(), v2 = new T.Vector2(), flat = new T.Plane(new T.Vector3(0, 0, 1), 0); let grab = null, mx = 0, my = 0;
const at = e => { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, cam); return ray.ray.intersectPlane(flat, new T.Vector3()); };
const pick = e => { const p = at(e), h = ray.intersectObjects(badges.map(b => b.m))[0]; return h ? { b: badges[h.object.userData.i], p, o: p.clone().sub(badges[h.object.userData.i].b.position) } : null; };
box.addEventListener('pointerdown', e => { const h = pick(e); if (!h) return pop(at(e)); e.preventDefault(); grab = h; try { box.setPointerCapture(e.pointerId); } catch {} if (reduce) draw(); });
box.addEventListener('touchstart', e => { if (grab || pick(e.touches[0])) e.preventDefault(); }, { passive: false });
box.addEventListener('pointermove', e => { const p = at(e); mx = v2.x; my = v2.y; if (grab) grab.p = p; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; });
box.addEventListener('pointerleave', () => { mx = my = 0; });
function pop(p) { for (const { b } of badges) { const dx = b.position.x - p.x, dy = b.position.y - p.y, d = Math.hypot(dx, dy) + .4; if (d > 4) continue; b.wakeUp(); const f = 9 * (1 - d / 4); b.velocity.x += dx / d * f; b.velocity.y += Math.abs(dy) / d * f + f * .8; b.angularVelocity.z += (Math.random() - .5) * f; } }
let ly = scrollY; addEventListener('scroll', () => { const d = scrollY - ly; ly = scrollY; if (reduce || Math.abs(d) < 12) return; for (const { b } of badges) { b.wakeUp(); b.velocity.y += Math.min(2.2, Math.abs(d) * .025) * Math.random(); b.velocity.x += (Math.random() - .5) * .6; } }, { passive: true });

let acc = 0;
function step() {
  if (grab) { const b = grab.b.b; b.wakeUp(); b.velocity.set((grab.p.x - grab.o.x - b.position.x) * 16, (grab.p.y - grab.o.y - b.position.y) * 16, 0); const l = b.velocity.length(); if (l > 26) b.velocity.scale(26 / l, b.velocity); }
  for (const { b } of badges) { const a = 2 * Math.atan2(b.quaternion.z, b.quaternion.w), w = Math.atan2(Math.sin(a), Math.cos(a)); if (b.sleepState !== 2) b.angularVelocity.z -= w * .2; } /* a gentle pull back towards readable */
  world.step(1 / 60);
}
function draw() {
  for (const o of badges) {
    const { g, b } = o; if (b.position.y < -2 || Math.abs(b.position.x) > X + 3) { b.position.set(0, HT + 1, 0); b.velocity.setZero(); }
    o.tx += (Math.max(-.5, Math.min(.5, -b.velocity.y * .035)) - o.tx) * .12; o.ty += (Math.max(-.6, Math.min(.6, b.velocity.x * .06)) - o.ty) * .12;
    g.position.set(b.position.x, b.position.y, grab?.b === o ? .5 : 0); g.rotation.set(o.tx - my * .1, o.ty + mx * .16, 2 * Math.atan2(b.quaternion.z, b.quaternion.w), 'YXZ');
  }
  renderer.render(scene, cam);
}
function tick(dt) { acc = Math.min(acc + dt, .06); while (acc >= 1 / 60) { step(); acc -= 1 / 60; } draw(); }
await document.fonts.load('400 40px "Archivo Black"', 'A');
size(); build(); new ResizeObserver(() => { size(); if (reduce) { for (let i = 0; i < 300; i++) step(); draw(); } }).observe(box);
if (reduce) for (let i = 0; i < 700; i++) step();
draw(); play(canvas, renderer, tick);
window.pile3d = { step, draw };
