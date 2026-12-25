/* Will work for fried rice. Every grain is a physics object. */
import { T, C, reduce, phone, COL, makeRenderer, studio, sun, gloss, lathe, merge, play } from './kit.js';

const canvas = document.getElementById('bowl'), btn = document.getElementById('wok');
const renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 60);
scene.environment = studio(renderer, 0xb5a78e); scene.environmentIntensity = .8;
sun(scene, { x: -4, y: 10, z: 6, power: 3, area: 5 }); scene.add(new T.HemisphereLight(0xffffff, 0xf6a90e, .7));
const table = new T.Mesh(new T.CylinderGeometry(3.3, 3.3, .3, 96), gloss(COL.yellow, { roughness: .4 })); table.position.y = -.15; table.receiveShadow = true; scene.add(table);

/* bowl */
const bowl = new T.Group(), out = [[0, 0], [.85, 0], [.9, .05], [.86, .22], [1.2, .38], [1.75, .9], [2.02, 1.5], [2.08, 1.78], [2.04, 1.84], [1.97, 1.8], [1.88, 1.5], [1.62, .98], [1.1, .52], [.6, .36], [0, .32]];
const shell = new T.Mesh(lathe(out, 96), gloss(COL.red, { side: T.DoubleSide, roughness: .25 })), rim = new T.Mesh(new T.TorusGeometry(2.03, .06, 14, 96), gloss(COL.cream)); rim.rotation.x = Math.PI / 2; rim.position.y = 1.81;
const dots = new T.Mesh(merge(Array.from({ length: 18 }, (_, i) => new T.SphereGeometry(.1, 14, 10).scale(1, 1, .4).translate(0, 0, 1.92).rotateX(.34).translate(0, 1.95, .02).rotateY(i / 18 * Math.PI * 2))), gloss(COL.cream));
shell.castShadow = shell.receiveShadow = rim.castShadow = true; bowl.add(shell, rim, dots); scene.add(bowl);
const stick = (x, a) => { const m = new T.Mesh(new T.CylinderGeometry(.075, .045, 5.4, 16), gloss(COL.ink)); m.position.set(x, 2.45, -.35); m.rotation.set(.32, 0, a); m.castShadow = true; bowl.add(m); }; stick(1.05, -.95); stick(1.3, -.86);

const world = new C.World({ gravity: new C.Vec3(0, -20, 0) }); world.broadphase = new C.SAPBroadphase(world); world.allowSleep = true; world.solver.iterations = 6;
world.defaultContactMaterial.friction = .5; world.defaultContactMaterial.restitution = .1;
const ground = new C.Body({ mass: 0, shape: new C.Cylinder(3.3, 3.3, 1, 28) }); ground.position.y = -.5; world.addBody(ground);
const dish = new C.Body({ mass: 0, type: C.Body.KINEMATIC }), N = 16;
for (const [r, y] of [[1.7, 1.2], [1.3, 1.42], [.75, 1.58]]) dish.addShape(new C.Cylinder(r, r, .4, 16), new C.Vec3(0, y - .2, 0));
for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; for (const [r, y, lean, hh] of [[1.52, .84, .82, .42], [2.03, 1.5, .28, .42]]) { const q = new C.Quaternion().setFromEuler(0, a, 0).mult(new C.Quaternion().setFromEuler(lean, 0, 0)); dish.addShape(new C.Box(new C.Vec3(r * .23, hh, .1)), new C.Vec3(Math.sin(a) * r, y, Math.cos(a) * r), q); } }
world.addBody(dish);

