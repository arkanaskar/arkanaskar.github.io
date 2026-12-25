/* The newsletter as a pile of front pages. The list in the HTML is the source: add a line there and a new paper appears here. */
import { T, reduce, makeRenderer, studio, sun, drawTex, play } from './kit.js';

const stage = document.getElementById('papers'), canvas = stage.querySelector('canvas');
const rows = [...document.querySelectorAll('.issues a')];
const posts = rows.map(a => ({ a, href: a.href, no: a.querySelector('i').textContent, title: a.querySelector('b').textContent, sub: a.querySelector('.d').textContent, date: a.querySelector('time').textContent }));

const renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 60);
scene.environment = studio(renderer); scene.environmentIntensity = .7;
sun(scene, { x: -4, y: 7, z: 10, power: 2.5, area: 5 }).color.set(0xffffff); scene.add(new T.HemisphereLight(0xffffff, 0xf4efe8, 1.35));
const wall = new T.Mesh(new T.PlaneGeometry(40, 30), new T.ShadowMaterial({ color: 0x3a0000, opacity: .26 })); wall.position.z = -1.1; wall.receiveShadow = true; scene.add(wall);

const PW = 2.7, PH = 3.6, FILL = [['#f6c90e', '#15130f'], ['#d71920', '#fffdf6'], ['#073b26', '#f6c90e'], ['#15130f', '#f6c90e']];
function wrap(g, text, w) { const out = []; let l = ''; for (const word of text.split(' ')) { const t = l ? l + ' ' + word : word; if (g.measureText(t).width > w && l) { out.push(l); l = word; } else l = t; } out.push(l); return out; }
const page = (p, i) => drawTex(720, 960, (g, w) => {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, 960);
  g.fillStyle = '#ff3b2f'; g.fillRect(0, 0, w, 138); g.fillStyle = '#073b26'; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  let f = 110; do g.font = `400 ${f--}px Anton,Impact,sans-serif`; while (g.measureText('PRONOUNCED AURKO').width > w - 70); g.fillText('PRONOUNCED AURKO', w / 2, 112);
  g.fillStyle = '#15130f'; g.font = '800 24px Archivo,sans-serif'; g.textAlign = 'left'; g.fillText(/\d/.test(p.no) ? 'ISSUE ' + p.no : p.no.toUpperCase(), 36, 178); g.textAlign = 'right'; g.fillText(p.date.toUpperCase(), w - 36, 178); g.fillRect(36, 194, w - 72, 5);
  g.textAlign = 'left'; let size = 104, L; do { g.font = `400 ${size -= 2}px Anton,Impact,sans-serif`; L = wrap(g, p.title, w - 72); } while (L.length * size * 1.08 > 330 || L.some(l => g.measureText(l).width > w - 72));
  let y = 212; for (const l of L) { y += size * 1.08; g.fillText(l, 36, y); } y += 34;
  /* picture block: the issue number over a halftone */
  const [bg, fg] = FILL[i % 4], bh = 900 - y; g.fillStyle = bg; g.fillRect(36, y, 380, bh); g.save(); g.beginPath(); g.rect(36, y, 380, bh); g.clip(); g.fillStyle = fg; g.globalAlpha = .22;
  for (let a = 0; a < 24; a++) for (let b = 0; b < 40; b++) { g.beginPath(); g.arc(44 + a * 17, y + 8 + b * 17, 1 + b * .3, 0, 7); g.fill(); } g.globalAlpha = 1;
  let n = Math.min(330, bh * 1.05); do g.font = `400 ${n -= 4}px Anton,Impact,sans-serif`; while (g.measureText(p.no).width > 330); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.no, 226, y + bh / 2 + n * .04); g.restore();
  g.fillStyle = '#15130f'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 27px Archivo,sans-serif'; let t = y + 24; for (const l of wrap(g, p.sub, 244)) { if (t > 890) break; g.fillText(l, 440, t); t += 34; }
  g.fillStyle = '#b9b4a6'; for (t += 2; t < 896; t += 20) g.fillRect(440, t, 244 - (t * 7 % 60), 7);
});

const backM = new T.MeshStandardMaterial({ color: 0xf1efe9, roughness: .85, side: T.BackSide });
const papers = posts.map((p, i) => {
  const geo = new T.PlaneGeometry(PW, PH, 14, 18), g = new T.Group(), m = new T.Mesh(geo, new T.MeshStandardMaterial({ roughness: .72, envMapIntensity: .6 })), b = new T.Mesh(geo, backM);
  m.castShadow = m.receiveShadow = true; m.material.shadowSide = T.DoubleSide; g.add(m, b); scene.add(g);
  return { i, g, geo, rest: geo.attributes.position.array.slice(), p: [6, 5 + i, 2], v: [0, 0, 0], r: [0, 0, 2], rv: [0, 0, 0], bend: 0, bv: 0, mess: [Math.sin(i * 7.3) * .3, Math.cos(i * 5.1) * .18, Math.sin(i * 3.7) * .17], fly: 0 };
});
let order = papers.map(p => p.i), px = 0, py = 0, drag = null, time = 0, far = 1;
function mark() { const k = order[0]; stage.href = posts[k].href; stage.setAttribute('aria-label', 'Read: ' + posts[k].title); rows.forEach((a, j) => a.classList.toggle('on', j === k)); }
function pick(i) { if (order[0] === i) return; order = [i, ...order.filter(x => x !== i)]; const p = papers[i]; p.v[2] += 9; p.v[0] += 5; p.bv += 7; mark(); if (reduce) still(); }
function flick(dir, vy = 0) { const p = papers[order[0]]; order = [...order.slice(1), order[0]]; p.fly = .42; p.v = [dir * 15, 3 + vy, 7]; p.rv = [2, dir * 3, -dir * 7]; p.bv = dir * 12; mark(); if (reduce) { p.fly = 0; still(); } }
rows.forEach((a, i) => { for (const n of ['pointerenter', 'focus']) a.addEventListener(n, () => pick(i)); });

