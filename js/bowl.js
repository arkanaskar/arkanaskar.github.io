/* Will work for fried rice. Every grain is a physics object. */
import { T, C, reduce, phone, COL, makeRenderer, studio, sun, gloss, lathe, merge, drawTex, play } from './kit.js';

const canvas = document.getElementById('bowl'), btn = document.getElementById('wok');
const renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 60);
scene.environment = studio(renderer, 0xb5a78e); scene.environmentIntensity = .8;
sun(scene, { x: -4, y: 10, z: 6, power: 3, area: 5 }); scene.add(new T.HemisphereLight(0xffffff, 0xf6a90e, .7));
const table = new T.Mesh(new T.CylinderGeometry(2.75, 2.75, .3, 96), gloss(COL.yellow, { roughness: .4 })); table.position.y = -.15; table.receiveShadow = true; scene.add(table);

/* bowl */
const bowl = new T.Group(), out = [[0, 0], [.85, 0], [.9, .05], [.86, .22], [1.2, .38], [1.75, .9], [2.02, 1.5], [2.08, 1.78], [2.04, 1.84], [1.97, 1.8], [1.88, 1.5], [1.62, .98], [1.1, .52], [.6, .36], [0, .32]];
const shell = new T.Mesh(lathe(out, 96), gloss(COL.red, { side: T.DoubleSide, roughness: .25 })), rim = new T.Mesh(new T.TorusGeometry(2.03, .06, 14, 96), gloss(COL.cream)); rim.rotation.x = Math.PI / 2; rim.position.y = 1.81;
const dots = new T.Mesh(merge(Array.from({ length: 18 }, (_, i) => new T.SphereGeometry(.1, 14, 10).scale(1, 1, .4).translate(0, 0, 1.92).rotateX(.34).translate(0, 1.95, .02).rotateY(i / 18 * Math.PI * 2))), gloss(COL.cream));
shell.castShadow = shell.receiveShadow = rim.castShadow = true; bowl.add(shell, rim, dots); scene.add(bowl);
const stick = (x, a) => { const m = new T.Mesh(new T.CylinderGeometry(.075, .045, 5.4, 16), gloss(COL.ink)); m.position.set(x, 2.45, -.35); m.rotation.set(.32, 0, a); m.castShadow = true; bowl.add(m); }; stick(1.05, -.95); stick(1.3, -.86);

const world = new C.World({ gravity: new C.Vec3(0, -20, 0) }); world.broadphase = new C.SAPBroadphase(world); world.allowSleep = true; world.solver.iterations = 6;
world.defaultContactMaterial.friction = .5; world.defaultContactMaterial.restitution = .1;
const ground = new C.Body({ mass: 0, shape: new C.Cylinder(2.75, 2.75, 1, 28) }); ground.position.y = -.5; world.addBody(ground);
const dish = new C.Body({ mass: 0, type: C.Body.KINEMATIC }), N = 16;
for (const [r, y] of [[1.72, 1.47], [1.5, 1.62], [1.25, 1.76], [.95, 1.88], [.6, 1.98], [.25, 2.04]]) dish.addShape(new C.Cylinder(r, r, .4, 16), new C.Vec3(0, y - .2, 0));
for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; for (const [r, y, lean, hh] of [[1.52, .84, .82, .42], [2.03, 1.5, .28, .42]]) { const q = new C.Quaternion().setFromEuler(0, a, 0).mult(new C.Quaternion().setFromEuler(lean, 0, 0)); dish.addShape(new C.Box(new C.Vec3(r * .23, hh, .1)), new C.Vec3(Math.sin(a) * r, y, Math.cos(a) * r), q); } }
world.addBody(dish);

