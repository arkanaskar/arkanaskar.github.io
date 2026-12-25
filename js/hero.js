/* The hero: ARKA as solid letters on a chessboard, with real physics, a card trick and a pawn that gets promoted as you scroll. */
import { T, C, reduce, phone, xmas, COL, makeRenderer, studio, sun, gloss, merge, pieceGeo, hat, lathe, drawTex, rounded, faceGeo, play } from './kit.js';

const $ = id => document.getElementById(id);
const root = $('trick'), pin = $('pin'), nameBox = root.querySelector('.name'), table = $('table'), say = $('say'), go = $('go'), how = $('how'), why = $('why');
const canvas = $('piece'), ink = $('ink'), cx = ink.getContext('2d');

const renderer = makeRenderer(canvas);
renderer.localClippingEnabled = true;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .5, 90);
scene.environment = studio(renderer);
scene.environmentIntensity = .8;
sun(scene, { x: -5, y: 10, z: 8, power: 2.7, area: 8 });
scene.add(new T.HemisphereLight(0xffffff, 0xe0b060, .8));

/* ---- floor: a chessboard that melts into the page ---- */
const board = drawTex(1024, 1024, (g, w) => {
  const n = 16, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#f9d11c' : '#e9a800'; g.fillRect(i * s, j * s, s, s); }
  const f = g.createRadialGradient(w / 2, w / 2, w * .16, w / 2, w / 2, w * .5);
  f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, w, w);
});
const floor = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshStandardMaterial({ map: board, transparent: true, roughness: .38, envMapIntensity: .5 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const shade = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ color: 0x5a2c00, opacity: .3 }));
shade.rotation.x = -Math.PI / 2; shade.position.y = .004; shade.receiveShadow = true; scene.add(shade);

/* ---- physics world ---- */
const FLOOR = 1, PROP = 2, LET = 4, PUSH = 8;
const world = new C.World({ gravity: new C.Vec3(0, -20, 0) });
world.broadphase = new C.SAPBroadphase(world); world.allowSleep = true; world.solver.iterations = 8;
world.defaultContactMaterial.friction = .35; world.defaultContactMaterial.restitution = .32;
const wall = (x, y, z, ax, ang) => { const b = new C.Body({ mass: 0, shape: new C.Plane(), collisionFilterGroup: FLOOR, collisionFilterMask: PROP | LET }); b.position.set(x, y, z); if (ax) b.quaternion.setFromAxisAngle(new C.Vec3(...ax), ang); world.addBody(b); return b; };
wall(0, 0, 0, [1, 0, 0], -Math.PI / 2);
const wallL = wall(-6, 0, 0, [0, 1, 0], Math.PI / 2), wallR = wall(6, 0, 0, [0, 1, 0], -Math.PI / 2);
wall(0, 0, -5, null); wall(0, 0, 1.9, [0, 1, 0], Math.PI);

/* ---- the four letters, cut from the real Anton font ---- */
const LH = 2.4, U = LH / 1760;
const GLYPH = {
  A: [994, 'M30 0 L200 1760 L797 1760 L964 0 L631 0 L606 284 L394 284 L372 0 Z M419 565 L579 565 L502 1460 L486 1460 Z'],
  R: [976, 'M78 0 L78 1760 L618 1760 Q753 1760 822 1698.5 Q891 1637 914.5 1526.5 Q938 1416 938 1267 Q938 1123 901.5 1037 Q865 951 764 918 Q847 901 880.5 835.5 Q914 770 914 666 L914 0 L567 0 L567 689 Q567 766 535.5 784.5 Q504 803 434 803 L434 0 Z M436 1108 L521 1108 Q594 1108 594 1267 Q594 1370 578 1402 Q562 1434 518 1434 L436 1434 Z'],
  K: [967, 'M78 0 L78 1760 L426 1760 L426 1055 L590 1760 L944 1760 L747 954 L985 0 L620 0 L428 852 L428 0 Z']
};
function glyphGeo(ch) {
  const [adv, d] = GLYPH[ch]; let shape, cur;
  for (const m of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const v = m[2].trim().split(/\s+/).map((n, i) => (+n - (i % 2 ? 880 : adv / 2)) * U);
    if (m[1] === 'M') { if (!shape) cur = shape = new T.Shape(); else { cur = new T.Path(); shape.holes.push(cur); } cur.moveTo(v[0], v[1]); }
    if (m[1] === 'L') cur.lineTo(v[0], v[1]);
    if (m[1] === 'Q') cur.quadraticCurveTo(v[0], v[1], v[2], v[3]);
    if (m[1] === 'Z') cur.closePath();
  }
  return new T.ExtrudeGeometry(shape, { depth: .62, bevelEnabled: true, bevelThickness: .07, bevelSize: .035, bevelOffset: -.03, bevelSegments: 6, curveSegments: 16 }).translate(0, 0, -.31);
}
const geos = { A: glyphGeo('A'), R: glyphGeo('R'), K: glyphGeo('K') };
const letterMat = gloss(COL.red, { roughness: .26 });
const TILT = [.2, -.12, .1, -.2];
const letters = ['A', 'R', 'K', 'A'].map((ch, i) => {
  const w = GLYPH[ch][0] * U - .06, L = { i, w, geo: geos[ch], home: new T.Vector3(0, LH / 2, 0), hq: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), TILT[i]), cut: false };
  L.mesh = new T.Mesh(geos[ch], letterMat); L.mesh.castShadow = L.mesh.receiveShadow = true; scene.add(L.mesh);
  L.body = new C.Body({ mass: 3, shape: new C.Box(new C.Vec3(w / 2, LH / 2, .36)), collisionFilterGroup: LET, collisionFilterMask: PROP | PUSH, allowSleep: false, linearDamping: 0, angularDamping: 0 });
  L.hold = 1; L.body.owner = L; world.addBody(L.body);
  /* two half letters, hidden until the slash */
  L.half = [1, -1].map(sign => {
    const plane = new T.Plane(), local = new T.Plane();
    const m = letterMat.clone(); m.clippingPlanes = [plane]; m.clipShadows = true;
    const inner = new T.MeshBasicMaterial({ color: 0xffe9b0, side: T.BackSide, clippingPlanes: [plane] });
    const g = new T.Group(), a = new T.Mesh(geos[ch], m), b = new T.Mesh(geos[ch], inner);
    a.castShadow = true; g.add(a, b); g.visible = false; scene.add(g);
    const body = new C.Body({ mass: 1.6, collisionFilterGroup: LET, collisionFilterMask: sign > 0 ? PROP | PUSH | FLOOR : PROP | PUSH, allowSleep: false });
    return { sign, plane, local, g, body, hold: 1 };
  });
  return L;
});
const _q = new C.Quaternion(), _v = new C.Vec3();
/* a spring that pulls a body back to its place and stands it upright */
function pull(body, home, hq, hold, dt) {
  const k = 95 * hold, c = 9 * hold;
  body.force.y += body.mass * 20 * hold;
  body.velocity.x += ((home.x - body.position.x) * k - body.velocity.x * c) * dt;
  body.velocity.y += ((home.y - body.position.y) * k - body.velocity.y * c) * dt;
  body.velocity.z += ((home.z - body.position.z) * k - body.velocity.z * c) * dt;
  body.quaternion.conjugate(_q); const t = new C.Quaternion(hq.x, hq.y, hq.z, hq.w).mult(_q);
  const s = t.w < 0 ? -2 : 2, kk = 120 * hold, cc = 9 * hold;
  body.angularVelocity.x += (t.x * s * kk - body.angularVelocity.x * cc) * dt;
  body.angularVelocity.y += (t.y * s * kk - body.angularVelocity.y * cc) * dt;
  body.angularVelocity.z += (t.z * s * kk - body.angularVelocity.z * cc) * dt;
}

