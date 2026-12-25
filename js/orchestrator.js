/* AI orchestrator page: two robots who don't trust each other, and one ball for every story the checker added. */
import { T, reduce, phone, COL, makeRenderer, studio, sun, gloss, rounded, drawTex, play } from './kit.js';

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

/* ---------- 89 balls ---------- */
function balls() {
  const box = document.getElementById('balls'), nums = [...box.querySelectorAll('b')].map(b => +b.textContent), N = nums.length, most = Math.max(...nums);
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); box.append(canvas); box.classList.add('live');
  const renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 1, 0, .1, 40); cam.position.z = 20;
  scene.environment = studio(renderer); scene.environmentIntensity = .85; const l = sun(scene, { x: -6, y: 9, z: 10, power: 2.6, area: 17 }); l.position.set(N / 2 - 6, 9, 10); l.target.position.set(N / 2, 2, 0); scene.add(new T.HemisphereLight(0xffffff, 0xe0b060, .8));
  const wall = new T.Mesh(new T.PlaneGeometry(200, 60), new T.ShadowMaterial({ color: 0x5a2c00, opacity: .26 })); wall.position.z = -.5; wall.receiveShadow = true; scene.add(wall);
  const total = nums.reduce((a, b) => a + b, 0), R = .455, mesh = new T.InstancedMesh(new T.SphereGeometry(R, phone ? 20 : 32, phone ? 14 : 22), gloss(COL.red), total); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  let id = 0; const cols = nums.map((n, c) => Array.from({ length: n }, (_, j) => ({ id: id++, y: most + 3 + j * 1.6 + c * .28 + Math.random(), v: 0 }))), o = new T.Object3D(); let row = 9.6, moving = true;
  function step(dt) {
    moving = false;
    for (const col of cols) {
      col.forEach(b => { b.v -= 34 * dt; b.y += b.v * dt; });
      for (let k = 0; k < 3; k++) col.forEach((b, j) => { const p = col[j - 1], low = p ? p.y + 2 * R : R; if (b.y < low) { const pv = p ? p.v : 0, e = b.v - pv; b.y = low; if (e < 0) { b.v = e < -2.5 ? Math.min(6, -e * .32) : pv > 0 ? pv : 0; } } });
      col.forEach(b => { if (Math.abs(b.v) > .3) moving = true; });
    }
  }
  function draw() { cols.forEach((col, c) => col.forEach(b => { o.position.set(c + .5, b.y, 0); o.updateMatrix(); mesh.setMatrixAt(b.id, o.matrix); })); mesh.instanceMatrix.needsUpdate = true; renderer.render(scene, cam); }
  const hop = (c, f) => cols[c]?.forEach((b, j) => { b.v = Math.max(b.v, f + j * .9); });
  function size() { const w = box.clientWidth, u = w / N; row = Math.max(most + 1.2, Math.min(150 / u, 16)); const h = Math.round(row * u); box.style.setProperty('--h', h + 'px'); canvas.style.height = h + 'px'; renderer.setSize(w, h, false); cam.right = N; cam.top = row; cam.updateProjectionMatrix(); }
  size(); if (reduce) for (let i = 0; i < 900; i++) step(1 / 60);
  let over = -1; const col = e => { const r = box.getBoundingClientRect(); return Math.floor((e.clientX - r.left) / r.width * N); };
  if (!reduce) { box.addEventListener('pointermove', e => { const c = col(e); if (e.pointerType === 'mouse' && c !== over) { over = c; hop(c, 4.5); } }); box.addEventListener('pointerleave', () => (over = -1)); box.addEventListener('click', e => { const c = col(e); for (let i = 0; i < N; i++) hop(i, Math.max(3, 12 - Math.abs(i - c) * .7)); }); }
  new ResizeObserver(() => { size(); draw(); }).observe(box); draw();
  let acc = 0; play(canvas, renderer, dt => { acc = Math.min(acc + dt, .06); while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } draw(); });
}
await Promise.race([document.fonts.load('400 40px "Archivo Black"', 'NEWS'), new Promise(r => setTimeout(r, 2000))]);
bots(); balls();