/* the ingredients. Shapes are uneven on purpose: real grains taper and bend, real egg is torn. */
const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), dome = r => 1.44 + .62 * (1 - (r / 1.8) ** 2);
function shape(geo, fn) { const p = geo.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
const lump = (v, k) => 1 + k * (Math.sin(v.x * 5.1 + v.y * 3.3) + Math.sin(v.y * 6.7 - v.z * 4.1) + Math.sin(v.z * 5.9 + v.x * 2.7)) / 3;
const GEO = {
  rice: shape(new T.SphereGeometry(1, 7, 7), v => { const y = v.y, w = Math.pow(Math.max(0, 1 - y * y), .12); v.set(v.x * .036 * w + y * y * .022, y * .125, v.z * .031 * w); }),
  egg: shape(new T.SphereGeometry(1, 14, 10), v => { const k = lump(v, .55); v.set(v.x * .2 * k, v.y * .075 * k + v.x * v.z * .07, v.z * .15 * k); }),
  pea: shape(new T.SphereGeometry(1, 14, 10), v => v.multiplyScalar(.094 * lump(v, .07))),
  carrot: shape(new T.SphereGeometry(1, 14, 10), v => { const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); v.multiplyScalar(.075 * Math.pow(1 / m, .8) * lump(v, .06)); }),
  onion: lathe([[.05, -.045], [.085, -.045], [.09, 0], [.085, .045], [.05, .045], [.046, 0], [.05, -.045]], 14)
};
const TINT = { rice: [0xf3cf86, 0xefc272, 0xf7dda2, 0xe6ae58, 0xd99845, 0xf5d592], egg: [0xffc21c, 0xffcf45, 0xf7b00f, 0xffe28a], pea: [0x4c9f24, 0x3f8d1f, 0x61b233], carrot: [0xf4610c, 0xff7a1f, 0xe2540a], onion: [0x7cc142, 0x4f9e2c, 0xb9dd7c] };
const lists = { rice: [], egg: [], pea: [], carrot: [], onion: [] }, d = new T.Object3D(), up = new T.Vector3(0, 1, 0), nv = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
/* lay a grain along the surface, the way it settles */
function lay(kind, x, z, y, wob = .35) { nv.set(x * .38, 1, z * .38).normalize(); q1.setFromUnitVectors(up, nv); q2.setFromEuler(new T.Euler(rnd(-wob, wob), rnd(0, 6.28), kind === 'rice' ? Math.PI / 2 + rnd(-wob, wob) : rnd(-wob, wob))); return { pos: new T.Vector3(x, y, z), quat: q1.clone().multiply(q2), s: rnd(.88, 1.15) }; }

/* the heap: thousands of small grains over a solid core, moving with the bowl */
const core = new T.Mesh(lathe([[0, dome(0) - .06], [.5, dome(.5) - .06], [1, dome(1) - .06], [1.4, dome(1.4) - .06], [1.78, 1.36]], 48), new T.MeshStandardMaterial({ color: 0xb9782a, roughness: .9, side: T.DoubleSide })); core.receiveShadow = true; bowl.add(core);
const RICE = phone ? 2600 : 4600, BITS = { egg: 62, pea: 46, carrot: 54, onion: 40 };
for (let i = 0; i < RICE; i++) { const r = Math.sqrt((i + .5) / RICE) * 1.7, a = i * 2.39996 + rnd(-.1, .1), l = Math.random(); lists.rice.push({ ...lay('rice', Math.cos(a) * r, Math.sin(a) * r, dome(r) - .07 + l * .11, .28 + l * .3), dark: .62 + .38 * l }); }
for (const k in BITS) for (let i = 0; i < BITS[k]; i++) { const r = Math.sqrt(Math.random()) * 1.55, a = rnd(0, 6.28); lists[k].push({ ...lay(k, Math.cos(a) * r, Math.sin(a) * r, dome(r) + rnd(-.03, .05), .6), dark: 1 }); }

/* loose bits: each physics body is a small clump of rice or one ingredient */
const n = phone ? 60 : 95, items = [];
for (let i = 0; i < n; i++) {
  const u = Math.random(), kind = u < .68 ? 'rice' : u < .78 ? 'egg' : u < .86 ? 'pea' : u < .94 ? 'carrot' : 'onion', b = new C.Body({ mass: .2, shape: new C.Sphere(kind === 'rice' ? .1 : .085), linearDamping: .05, angularDamping: .8, sleepSpeedLimit: .35, sleepTimeLimit: .4 });
  b.quaternion.setFromEuler(rnd(0, 6), rnd(0, 6), rnd(0, 6)); fall(b, i * .04); world.addBody(b);
  for (let j = 0, m = kind === 'rice' ? 7 : 1; j < m; j++) lists[kind].push({ b, pos: m > 1 ? new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(.085) : new T.Vector3(), quat: new T.Quaternion().setFromEuler(new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), s: rnd(.9, 1.1), dark: 1 });
  items.push({ b, out: 0 });
}
function fall(b, high = 0) { const a = Math.random() * 6.28, r = Math.random() * 1.1; b.position.set(Math.cos(a) * r, 2.7 + high + Math.random(), Math.sin(a) * r); b.velocity.set(0, -1, 0); b.angularVelocity.set(Math.random() * 8, Math.random() * 8, 0); b.wakeUp(); }
const loose = [], col = new T.Color();
for (const k in lists) for (const moving of [false, true]) {
  const l = lists[k].filter(x => !!x.b === moving); if (!l.length) continue;
  const m = new T.InstancedMesh(GEO[k], new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: k === 'egg' ? .55 : .42, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: .55 }), l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  l.forEach((x, i) => { d.position.copy(x.pos); d.quaternion.copy(x.quat); d.scale.setScalar(x.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(pick(TINT[k])).multiplyScalar(x.dark)); if (moving) { x.m = m; x.i = i; x.local = d.matrix.clone(); loose.push(x); } });
  (moving ? scene : bowl).add(m);
}