/* ---- things to throw ---- */
const props = [], pickable = letters.map(l => l.mesh);
const M = { ink: gloss(COL.ink), cream: gloss(COL.cream), red: gloss(COL.red), white: gloss(0xffffff, { roughness: .5 }), pip: new T.MeshStandardMaterial({ color: COL.ink, roughness: .5 }),
  gold: new T.MeshPhysicalMaterial({ color: 0xffc21a, metalness: 1, roughness: .16, envMapIntensity: 1.5 }), mirror: new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .05, envMapIntensity: 1.4 }) };
const PS = .3, pawnG = pieceGeo('pawn', 32).scale(PS, PS, PS).translate(0, -1.1 * PS, 0), knightG = pieceGeo('knight', 32).scale(PS, PS, PS).translate(0, -1.5 * PS, 0);
const D = .6, dieG = (() => { const b = .07, s = rounded(D - 2 * b, D - 2 * b, .05); return new T.ExtrudeGeometry(s, { depth: D - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4 }).translate(0, 0, -(D - 2 * b) / 2); })();
const pipG = (() => {
  const at = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]] };
  at[5] = [...at[4], [0, 0]]; at[6] = [...at[4], [-1, 0], [1, 0]];
  const rot = { 1: [0, 0], 6: [0, Math.PI], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0] }, out = [];
  for (const n in at) for (const [x, y] of at[n]) out.push(new T.CircleGeometry(.055, 14).translate(x * .15, y * .15, D / 2 + .003).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[n][0], rot[n][1], 0))));
  return merge(out);
})();
const ballG = new T.SphereGeometry(1, 40, 24), capG = new T.CylinderGeometry(.24, .24, .2, 20).translate(0, 1.04, 0), loopG = new T.TorusGeometry(.1, .03, 8, 20).translate(0, 1.2, 0);
const chipTex = drawTex(256, 256, (g, w) => {
  g.fillStyle = '#d62828'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2);
  g.fillStyle = '#fff3d6'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-14, -w / 2, 28, 34); g.restore(); }
  g.beginPath(); g.arc(0, 0, 74, 0, 7); g.fill(); g.fillStyle = '#d62828'; g.font = '400 84px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 0, 6);
});
const chipG = new T.CylinderGeometry(.42, .42, .13, 40), chipM = [M.red, gloss(0xffffff, { map: chipTex }), gloss(0xffffff, { map: chipTex })];