const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
stage.addEventListener('dragstart', e => e.preventDefault());
stage.addEventListener('pointerdown', e => { const [x, y] = at(e); drag = { x, y, dx: 0, dy: 0, vx: 0, lx: x, t: performance.now(), moved: false }; });
addEventListener('pointermove', e => { if (!drag) { if (e.pointerType === 'mouse' && stage.matches(':hover')) [px, py] = at(e); return; } const [x, y] = at(e); drag.vx = drag.vx * .6 + (x - drag.lx) * .4; drag.lx = x; drag.dx = x - drag.x; drag.dy = y - drag.y; if (Math.abs(drag.dx) > .04 || Math.abs(drag.dy) > .04) drag.moved = true; });
let block = false;
addEventListener('pointerup', () => { if (!drag) return; block = drag.moved; if (Math.abs(drag.dx) > .28 || Math.abs(drag.vx) > .05) flick(Math.sign(drag.dx || drag.vx), drag.dy * 5); drag = null; setTimeout(() => (block = false), 60); });
addEventListener('pointercancel', () => { if (drag && Math.abs(drag.dx) > .28) flick(Math.sign(drag.dx)); drag = null; });
stage.addEventListener('click', e => { if (block) e.preventDefault(); });
stage.addEventListener('pointerleave', () => { px = py = 0; });
stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); flick(e.key === 'ArrowRight' ? 1 : -1); } });

const nrm = new T.Vector3();
function curl(p) { /* bend the sheet along its width, like real newsprint */
  const a = p.geo.attributes.position, n = p.geo.attributes.normal, k = Math.max(-.55, Math.min(.55, p.bend)), R = p.rest;
  for (let i = 0; i < a.count; i++) { const x = R[i * 3], y = R[i * 3 + 1], u = x * .8 + y * .35; a.setXYZ(i, x * (1 - k * k * .12), y, k * u * u * .5); nrm.set(-k * u * .8, -k * u * .35, 1).normalize(); n.setXYZ(i, nrm.x, nrm.y, nrm.z); }
  a.needsUpdate = n.needsUpdate = true;
}
function tick(dt) {
  time += dt;
  order.forEach((id, d) => {
    const p = papers[id], top = d === 0; let t, r;
    if (top) { t = [px * .12, .02 + Math.sin(time * 1.2) * .04, 1.15]; r = [-py * .16, px * .3, -.035 + Math.sin(time * .9) * .012]; if (drag) { t[0] += drag.dx * 2.6 * far; t[1] += drag.dy * 2; r[2] -= drag.dx * .35; r[1] += drag.dx * .5; } }
    else { const s = d % 2 ? 1 : -1, k = Math.min(1, d / 3); t = [p.mess[0] + s * (.32 + .17 * d) * far, p.mess[1] - .05 * d, .55 - d * .24]; r = [0, 0, p.mess[2] - s * .07 * d * k]; }
    if (p.fly > 0) { p.fly -= dt; p.v[1] -= 16 * dt; for (let a = 0; a < 3; a++) { p.p[a] += p.v[a] * dt; p.r[a] += p.rv[a] * dt; } if (p.fly <= 0) for (let a = 0; a < 3; a++) p.r[a] = Math.atan2(Math.sin(p.r[a]), Math.cos(p.r[a])); }
    else { const K = top ? 105 : 62, c = top ? 12 : 10, h = dt / 2; for (let q = 0; q < 2; q++) for (let a = 0; a < 3; a++) { p.v[a] += ((t[a] - p.p[a]) * K - p.v[a] * c) * h; p.p[a] += p.v[a] * h; p.rv[a] += ((r[a] - p.r[a]) * K - p.rv[a] * c) * h; p.r[a] += p.rv[a] * h; } }
    const rest = top ? .06 + Math.sin(time * 1.7) * .02 : .02; p.bv += ((rest - p.v[0] * .05 + p.v[2] * .02 - p.bend) * 150 - p.bv * 9) * dt; p.bend += p.bv * dt; curl(p);
    p.g.position.set(...p.p); p.g.rotation.set(...p.r);
  });
  renderer.render(scene, cam);
}
function still() { const f = renderer.render; renderer.render = () => {}; for (let i = 0; i < 180; i++) tick(1 / 60); renderer.render = f; tick(.001); }
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; far = Math.max(.35, Math.min(1, cam.aspect * .95)); cam.position.set(0, 0, 12.6 / Math.min(1, cam.aspect * 1.1)); cam.lookAt(0, -.05, 0); cam.position.y -= .28; ; cam.updateProjectionMatrix(); }
await Promise.race([Promise.all(['400 40px Anton', '700 30px Archivo'].map(f => document.fonts.load(f, 'Aa'))), new Promise(r => setTimeout(r, 2500))]);
papers.forEach((p, i) => { p.g.children[0].material.map = page(posts[i], i); });
size(); mark(); if (reduce) still(); else tick(.001);
new ResizeObserver(() => { size(); if (reduce) still(); }).observe(stage);
play(canvas, renderer, tick);