/* rice, egg, peas, carrot */
const n = phone ? 90 : 150, grainG = new T.CapsuleGeometry(.075, .17, 6, 12), KINDS = [['rice', .66], ['egg', .8], ['pea', .9], ['carrot', 1]];
const inst = { rice: [grainG, 0xffe9bd], egg: [new T.BoxGeometry(.3, .16, .26, 1, 1, 1), 0xffc414], pea: [new T.SphereGeometry(.13, 16, 12), 0x4fae2e], carrot: [new T.BoxGeometry(.2, .2, .2), 0xff6a13] }, items = [];
for (let i = 0; i < n; i++) {
  const u = Math.random(), kind = KINDS.find(k => u <= k[1])[0], r = kind === 'rice' ? .112 : .135, b = new C.Body({ mass: .2, shape: new C.Sphere(r), linearDamping: .05, angularDamping: .75, sleepSpeedLimit: .35, sleepTimeLimit: .4 });
  b.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6); fall(b, i * .035); world.addBody(b); items.push({ kind, b, out: 0 });
}
function fall(b, up = 0) { const a = Math.random() * 6.28, r = Math.random() * 1.1; b.position.set(Math.cos(a) * r, 2.4 + up + Math.random(), Math.sin(a) * r); b.velocity.set(0, -1, 0); b.angularVelocity.set(Math.random() * 8, Math.random() * 8, 0); b.wakeUp(); }
for (const k in inst) { const l = items.filter(i => i.kind === k), m = new T.InstancedMesh(inst[k][0], new T.MeshStandardMaterial({ color: inst[k][1], roughness: .5, envMapIntensity: .7 }), l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; l.forEach((it, i) => { it.m = m; it.i = i; }); scene.add(m); }

/* the heap underneath: packed grains that move with the bowl */
{
  const cnt = 900, heap = {}, d = new T.Object3D();
  for (const k in inst) { heap[k] = new T.InstancedMesh(inst[k][0], new T.MeshStandardMaterial({ color: inst[k][1], roughness: .55, envMapIntensity: .6 }), cnt); heap[k].count = 0; heap[k].castShadow = heap[k].receiveShadow = true; heap[k].frustumCulled = false; bowl.add(heap[k]); }
  for (let i = 0; i < cnt; i++) { const r = Math.sqrt(i / cnt) * 1.64, a = i * 2.39996, m = heap[KINDS.find(k => Math.random() <= k[1])[0]]; d.position.set(Math.cos(a) * r, 1.2 + .4 * (1 - (r / 1.64) ** 2) + Math.random() * .07, Math.sin(a) * r); d.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); d.scale.setScalar(1.1); d.updateMatrix(); m.setMatrixAt(m.count++, d.matrix); }
}
let toss = 0, t = 0, tilt = 0; const o = new T.Object3D(); o.scale.setScalar(1.12);
btn.addEventListener('click', () => { if (toss <= 0) toss = .5; if (reduce) return; });
let acc = 0;
function step() {
  const dt = 1 / 60; t += dt; let vy = 0;
  if (toss > 0) { toss -= dt; vy = toss > .38 ? -2.2 : toss > .2 ? 7 : -6; if (toss > .38 || toss > .2) for (const { b } of items) b.wakeUp(); }
  const free = dish.position.y + vy * dt; dish.velocity.y = toss > 0 ? vy : Math.max(-6, Math.min(6, -dish.position.y * 12)); if (free < -.02 && vy < 0) dish.velocity.y = -dish.position.y * 12;
  if (toss > 0 && toss <= .2 && toss + dt > .2) for (const { b } of items) if (Math.hypot(b.position.x, b.position.z) < 2) { b.velocity.y += 2.6 + Math.random() * 3; b.velocity.x += (Math.random() - .5) * .9 - b.position.x * .4; b.velocity.z += (Math.random() - .5) * .9 - b.position.z * .4; }
  world.step(dt);
  for (const it of items) { const b = it.b, far = Math.hypot(b.position.x, b.position.z) > 2.15 || b.position.y < -.2; it.out = far ? it.out + dt : 0; if (b.position.y < -7 || (it.out > 5 && Math.random() < .02)) { fall(b, 2.5); it.out = 0; } }
}
function draw() {
  bowl.position.y = dish.position.y; for (const it of items) { o.position.copy(it.b.position); o.quaternion.copy(it.b.quaternion); o.updateMatrix(); it.m.setMatrixAt(it.i, o.matrix); } for (const k of scene.children) if (k.isInstancedMesh) k.instanceMatrix.needsUpdate = true;
  tilt += ((ptr - tilt) * .06); cam.position.set(Math.sin(tilt) * D, HGT, Math.cos(tilt) * D); cam.lookAt(.12, 1.25, 0); renderer.render(scene, cam);
}
let ptr = 0, D = 15, HGT = 7; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ptr = (e.clientX / innerWidth - .5) * .5; }, { passive: true });
function size() { const w = btn.clientWidth, h = btn.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; D = 15.2 / Math.min(1, cam.aspect * 1.02); HGT = D * .5; cam.updateProjectionMatrix(); }
size(); new ResizeObserver(() => { size(); draw(); }).observe(btn);
if (reduce) { for (let i = 0; i < 420; i++) step(); } draw();
play(canvas, renderer, dt => { acc = Math.min(acc + dt, .05); while (acc >= 1 / 60) { step(); acc -= 1 / 60; } draw(); });
if (reduce) btn.addEventListener('click', () => { for (let i = 0; i < 200; i++) step(); draw(); });
window.bowl3d = { step, draw, toss: () => (toss = .5) };