function make(kind, mat) {
  const g = new T.Group(), b = new C.Body({ mass: 1, collisionFilterGroup: PROP, collisionFilterMask: FLOOR | PROP | LET | PUSH, linearDamping: .06, angularDamping: .22, sleepSpeedLimit: .18, sleepTimeLimit: .7 });
  const add = (geo, m) => { const x = new T.Mesh(geo, m); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
  if (kind === 'pawn') { add(pawnG, M[mat]); b.addShape(new C.Cylinder(1.1 * PS, 1.36 * PS, .7 * PS, 10), new C.Vec3(0, -.75 * PS, 0)); b.addShape(new C.Sphere(.6 * PS), new C.Vec3(0, 1.58 * PS, 0)); b.addShape(new C.Sphere(.5 * PS), new C.Vec3(0, .4 * PS, 0)); b.mass = .9; }
  if (kind === 'knight') { add(knightG, M[mat]); b.addShape(new C.Cylinder(1.05 * PS, 1.36 * PS, 1.2 * PS, 10), new C.Vec3(0, -.9 * PS, 0)); b.addShape(new C.Box(new C.Vec3(1.05 * PS, 1.3 * PS, .55 * PS)), new C.Vec3(0, 1.05 * PS, 0)); b.mass = 1.3; }
  if (kind === 'die') { add(dieG, M[mat]); const p = add(pipG, mat === 'white' ? M.pip : M.white); p.castShadow = false; b.addShape(new C.Box(new C.Vec3(D / 2, D / 2, D / 2))); }
  if (kind === 'ball') { const r = .27 + Math.random() * .17, m = add(ballG, M[mat]); m.scale.setScalar(r); if (xmas) { add(capG, M.gold).scale.setScalar(r); add(loopG, M.gold).scale.setScalar(r); } b.addShape(new C.Sphere(r)); b.mass = r * 1.6; b.angularDamping = .5; b.linearDamping = .2; }
  if (kind === 'chip') { add(chipG, chipM); b.addShape(new C.Cylinder(.42, .42, .13, 14)); b.mass = .5; }
  b.updateMassProperties(); scene.add(g); world.addBody(b);
  const p = { g, b }; b.owner = p; g.traverse(o => { if (o.isMesh) { o.userData.prop = p; pickable.push(o); } });
  props.push(p); return p;
}
let halfX = 5;
function drop(p, i = 0) {
  const side = Math.random() < .5 ? -1 : 1;
  p.b.position.set(side * (.35 + Math.random() * .6) * halfX, 5 + i * .55, Math.random() * 3.4 - 2);
  p.b.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  p.b.velocity.set(-side * Math.random() * 2, -2, 0); p.b.angularVelocity.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); p.b.wakeUp();
}
const LIST = [['pawn', 'ink'], ['ball', 'gold'], ['die', 'white'], ['knight', 'ink'], ['pawn', 'cream'], ['ball', 'red'], ['chip'], ['die', 'red'], ['ball', 'mirror'], ['knight', 'cream'], ['pawn', 'ink'], ['ball', 'ink'],
  ['pawn', 'red'], ['chip'], ['ball', 'gold'], ['die', 'white'], ['pawn', 'cream'], ['ball', 'red'], ['knight', 'red'], ['chip'], ['ball', 'mirror'], ['pawn', 'ink'], ['die', 'red'], ['ball', 'gold'], ['pawn', 'cream'], ['ball', 'red']];
LIST.slice(0, phone ? 13 : 26).forEach(a => make(...a));

/* ---- the big piece behind the name ---- */
const holder = new T.Group(), spin = new T.Group(); holder.add(spin); scene.add(holder);
const BIG = .8, PZ = -1.75;
holder.position.z = PZ;
const bigMat = gloss(COL.ink, { roughness: .22, envMapIntensity: 1.5 });
const hats = [[.52, 1, 0, 3, .25], [.4, .9, .22, 3.74, -.5], [.66, 1.05, 0, 3.42, .2], [.64, 1.1, 0, 3.5, .2]];
const big = ['pawn', 'knight', 'queen', 'king'].map((k, i) => {
  const g = new T.Group(), m = new T.Mesh(pieceGeo(k), bigMat); m.castShadow = m.receiveShadow = true; g.add(m); g.scale.setScalar(BIG);
  if (xmas) { const a = hats[i], h = hat(a[0], a[1]); h.position.set(a[2], a[3], 0); h.rotation.z = a[4]; g.add(h); g.userData.hat = h; }
  g.visible = i === 0; spin.add(g); return g;
});
const post = new C.Body({ mass: 0, type: C.Body.KINEMATIC, shape: new C.Cylinder(.8, 1.08, 3, 14), collisionFilterGroup: LET, collisionFilterMask: PROP }); post.position.set(0, 1.5, PZ); world.addBody(post);

/* ---- snow ---- */
let flakes, fl = [];
if (xmas) {
  const n = phone ? 70 : 170, d = new T.Object3D();
  flakes = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, emissive: 0xffffff, emissiveIntensity: .35 }), n);
  for (let i = 0; i < n; i++) fl.push({ x: (Math.random() - .5) * 18, y: Math.random() * 9, z: Math.random() * 9 - 6, r: .025 + Math.random() * .05, s: .5 + Math.random() * .8 });
  flakes.frustumCulled = false; scene.add(flakes);
  flakes.userData.move = (dt, t) => { fl.forEach((f, i) => { f.y -= f.s * dt; f.x += Math.sin(t * .8 + i) * dt * .25; if (f.y < 0) { f.y = 9; f.x = (Math.random() - .5) * 18; } d.position.set(f.x, f.y, f.z); d.scale.setScalar(f.r); d.updateMatrix(); flakes.setMatrixAt(i, d.matrix); }); flakes.instanceMatrix.needsUpdate = true; };
  flakes.userData.move(0, 0);
}

