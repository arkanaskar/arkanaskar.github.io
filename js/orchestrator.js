/* AI orchestrator page: two robots who don't trust each other, and a wall with one front page for every story. */
import { T, C, reduce, COL, makeRenderer, studio, sun, gloss, rounded, drawTex, play } from './kit.js';

const block = (w, h, d, r, b = .06) => new T.ExtrudeGeometry(rounded(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 12 }).translate(0, 0, -(d - 2 * b) / 2);

/* ---------- robots ---------- */
function bots() {
  const btn = document.getElementById('bots'), canvas = btn.querySelector('canvas'), renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 60);
  scene.environment = studio(renderer); scene.environmentIntensity = .8; sun(scene, { x: -4, y: 9, z: 8, power: 2.7, area: 5 }); scene.add(new T.HemisphereLight(0xffffff, 0xe0b060, .8));
  const ground = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ color: 0x5a2c00, opacity: .32 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const dark = gloss(0x15130f, { roughness: .15 }), steel = new T.MeshPhysicalMaterial({ color: 0xe9e4d8, metalness: 1, roughness: .22 }), eyeM = new T.MeshBasicMaterial({ color: 0xffe14a });
  const paper = drawTex(300, 380, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#15130f'; g.font = '400 62px "Archivo Black",sans-serif'; g.textAlign = 'center'; g.fillText('NEWS', w / 2, 72); g.fillRect(20, 90, w - 40, 6); g.fillStyle = '#d62828'; g.fillRect(20, 112, 120, 96); g.fillStyle = '#8a857a'; for (let y = 116; y < 350; y += 20) g.fillRect(y < 212 ? 156 : 20, y, y < 212 ? 124 : w - 40, 8); });
  function robot(color, x, face) {
    const g = new T.Group(), body = new T.Group(), head = new T.Group(), m = gloss(color), add = (geo, mat, to, px = 0, py = 0, pz = 0) => { const q = new T.Mesh(geo, mat); q.position.set(px, py, pz); q.castShadow = q.receiveShadow = true; to.add(q); return q; };
    add(block(1.25, 1.2, .85, .22), m, body, 0, 1.02); add(block(.72, .5, .08, .08, .02), dark, body, 0, 1.08, .44);
    for (const i of [-1, 0, 1]) add(new T.SphereGeometry(.065, 14, 10), new T.MeshBasicMaterial({ color: [0xff4a3d, 0xf6c90e, 0x5fd068][i + 1] }), body, i * .19, 1.08, .49);
    for (const s of [-1, 1]) { add(new T.CapsuleGeometry(.15, .22, 6, 16), dark, body, s * .32, .26, .02); add(new T.SphereGeometry(.2, 20, 14), steel, body, s * .68, 1.38); }
    add(new T.CylinderGeometry(.16, .16, .24, 20), steel, body, 0, 1.7);
    head.position.y = 2.28; body.add(head); add(block(1.42, 1.05, .95, .28), m, head); add(block(1.14, .7, .1, .2, .03), dark, head, 0, 0, .46);
    const eyes = [-1, 1].map(s => { const e = add(new T.SphereGeometry(.14, 24, 16), eyeM, head, s * .27, .02, .52); e.scale.z = .3; e.castShadow = false; return e; });
    const lids = [-1, 1].map(s => { const e = add(new T.BoxGeometry(.4, .2, .06), dark, head, s * .27, .25, .57); e.castShadow = false; return e; });
    for (const s of [-1, 1]) add(new T.CylinderGeometry(.16, .16, .14, 24), steel, head, s * .74, 0).rotation.z = Math.PI / 2;
    const ant = new T.Group(); ant.position.y = .5; head.add(ant); add(new T.CylinderGeometry(.03, .03, .4, 10), steel, ant, 0, .2); add(new T.SphereGeometry(.12, 20, 14), gloss(color === COL.red ? COL.ink : COL.red), ant, 0, .44);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .72, 1.38, 0); body.add(a); add(new T.CapsuleGeometry(.1, .52, 6, 14), dark, a, 0, -.36); add(new T.SphereGeometry(.17, 18, 12), m, a, 0, -.72); return a; });
    g.add(body); g.position.x = x; scene.add(g);
    return { g, body, head, eyes, lids, ant, arms, face, y: 0, vy: 0, s: 1, vs: 0, hx: 0, hy: 0, vx: 0, vh: 0, ax: 0, av: 0, blink: 1 + Math.random() * 3 };
  }
  const ed = robot(COL.ink, -1.28, 1), ck = robot(COL.red, 1.28, -1);
  ed.g.rotation.y = .28; ck.g.rotation.y = -.34;
  /* the editor holds the paper, the checker holds the magnifying glass */
  const news = new T.Group(), sheet = new T.Mesh(new T.BoxGeometry(.95, 1.2, .05), [0, 0, 0, 0, 1, 0].map(f => new T.MeshStandardMaterial(f ? { map: paper, roughness: .7 } : { color: 0xfffdf6 }))); sheet.castShadow = true; news.add(sheet); news.position.set(.1, -.78, .3); ed.arms[1].add(news); ed.arms[1].rotation.set(-1.15, 0, .1); news.rotation.set(1.15, 0, 0); ed.arms[0].rotation.set(-.2, 0, -.25);
  const lens = new T.Group(), rimL = new T.Mesh(new T.TorusGeometry(.36, .06, 14, 40), dark), glass = new T.Mesh(new T.CircleGeometry(.35, 40), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .02, clearcoat: 1 })), stick = new T.Mesh(new T.CylinderGeometry(.06, .07, .6, 14), gloss(COL.yellow)); stick.position.y = -.68; rimL.castShadow = stick.castShadow = true; lens.add(rimL, glass, stick); lens.position.set(0, -.78, .1); lens.rotation.x = 1.9; const la = ck.arms[0]; la.add(lens); la.rotation.set(-1.9, 0, -.12); ck.arms[1].rotation.set(-.1, 0, .3);
  lens.children.forEach(c => (c.position.y += .95));
  let px = 0, py = 0, t = 0, active = 0;
  addEventListener('pointermove', e => { const r = btn.getBoundingClientRect(); px = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 1.8)); py = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight * 1.6)); active = 3; }, { passive: true });
  btn.addEventListener('click', e => { const r = btn.getBoundingClientRect(), left = e.detail && e.clientX - r.left < r.width / 2, a = left ? ed : ck, b = left ? ck : ed; a.vy = 6.4; a.vs = 4; a.av += 14 * a.face; b.vx += 9; b.vs -= 3; if (reduce) return; });
  function tick(dt) {
    t += dt; active -= dt;
    for (const r of [ed, ck]) {
      const o = r === ck ? .7 : 0; r.vy -= 20 * dt; r.y += r.vy * dt; if (r.y < 0) { if (r.vy < -2) { r.vs -= 4.5; const q = r === ed ? ck : ed; if (q.y === 0) q.vy = 1.6; } r.y = 0; r.vy = 0; }
      r.vs += (-(r.s - 1) * 220 - r.vs * 12) * dt; r.s += r.vs * dt;
      /* follow the pointer; when nothing moves, the checker stares at the editor */
      const ty = active > 0 ? px * .75 - r.g.rotation.y * .6 : r === ck ? -.75 : Math.sin(t * .7) * .25, tx = active > 0 ? py * .4 : r === ck ? .06 : .18;
      r.vh += ((ty - r.hy) * 70 - r.vh * 11) * dt; r.hy += r.vh * dt; r.vx += ((tx - r.hx) * 70 - r.vx * 11) * dt; r.hx += r.vx * dt;
      r.av += ((-r.vh * .1 - r.vy * .05 - r.ax) * 160 - r.av * 6) * dt; r.ax += r.av * dt;
      r.blink -= dt; if (r.blink < -.13) r.blink = 1.5 + Math.random() * 3.5; const op = r.blink < 0 ? .1 : 1;
      r.eyes.forEach((e, i) => { e.scale.y = op; e.position.x = (i ? 1 : -1) * .27 + r.hy * .1; e.position.y = -.02 - r.hx * .12; });
      r.lids.forEach((l, i) => { l.visible = r === ck; l.rotation.z = (i ? 1 : -1) * .32; l.position.x = (i ? 1 : -1) * .27 + r.hy * .1; });
      r.g.position.y = r.y; const sy = Math.max(.65, Math.min(1.35, r.s)) + Math.sin(t * 2.2 + o) * .008; r.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      r.head.rotation.set(r.hx, r.hy, r.hy * -.08); r.ant.rotation.z = r.ax; r.body.rotation.z = Math.sin(t * 1.1 + o) * .015;
    }
    la.rotation.x = -1.9 + Math.sin(t * 1.4) * .07; ed.arms[1].rotation.x = -1.15 + Math.sin(t * 1.1) * .05;
    renderer.render(scene, cam);
  }
  function size() { const w = btn.clientWidth, h = btn.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; const d = 11 / Math.min(1, cam.aspect * .98); cam.position.set(0, 2.6, d); cam.lookAt(0, 1.62, 0); cam.updateProjectionMatrix(); }
  size(); new ResizeObserver(() => { size(); tick(.001); }).observe(btn); tick(.001); play(canvas, renderer, tick);
}