/* steam */
const puff = drawTex(128, 128, (g, w) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, w, w); });
const steam = Array.from({ length: 9 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { p: i / 9, x: rnd(-.9, .9), z: rnd(-.7, .7) }; scene.add(s); return s; });
let toss = 0, t = 0, tilt = 0;
btn.addEventListener('click', () => { if (toss <= 0) toss = .5; if (reduce) return; });
let acc = 0;
function step() {
  const dt = 1 / 60; t += dt; let vy = 0;
  if (toss > 0) { toss -= dt; vy = toss > .38 ? -2.2 : toss > .2 ? 7 : -6; if (toss > .38 || toss > .2) for (const { b } of items) b.wakeUp(); }
  const free = dish.position.y + vy * dt; dish.velocity.y = toss > 0 ? vy : Math.max(-6, Math.min(6, -dish.position.y * 12)); if (free < -.02 && vy < 0) dish.velocity.y = -dish.position.y * 12;
  if (toss > 0 && toss <= .2 && toss + dt > .2) for (const { b } of items) if (Math.hypot(b.position.x, b.position.z) < 2) { b.velocity.y += 2.6 + Math.random() * 3; b.velocity.x += (Math.random() - .5) * .9 - b.position.x * .4; b.velocity.z += (Math.random() - .5) * .9 - b.position.z * .4; }
  world.step(dt);
  /* nothing sinks into the heap or pokes through the side of the bowl */
  for (const { b } of items) { const p = b.position, y = p.y - dish.position.y, r = Math.hypot(p.x, p.z); if (y < .4 || y > 1.62 || r > 1.16 + (y - .38) * .73) continue; const k = Math.min(1, 1.68 / (r || 1)); p.x *= k; p.z *= k; const low = dome(Math.min(r, 1.68)) + .03; if (y < low) { p.y = dish.position.y + low; if (b.velocity.y < 0) b.velocity.y = 0; } }
  for (const it of items) { const b = it.b, far = Math.hypot(b.position.x, b.position.z) > 2.15 || b.position.y < -.2; it.out = far ? it.out + dt : 0; if (b.position.y < -7 || (it.out > 5 && Math.random() < .02)) { fall(b, 2.5); it.out = 0; } }
}
function draw() {
  bowl.position.y = dish.position.y;
  for (const x of loose) { d.position.copy(x.b.position); d.quaternion.copy(x.b.quaternion); d.scale.setScalar(1); d.updateMatrix(); x.m.setMatrixAt(x.i, d.matrix.multiply(x.local)); x.m.instanceMatrix.needsUpdate = true; }
  for (const s of steam) { const u = s.userData, f = (u.p + t * .16) % 1; s.position.set(u.x + Math.sin(t * .8 + u.p * 9) * .18 * f, 2.2 + f * 2.1, u.z); s.scale.setScalar(.7 + f * 1.3); s.material.opacity = Math.sin(f * Math.PI) * .13; }
  tilt += ((ptr - tilt) * .06); cam.position.set(Math.sin(tilt) * D, HGT, Math.cos(tilt) * D); cam.lookAt(.1, 1.75, 0); renderer.render(scene, cam);
}
let ptr = 0, D = 15, HGT = 7; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ptr = (e.clientX / innerWidth - .5) * .5; }, { passive: true });
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; D = 15.6 / Math.min(1, cam.aspect * 1.02); HGT = D * .62; cam.updateProjectionMatrix(); }
size(); new ResizeObserver(() => { size(); draw(); }).observe(btn);
if (reduce) { for (let i = 0; i < 420; i++) step(); } draw();
play(canvas, renderer, dt => { acc = Math.min(acc + dt, .05); while (acc >= 1 / 60) { step(); acc -= 1 / 60; } draw(); });
if (reduce) btn.addEventListener('click', () => { for (let i = 0; i < 200; i++) step(); draw(); });
window.bowl3d = { step, draw, items, toss: () => (toss = .5) };