/* ---- shock ring ---- */
const ring = new T.Mesh(new T.RingGeometry(.86, 1, 64), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = .02; scene.add(ring); let ringT = 1, ringR = 1;
function blast(x, z, power, reach = 4.5) {
  ringT = 0; ringR = reach; ring.position.set(x, .02, z);
  for (const p of props) {
    const dx = p.b.position.x - x, dz = p.b.position.z - z, d = Math.hypot(dx, dz) + .3; if (d > reach) continue;
    const f = power * (1 - d / reach) + .8; p.b.wakeUp();
    p.b.velocity.x += dx / d * f * .8; p.b.velocity.z += dz / d * f * .5; p.b.velocity.y += f * (.9 + Math.random() * .4);
    p.b.angularVelocity.x += (Math.random() - .5) * f * 2; p.b.angularVelocity.z += (Math.random() - .5) * f * 2;
  }
  for (const L of letters) if (!L.cut) { const dx = L.body.position.x - x, d = Math.abs(dx) + Math.abs(z) + .6; const f = Math.min(3.2, power / d * .55); L.body.velocity.y += f; L.body.angularVelocity.z += -Math.sign(dx || 1) * f * .5; L.body.angularVelocity.x += (Math.random() - .5) * f; }
}

/* ---- playing cards, laid out in screen pixels ---- */
const SUIT = { '♠': 'spades', '♥': 'hearts', '♣': 'clubs', '♦': 'diamonds' }, RANK = { K: 'King', Q: 'Queen', J: 'Jack' };
const SET_A = ['K♠', 'Q♥', 'J♣', 'K♦', 'Q♣', 'J♥'], SET_B = ['K♣', 'Q♦', 'J♠', 'K♥', 'Q♠'];
const faceTex = {};
const cardFace = c => faceTex[c] ||= drawTex(360, 504, (g, w, h) => {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h);
  const red = '♥♦'.includes(c[1]); g.fillStyle = red ? '#d62828' : '#15130f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const corner = () => { g.font = '400 66px "Archivo Black",sans-serif'; g.fillText(c[0], 52, 56); g.font = '58px "Archivo Black",serif'; g.fillText(c[1] + '\uFE0E', 52, 118); };
  corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
  g.font = '400 300px Anton,Impact,sans-serif'; g.fillText(c[0], w / 2, h / 2 + 12);
  g.fillStyle = '#fffdf6'; g.font = '120px serif'; g.fillText(c[1] + '\uFE0E', w / 2 + (c[0] === 'J' ? 34 : 0), h / 2 + 96); 
  g.fillStyle = red ? '#d62828' : '#15130f'; g.font = '92px serif'; g.fillText(c[1] + '\uFE0E', w / 2 + (c[0] === 'J' ? 34 : 0), h / 2 + 96);
});
const backTex = drawTex(360, 504, (g, w, h) => {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d62828'; g.fillRect(20, 20, w - 40, h - 40);
  g.save(); g.beginPath(); g.rect(20, 20, w - 40, h - 40); g.clip(); g.strokeStyle = '#f6c90e'; g.lineWidth = 5;
  for (let i = -h; i < w + h; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } g.restore();
  g.fillStyle = '#15130f'; g.beginPath(); g.arc(w / 2, h / 2, 74, 0, 7); g.fill(); g.fillStyle = '#f6c90e'; g.font = '400 92px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', w / 2, h / 2 + 7);
});
const deck = new T.Group(); scene.add(deck);
const slab = new T.ExtrudeGeometry(rounded(1, 1.4, .08), { depth: .022, bevelEnabled: false }).translate(0, 0, -.011), front = faceGeo(1, 1.4, .08).translate(0, 0, .0125), backG = faceGeo(1, 1.4, .08).rotateY(Math.PI).translate(0, 0, -.0125);
const backM = new T.MeshStandardMaterial({ map: backTex, roughness: .45, envMapIntensity: .5 }), edgeM = new T.MeshStandardMaterial({ color: 0xfffdf6 });
const cards = SET_A.map((c, i) => {
  const g = new T.Group(), f = new T.Mesh(front, new T.MeshStandardMaterial({ roughness: .42, envMapIntensity: .55 }));
  g.add(new T.Mesh(slab, edgeM), f, new T.Mesh(backG, backM)); deck.add(g);
  /* position, turn: current, speed, target */
  return { i, g, f, p: [0, 900, 0], v: [0, 0, 0], t: [0, 0, 0], r: [0, 0, 0], rv: [0, 0, 0], rt: [0, 0, 0], show: true, hover: 0 };
});
function setFace(k, c) { k.f.material.map = cardFace(c); k.f.material.needsUpdate = true; k.name = c; }
let stacked = false, count = 6, cw = 100, tableY = 0, W = 1, H = 1;
function lay() {
  const g = cw * .14, tot = count * cw + (count - 1) * g;
  cards.forEach((k, i) => {
    if (stacked) { k.t = [(i - 2.5) * 1.6, tableY + i * 1.2, i * 3]; k.rt[2] = (2.5 - i) * .03; }
    else { const j = Math.min(i, count - 1), u = j - (count - 1) / 2; k.t = [-tot / 2 + cw / 2 + j * (cw + g), tableY - Math.abs(u) * cw * .018, 0]; k.rt[2] = -u * .025; }
  });
}
function speak() { table.setAttribute('aria-label', stacked ? 'A face-down pile of cards' : 'Cards on the table: ' + cards.filter(k => k.show).map(k => RANK[k.name[0]] + ' of ' + SUIT[k.name[1]]).join(', ')); }
const spring = (o, p, v, t, k, c, dt) => { for (let a = 0; a < 3; a++) { o[v][a] += ((o[t][a] - o[p][a]) * k - o[v][a] * c) * dt; o[p][a] += o[v][a] * dt; } };