/* ---------- one front page for every story: black ones the editor had, red ones the checker added ---------- */
function wall() {
  const box = document.getElementById('wall'), stage = box.querySelector('.stage'), btn = document.getElementById('fire'), said = box.querySelector('.c span'), HAD = 374, ADDED = 89, ALL = HAD + ADDED, PH = 1.25;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas); box.classList.add('live'); btn.hidden = false;
  const renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(9, 1, 10, 900);
  scene.environment = studio(renderer); scene.environmentIntensity = .75; const l = sun(scene, { power: 2.6, area: 26 }); l.shadow.camera.far = 90; scene.add(new T.HemisphereLight(0xffffff, 0xe0b060, .8));
  const back = new T.Mesh(new T.PlaneGeometry(400, 200), new T.ShadowMaterial({ color: 0x5a2c00, opacity: .25 })), floor = back.clone(); back.position.z = -.3; floor.rotation.x = -Math.PI / 2; back.receiveShadow = floor.receiveShadow = true; scene.add(back, floor);
  const hole = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xcf9c00 })); hole.position.z = -.25; scene.add(hole);
  const page = (bg, fg) => drawTex(96, 120, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.fillRect(14, 16, 68, 13); g.globalAlpha = .38; g.fillRect(14, 42, 30, 30); for (let y = 42; y < 104; y += 13) g.fillRect(y < 74 ? 52 : 14, y, y < 74 ? 30 : 68, 4); });
  const geo = new T.BoxGeometry(.9, PH - .1, .32);
  const make = (n, side, bg, fg) => { const s = new T.MeshStandardMaterial({ color: side, roughness: .5 }), m = new T.InstancedMesh(geo, [s, s, s, s, new T.MeshStandardMaterial({ map: page(bg, fg), roughness: .45 }), s], n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const mesh = [make(HAD, 0x15130f, '#15130f', '#f6c90e'), make(ADDED, 0xb31717, '#cf1616', '#ffffff')];
  const tiles = Array.from({ length: ALL }, (_, i) => ({ i, red: i >= HAD, home: new T.Vector3(), p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), wait: 0, b: null })), reds = tiles.slice(HAD), none = new T.Quaternion();
  let world, fired = false, W = 43, H = 11, tall = false, t = 0, acc = 0, first = true;
  /* wide screens fill column by column, 34 black then 8 red; phones fill row by row, 17 black then 4 red */
  function plan(isTall) {
    tall = isTall; W = tall ? 22 : 43; H = tall ? 22 : 11;
    for (const a of tiles) { const c = tall ? a.i % W : Math.floor(a.i / H), r = tall ? Math.floor(a.i / W) : a.i % H; a.home.set(c - W / 2 + .5, (r + .5) * PH, 0); }
    if (tall) { hole.scale.set(22, 4 * PH, 1); hole.position.set(0, 19 * PH, -.25); } else { hole.scale.set(8, 11 * PH, 1); hole.position.set(38 - W / 2, 5.5 * PH, -.25); }
    l.position.set(-14, 30, 34); l.target.position.set(0, 7, 0);
    world = new C.World({ gravity: new C.Vec3(0, -38, 0) }); world.allowSleep = true; world.broadphase = new C.SAPBroadphase(world); world.solver.iterations = 7; world.defaultContactMaterial.friction = .35; world.defaultContactMaterial.restitution = .25;
    const fix = (shape, x, y, z, rx = 0, ry = 0) => { const b = new C.Body({ mass: 0, shape }); b.position.set(x, y, z); b.quaternion.setFromEuler(rx, ry, 0); world.addBody(b); };
    fix(new C.Plane(), 0, 0, 0, -Math.PI / 2); fix(new C.Plane(), 0, 0, -.2); fix(new C.Plane(), -W / 2, 0, 0, 0, Math.PI / 2); fix(new C.Plane(), W / 2, 0, 0, 0, -Math.PI / 2); fix(new C.Plane(), 0, 0, 7.5, 0, Math.PI);
    fix(new C.Box(tall ? new C.Vec3(11, 17 * PH / 2, .2) : new C.Vec3(17, 11 * PH / 2, .2)), tall ? 0 : 17 - W / 2, tall ? 17 * PH / 2 : 5.5 * PH, 0);
    for (const a of tiles) { a.b = null; a.v.set(0, 0, 0); a.q.identity(); a.wait = 0; a.p.copy(a.home); }
  }
  function drop() { for (const a of tiles) { a.wait = a.red ? 1 + (a.i - HAD) * .005 : a.i * .0013; a.p.set(a.home.x, a.home.y + (tall ? 34 : 22), a.red ? 5 : 0); } }
  function fire() {
    fired = !fired; btn.textContent = fired ? 'Hire it back' : 'Fire the checker'; btn.setAttribute('aria-pressed', fired); box.classList.toggle('fired', fired); said.textContent = said.dataset[fired ? 'gone' : 'here'];
    for (const a of reds) {
      if (fired) { a.wait = 0; a.b = new C.Body({ mass: 1, shape: new C.Box(new C.Vec3(.45, PH / 2 - .05, .16)), linearDamping: .05, angularDamping: .15, sleepSpeedLimit: .5, sleepTimeLimit: .4 }); a.b.position.set(a.p.x, a.p.y, Math.max(.2, a.p.z)); a.b.velocity.set((Math.random() - (tall ? .5 : .75)) * 9, Math.random() * 6, 5 + Math.random() * 9); a.b.angularVelocity.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); world.addBody(a.b); }
      else if (a.b) { a.p.copy(a.b.position); a.q.copy(a.b.quaternion); a.v.set(0, 9, 4); world.removeBody(a.b); a.b = null; a.wait = (a.i - HAD) * .006; }
    }
    if (reduce) { for (let i = 0; i < 300; i++) step(1 / 60); draw(); }
  }
  let mx = 99, my = 99; const ray = new T.Raycaster(), hit = new T.Vector3(), front = new T.Plane(new T.Vector3(0, 0, 1), 0), v2 = new T.Vector2();
  if (!reduce) {
    const aim = e => { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, cam); if (ray.ray.intersectPlane(front, hit)) { mx = hit.x; my = hit.y; } };
    stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e); }); stage.addEventListener('pointerleave', () => (mx = my = 99));
    stage.addEventListener('click', e => { aim(e); for (const a of tiles) if (!a.b) { const k = Math.hypot(a.home.x - mx, a.home.y - my); a.v.z += 26 * Math.exp(-k * k / 14); } mx = my = 99; });
  }
  btn.addEventListener('click', fire);
  function step(dt) {
    t += dt; world.step(dt);
    for (const a of tiles) {
      if (a.b) { a.p.copy(a.b.position); a.q.copy(a.b.quaternion); continue; }
      if (a.wait > 0) { a.wait -= dt; continue; }
      const k = (a.home.x - mx) ** 2 + (a.home.y - my) ** 2, z = k < 30 ? 1.5 * Math.exp(-k / 5) : 0;
      a.v.x += ((a.home.x - a.p.x) * 130 - a.v.x * 17) * dt; a.v.y += ((a.home.y - a.p.y) * 130 - a.v.y * 17) * dt; a.v.z += ((z - a.p.z) * 130 - a.v.z * 13) * dt; a.p.addScaledVector(a.v, dt); a.q.slerp(none, Math.min(1, dt * 9));
    }
  }
  const o = new T.Object3D();
  function draw() { for (const a of tiles) { o.position.copy(a.p); o.quaternion.copy(a.q); o.updateMatrix(); mesh[+a.red].setMatrixAt(a.red ? a.i - HAD : a.i, o.matrix); } mesh[0].instanceMatrix.needsUpdate = mesh[1].instanceMatrix.needsUpdate = true; renderer.render(scene, cam); }
  function size() {
    const w = stage.clientWidth; if (!w) return; if (first || tall !== w < 640) { plan(w < 640); if (first && !reduce) drop(); if (fired) { fired = false; fire(); } first = false; }
    const top = (tall ? 21 + 1 : 11) * PH + .5, low = tall ? 3.6 : 3.2, h = Math.round((top + low) / (W * 1.035) * w); stage.style.height = h + 'px'; const pad = Math.min(48, (innerWidth - w) / 2), hh = h + 36, k = hh / h; canvas.style.inset = `0 ${-pad}px -36px`; canvas.style.width = w + 2 * pad + 'px'; canvas.style.height = hh + 'px'; renderer.setSize(w + 2 * pad, hh, false);
    const tan = Math.tan(cam.fov * Math.PI / 360), D = (top + low) * k / 2 / tan, y = (top - low) / 2 - (top + low) * (k - 1) / 2; cam.aspect = (w + 2 * pad) / hh; cam.position.set(0, y + D * .17, D * .985); cam.lookAt(0, y, 0); cam.updateProjectionMatrix();
  }
  size(); new ResizeObserver(() => { size(); draw(); }).observe(box); draw();
  play(canvas, renderer, dt => { acc = Math.min(acc + dt, .05); while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } draw(); });
  window.wall3d = { step, draw };
}
await Promise.race([document.fonts.load('400 40px "Archivo Black"', 'NEWS'), new Promise(r => setTimeout(r, 2000))]);
bots(); wall();