/* ---- fit the scene to the page: the HTML decides where things go ---- */
let camD = 14, camL = 1, dpr = 1, line = [[0, 0], [1, 1]];
const base = { p: new T.Vector3(), q: new T.Quaternion() };
function aim(d, L) { cam.position.set(0, L + d * .15, d); cam.lookAt(0, L, 0); cam.updateMatrixWorld(); }
function size() {
  W = root.clientWidth; H = root.clientHeight; if (!W || !H) return;
  renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  dpr = Math.min(devicePixelRatio || 1, 2); ink.width = W * dpr; ink.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rr = root.getBoundingClientRect(), nr = nameBox.getBoundingClientRect(), tr = table.getBoundingClientRect(), top = nr.top - rr.top;
  const a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < 14; i++) {
    aim(camD, camL); a.set(0, LH, .3).project(cam); b.set(0, 0, .3).project(cam);
    const ya = (1 - a.y) / 2 * H, yb = (1 - b.y) / 2 * H;
    camD *= (yb - ya) / nr.height; camL -= (ya - top) / H * .4987 * camD;
  }
  aim(camD, camL); base.p.copy(cam.position); base.q.copy(cam.quaternion);
  const unit = LH / nr.height, tight = letters.reduce((s, l) => s + l.w, 0);
  const gap = Math.max(.02, Math.min(.62, (nr.width * unit - tight) / 3)); let x = -(tight + gap * 3) / 2;
  letters.forEach(l => { l.home.x = x + l.w / 2; x += l.w + gap; });
  halfX = Math.max(2.4, Math.min(8, Math.tan(14 * Math.PI / 180) * camD * cam.aspect * .98));
  wallL.position.x = -halfX; wallR.position.x = halfX;
  const low = tr.bottom - rr.top + 6, hitF = onPlane(W / 2, low, ground), fwd = new T.Vector3(0, 0, -1).applyQuaternion(base.q);
  const depth = Math.min(camD - 3.4, hitF ? hitF.sub(base.p).dot(fwd) * .94 : 99), upp = 2 * depth * Math.tan(14 * Math.PI / 180) / H;
  deck.quaternion.copy(base.q); deck.position.copy(base.p).add(new T.Vector3(0, 0, -depth).applyQuaternion(base.q)); deck.scale.setScalar(upp);
  cw = Math.min(tr.height / 1.4 - 4, tr.width / 7.2); tableY = H / 2 - (tr.top - rr.top + tr.height / 2);
  cards.forEach(k => k.g.scale.setScalar(cw)); lay();
  /* the big piece grows into whatever sky there is above the name */
  holder.scale.setScalar(Math.max(.72, Math.min(1.25, (LH + (top - 46) * unit * 1.02) / 5)) / BIG);
  /* the slash runs through the middle of the name */
  const my = top + nr.height * .5, mx = W / 2, sl = -Math.min(.42, nr.height / nr.width * .55); line = [[-W * .04, my + (-W * .04 - mx) * sl], [W * 1.04, my + (W * 1.04 - mx) * sl]];
}

/* ---- ink slash ---- */
const pt = s => [line[0][0] + (line[1][0] - line[0][0]) * s, line[0][1] + (line[1][1] - line[0][1]) * s];
const rough = Array.from({ length: 81 }, () => .8 + Math.random() * .3);
function brush(p, thick) {
  cx.clearRect(0, 0, W, H);
  const a = pt(0), b = pt(1), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, up = [], lo = [], m = Math.max(1, Math.round(80 * p));
  for (let s = 0; s <= m; s++) { const t = s / 80, c = pt(t), w = thick * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02 + .01)), .55) * rough[s]; up.push([c[0] + nx * w, c[1] + ny * w]); lo.unshift([c[0] - nx * w * .55, c[1] - ny * w * .55]); }
  cx.fillStyle = '#15130f'; cx.beginPath(); [...up, ...lo].forEach((q, i) => cx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); cx.fill();
  cx.strokeStyle = '#4a4030'; cx.lineCap = 'round'; cx.globalAlpha = .6;
  for (let q = 0; q < 7; q++) { const off = (q / 6 - .5) * thick * 2.6, st = .05 + q * .07, en = Math.min(p, .55 + q * .06); if (en <= st) continue; const u = pt(st), v = pt(en); cx.lineWidth = 1 + q % 3; cx.beginPath(); cx.moveTo(u[0] + nx * off, u[1] + ny * off); cx.lineTo(v[0] + nx * off, v[1] + ny * off); cx.stroke(); }
  cx.globalAlpha = 1;
}
function splat(thick) { cx.fillStyle = '#15130f'; for (let i = 0; i < 26; i++) { const c = pt(.2 + Math.random() * .8), sp = (Math.random() - .5) * thick * 7; cx.beginPath(); cx.arc(c[0] + sp * .4, c[1] + sp, Math.random() * thick * .22 + .8, 0, 7); cx.fill(); } }

const ray = new T.Raycaster(), ndc = new T.Vector2(), front0 = new T.Plane(new T.Vector3(0, 0, 1), -.3), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
function onPlane(px, py, plane) { ndc.set(px / W * 2 - 1, 1 - py / H * 2); ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(plane, new T.Vector3()); }

let mend = 0;
function sever() {
  const a = onPlane(...pt(0), front0), b = onPlane(...pt(1), front0), dir = b.clone().sub(a), n = new T.Vector3(-dir.y, dir.x, 0).normalize(); if (n.y < 0) n.negate();
  letters.forEach((L, i) => {
    L.mesh.updateMatrixWorld();
    const y = a.y + (L.body.position.x - a.x) * dir.y / dir.x, loc = Math.max(-1.1, Math.min(1.1, y - LH / 2));
    L.half.forEach(h => {
      h.local.setFromNormalAndCoplanarPoint(n.clone().multiplyScalar(h.sign), a).applyMatrix4(L.mesh.matrixWorld.clone().invert());
      const B = h.body; while (B.shapes.length) B.removeShape(B.shapes[0]);
      const lo = h.sign > 0 ? loc : -LH / 2, hi = h.sign > 0 ? LH / 2 : loc; B.addShape(new C.Box(new C.Vec3(L.w / 2, Math.max(.08, (hi - lo) / 2), .34)), new C.Vec3(0, (hi + lo) / 2, 0));
      B.position.copy(L.body.position); B.quaternion.copy(L.body.quaternion); B.velocity.setZero(); B.angularVelocity.setZero(); B.updateMassProperties();
      h.g.visible = true; h.hold = 1; world.addBody(B);
      if (h.sign > 0) { h.hold = 0; B.velocity.set(2.2 + i * .35, 4.6 + Math.random() * 1.6, 2.6 + Math.random()); B.angularVelocity.set(1.5 + Math.random() * 2, (Math.random() - .5) * 3, -1.4 - Math.random() * 1.6); }
      else { B.velocity.x = -2.4; B.angularVelocity.z = .8; }
    });
    L.cut = true; L.mesh.visible = false; world.removeBody(L.body);
  });
  mend = 2.3; blast(0, .6, 8, 9);
}
function heal(force) {
  for (const L of letters) if (L.cut) {
    const u = L.half[0].body, d = Math.hypot(u.position.x - L.home.x, u.position.y - L.home.y, u.position.z - L.home.z);
    if (!force && (d > .03 || u.velocity.length() > .25)) continue;
    L.half.forEach(h => { h.g.visible = false; world.removeBody(h.body); });
    L.body.position.set(L.home.x, L.home.y, L.home.z); L.body.quaternion.set(L.hq.x, L.hq.y, L.hq.z, L.hq.w); L.body.velocity.set(0, .8, 0); L.body.angularVelocity.setZero(); world.addBody(L.body); L.mesh.visible = true; L.cut = false;
  }
}

/* ---- the card trick ---- */
const FIRST = "Pick a card. Don't click it. Just remember it.";
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const paint = () => { if (reduce) settle(.8); };
async function flip(down, gap) { cards.forEach((k, i) => setTimeout(() => { k.rt[1] = down ? Math.PI : 0; k.v[2] += 260; k.v[1] += 160; }, reduce ? 0 : i * gap)); await wait(520 + 6 * gap); paint(); }
let stage = 0, holding = false, t0 = 0;
function charge() {
  if (!holding) return;
  const k = Math.min(1, (performance.now() - t0) / 900), a = pt(0), b = pt(1); cx.clearRect(0, 0, W, H);
  cx.fillStyle = `rgba(60,20,0,${.3 * k})`; cx.fillRect(0, 0, W, H);
  cx.setLineDash([2, 10]); cx.lineWidth = 2 + 2 * k; cx.strokeStyle = `rgba(255,255,255,${.3 + .6 * k})`; cx.beginPath(); cx.moveTo(...a); cx.lineTo(...b); cx.stroke(); cx.setLineDash([]);
  if (!reduce) for (const L of letters) { L.body.angularVelocity.z += (Math.random() - .5) * k * 1.6; L.body.velocity.x += (Math.random() - .5) * k; }
  go.style.setProperty('--k', k); requestAnimationFrame(charge);
}
function press(e) { if (stage !== 1 || holding) return; if (e?.target?.closest?.('a,button:not(#go)')) return; holding = true; t0 = performance.now(); go.classList.add('hold'); charge(); }
function letgo() {
  if (!holding) return; holding = false; go.classList.remove('hold');
  if (performance.now() - t0 < 320) { cx.clearRect(0, 0, W, H); say.textContent = 'Hold it a little longer. Then let go.'; return; }
  slash();
}
root.addEventListener('pointerdown', press); addEventListener('pointerup', letgo); addEventListener('pointercancel', letgo);
root.addEventListener('contextmenu', e => { if (stage === 1) e.preventDefault(); });
const key = e => (e.key === ' ' || e.key === 'Enter') && stage === 1;
go.addEventListener('keydown', e => { if (key(e)) { e.preventDefault(); if (!e.repeat) press(); } });
go.addEventListener('keyup', e => { if (key(e)) { e.preventDefault(); letgo(); } });
function slash() {
  stage = 2; root.classList.remove('arm'); go.hidden = true;
  const thick = Math.max(10, Math.min(W, H) * .035), t1 = performance.now(), dur = reduce ? 1 : 200;
  ink.style.transition = 'none'; ink.style.opacity = 1;
  (function run() {
    const p = Math.min(1, (performance.now() - t1) / dur); brush(1 - Math.pow(1 - p, 3), thick);
    if (p < 1) return requestAnimationFrame(run);
    splat(thick); if (!reduce) { sever(); root.classList.add('shake'); } after();
  })();
}
async function after() {
  await wait(240); root.classList.remove('shake');
  cards[5].show = false; SET_B.forEach((c, i) => setFace(cards[i], c)); count = 5; stacked = false; lay();
  ink.style.transition = ''; ink.style.opacity = 0;
  await wait(500); await flip(false, 90); speak();
  say.textContent = 'Your card is gone.'; how.hidden = false; go.textContent = 'Again'; go.hidden = false;
  cx.clearRect(0, 0, W, H); ink.style.opacity = 1; stage = 3; paint();
}
go.addEventListener('click', async () => {
  if (stage === 0) {
    stage = 1.5; go.hidden = true; await flip(true, 60); stacked = true; lay(); speak(); await wait(500); paint();
    say.textContent = 'Good. Now press and hold anywhere here. Let go when it feels right.'; go.textContent = 'Press and hold'; go.hidden = false; root.classList.add('arm'); stage = 1;
  } else if (stage === 3) {
    stage = 1.5; how.hidden = true; why.hidden = true; how.textContent = 'How?'; await flip(true, 40);
    cards.forEach((k, i) => { setFace(k, SET_A[i]); k.show = true; }); count = 6; lay(); await wait(450); await flip(false, 70); speak(); say.textContent = FIRST; go.textContent = 'Got it'; stage = 0;
  }
});
how.addEventListener('click', () => { why.hidden = !why.hidden; how.textContent = why.hidden ? 'How?' : 'Hide'; });

/* ---- pointer: nudge, grab, throw, tap ---- */
const pusher = new C.Body({ mass: 0, type: C.Body.KINEMATIC, shape: new C.Sphere(.42), collisionFilterGroup: PUSH, collisionFilterMask: PROP | LET }); pusher.position.set(0, -60, 0); world.addBody(pusher);
let mouse = null, moved = 0, grab = null, down = null, px = 0, py = 0;
const local = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
root.addEventListener('pointermove', e => {
  const [x, y] = local(e); px = (x / W - .5) * 2; py = (y / H - .5) * 2;
  if (grab) { const q = onPlane(x, y, grab.plane); if (q) { q.y = Math.max(.3, q.y); grab.to = q; } return; }
  if (e.pointerType !== 'mouse') return;
  let q = onPlane(x, y, front0); if (!q || q.y < .35) { q = onPlane(x, y, ground); if (q) q.y = .35; }
  mouse = q; moved = .25;
  const cy = H / 2 - y, mx = x - W / 2; cards.forEach(k => { k.hover = !stacked && k.show && Math.abs(mx - k.t[0]) < cw * .56 && Math.abs(cy - k.t[1]) < cw * .75 ? 1 : 0; });
});
root.addEventListener('pointerleave', () => { px = py = 0; mouse = null; cards.forEach(k => (k.hover = 0)); });
root.addEventListener('pointerdown', e => {
  if (stage === 1 || e.target.closest('a,button')) return;
  const [x, y] = local(e); down = [x, y, performance.now()];
  if (e.pointerType !== 'mouse') return;
  onPlane(x, y, front0); const hit = ray.intersectObjects(pickable, false)[0], p = hit?.object.userData.prop; if (!p) return;
  e.preventDefault(); grab = { p, to: hit.point.clone(), plane: new T.Plane(new T.Vector3(0, 0, 1), -Math.min(1.4, Math.max(hit.point.z, .9))) }; root.classList.add('grabbing'); p.b.wakeUp();
});
addEventListener('pointerup', e => {
  root.classList.remove('grabbing'); const was = grab; grab = null; if (!down) return;
  const [x, y] = local(e), tap = Math.hypot(x - down[0], y - down[1]) < 8 && performance.now() - down[2] < 400; down = null;
  if (!tap || reduce) return;
  onPlane(x, y, front0); const hit = ray.intersectObjects(pickable, false)[0], L = letters.find(l => l.mesh === hit?.object && !l.cut);
  if (L) { L.body.velocity.y += 5; L.body.velocity.z -= 4; L.body.angularVelocity.y += (Math.random() < .5 ? -1 : 1) * 9; blast(hit.point.x, .8, 3, 2.5); return; }
  const q = was ? { x: was.p.b.position.x, z: was.p.b.position.z } : onPlane(x, y, ground); if (q && Math.abs(q.x) < 12 && q.z < 6 && q.z > -7) blast(q.x, Math.min(1.8, Math.max(-4, q.z)), 7);
});

/* ---- scroll: promote the piece ---- */
const CAPS = ['Pawn. Everyone starts here. Scroll.', 'Knight. Never in a straight line.', 'Queen. Any direction I want.', 'King. As long as I keep moving.'];
const cap = $('cap'), steps = document.querySelectorAll('#steps b');
let shown = 0, target = 0, pending = -1, y = 0, vy = 0, air = false, rot = .5, w = .35, s = 1, vs = 0, lastY = scrollY;
function setCap(i) { cap.classList.add('swap'); setTimeout(() => { cap.textContent = CAPS[i]; cap.classList.remove('swap'); }, reduce ? 0 : 180); steps.forEach((b, j) => b.classList.toggle('on', j === i)); }
function show(i) { big.forEach((p, j) => (p.visible = j === i)); shown = i; }
function launch() { if (reduce) { show(target); settle(0); return; } air = true; vy = 9; w += 13 * (target > shown ? 1 : -1); pending = target; }
addEventListener('scroll', () => {
  const dy = scrollY - lastY; lastY = scrollY;
  if (!reduce) { w += Math.max(-2, Math.min(2, dy * .01)); if (Math.abs(dy) > 14 && scrollY < innerHeight * 3) for (const p of props) { p.b.wakeUp(); p.b.velocity.y += Math.min(1.1, Math.abs(dy) * .012) * Math.random(); } }
  const r = pin.getBoundingClientRect(), span = pin.offsetHeight - innerHeight, p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0, st = Math.min(3, Math.floor(p * 4.001));
  if (st !== target) { target = st; setCap(st); if (!air && shown !== target) launch(); }
}, { passive: true });

/* ---- one tick ---- */
const FIX = 1 / 60; let acc = 0, time = 0;
function physics() {
  for (const L of letters) { if (!L.cut) pull(L.body, L.home, L.hq, L.hold, FIX); else L.half.forEach(h => { if (h.hold) pull(h.body, L.home, L.hq, h.hold, FIX); }); }
  if (grab) { const b = grab.p.b; b.wakeUp(); b.velocity.set((grab.to.x - b.position.x) * 14, (grab.to.y - b.position.y) * 14, (grab.to.z - b.position.z) * 14); b.angularVelocity.scale(.92, b.angularVelocity); }
  if (mouse && moved > 0 && !grab && !holding) {
    if (pusher.position.y < -10) { pusher.position.set(mouse.x, mouse.y, mouse.z + .9); pusher.velocity.setZero(); }
    _v.set((mouse.x - pusher.position.x) / FIX * .3, (mouse.y - pusher.position.y) / FIX * .3, (mouse.z + .28 - pusher.position.z) / FIX * .12); const l = _v.length(); if (l > 9) _v.scale(9 / l, _v); pusher.velocity.copy(_v);
  } else if (pusher.position.y > -10) { pusher.position.set(0, -60, 0); pusher.velocity.setZero(); }
  world.step(FIX);
  for (const b of world.bodies) if (b.mass) { const v = b.velocity.length(); if (v > 16) b.velocity.scale(16 / v, b.velocity); }
}
const place = (g, b) => { g.position.copy(b.position); g.quaternion.copy(b.quaternion); };
function tick(dt) {
  time += dt; moved -= dt; acc += dt; let n = 0; while (acc >= FIX && n++ < 3) { physics(); acc -= FIX; } if (acc > FIX) acc = 0;
  if (mend > 0 && (mend -= dt) <= 0) letters.forEach(L => (L.half[0].hold = .55, L.half[0].body.collisionFilterMask = PROP));
  if (mend <= 0) heal(false); if (mend < -2.5) heal(true); if (letters.some(L => L.cut)) mend -= mend <= 0 ? dt : 0; else letters.forEach(L => (L.half[0].body.collisionFilterMask = PROP | PUSH | FLOOR));
  for (const L of letters) { if (!L.cut) place(L.mesh, L.body); else L.half.forEach(h => { place(h.g, h.body); h.g.updateMatrixWorld(true); h.plane.copy(h.local).applyMatrix4(h.g.matrixWorld); }); }
  for (const p of props) { place(p.g, p.b); if (p.b.position.y < -3 || Math.abs(p.b.position.x) > halfX + 2 || p.b.position.z > 4) drop(p); }
  /* big piece */
  if (air) {
    vy -= 26 * dt; y += vy * dt;
    if (pending >= 0 && vy <= 0) { show(pending); pending = -1; vs += 3.2; }
    if (y <= 0 && vy < 0) { y = 0; air = false; vs -= 5; vy = 0; blast(0, PZ, 7, 7); if (shown !== target) setTimeout(() => { if (!air && shown !== target) launch(); }, 120); }
  }
  w += (.35 - w) * (1 - Math.exp(-1.4 * dt)); rot += w * dt; vs += (-(s - 1) * 240 - vs * 13) * dt; s += vs * dt;
  holder.position.y = y; spin.rotation.y = rot; const sy = Math.max(.6, Math.min(1.4, s)); spin.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  post.position.y = 1.5 + y; const tip = big[shown].userData.hat?.userData.tip; if (tip) tip.rotation.z += (-1.1 - vy * .05 * (air ? 1 : 0) + Math.sin(time * 1.6) * .06 - tip.rotation.z) * Math.min(1, dt * 9);
  /* cards */
  for (const k of cards) {
    const f = k.hover, tx = [...k.t], tr = [...k.rt]; if (f) { tx[1] += cw * .16; tx[2] += cw * .35; } if (!k.show) tx[1] -= H;
    const flat = !stacked && k.rt[1] === 0; tr[0] += -py * (flat ? .16 : .04) + (flat ? Math.sin(time * 1.3 + k.i) * .025 : 0); tr[1] += px * (flat ? .32 : .05);
    const o = { p: k.p, v: k.v, t: tx, r: k.r, rv: k.rv, rt: tr }; const st = dt / 2; for (let q = 0; q < 2; q++) { spring(o, 'p', 'v', 't', 130, 15, st); spring(o, 'r', 'rv', 'rt', 130, 13, st); }
    k.g.position.set(...k.p); k.g.rotation.set(...k.r); k.g.visible = k.show || k.p[1] > -H;
  }
  if (flakes) flakes.userData.move(dt, time);
  ringT = Math.min(1, ringT + dt * 2.4); ring.scale.setScalar(.2 + ringR * (1 - Math.pow(1 - ringT, 2))); ring.material.opacity = .75 * (1 - ringT);
  cam.position.lerp(_c.set(base.p.x + px * .7, base.p.y - py * .25, base.p.z), Math.min(1, dt * 4)); cam.lookAt(0, camL, 0);
  renderer.render(scene, cam);
}
const _c = new T.Vector3();
/* reduced motion: work everything out, then draw one still picture */
function settle(sec) { const st = 1 / 30; const r = renderer.render; renderer.render = () => {}; for (let i = 0; i < sec / st; i++) tick(st); renderer.render = r; tick(.001); }

export async function start() {
  await Promise.race([Promise.all(['400 40px Anton', '400 40px "Archivo Black"'].map(f => document.fonts.load(f, 'AKQJ'))), new Promise(r => setTimeout(r, 2500))]);
  chipTex.image.getContext && (chipTex.needsUpdate = true);
  cards.forEach((k, i) => setFace(k, SET_A[i])); speak(); size();
  letters.forEach((L, i) => { L.body.position.set(L.home.x, reduce ? L.home.y : 6 + i * 1.6, 0); L.body.quaternion.set(L.hq.x, L.hq.y, L.hq.z, L.hq.w); });
  props.forEach((p, i) => drop(p, i)); cards.forEach((k, i) => (k.p = [k.t[0], -H, 200 + i * 30]));
  setCap(0); cam.position.copy(base.p);
  new ResizeObserver(() => { size(); if (reduce) settle(.5); }).observe(root);
  root.classList.add('live');
  if (reduce) settle(6);
  play(canvas, renderer, tick);
}
export const test = { settle, sever, blast, slash, world };
