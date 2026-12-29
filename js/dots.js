/* 463 stories, one dot each. Grey: the editor already had them. Violet: the checker had to add them.
   The dots float like something resting on water. Take the checker away and the violet ones pour out. */
const stage = document.getElementById('stories'), btn = document.getElementById('fire'), said = document.getElementById('said'), canvas = document.createElement('canvas'), g = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, HAD = 374, ALL = 463;
canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas); stage.classList.add('live'); btn.hidden = false;
let W, H, cols, rows, u, R, tall, dots = [], away = false, t = 0, mx = -1e4, my = -1e4, rings = [], raf = 0, seen = false, last = 0;
/* wide: 34 grey columns then 8 violet. Phones: 17 grey rows with 4 violet rows on top. */
function lay() {
  const w = stage.clientWidth; if (!w || w === W) return; W = w; tall = w < 640; cols = tall ? 22 : 43; rows = tall ? 22 : 11; u = W / cols; H = Math.round(u * (rows + (tall ? .3 : 1.4))); R = u * .33;
  const q = Math.min(devicePixelRatio || 1, 2); canvas.width = W * q; canvas.height = H * q; canvas.style.height = stage.style.height = H + 'px'; g.setTransform(q, 0, 0, q, 0, 0);
  dots = Array.from({ length: ALL }, (_, i) => { const c = tall ? i % cols : Math.floor(i / rows), r = tall ? Math.floor(i / cols) : i % rows, x = (c + .5) * u, y = (rows - r - .5) * u + (tall ? 0 : u * .7), o = dots[i]; return { x, y, px: o ? x : x, py: y, vx: 0, vy: 0, v: i >= HAD, gone: i >= HAD && away ? 1 : 0, wait: 0, s: 1 }; });
}
function step(dt) {
  t += dt; rings = rings.filter(r => t - r.t < 2.4);
  for (const d of dots) {
    if (d.v && away) { if (d.wait > 0) { d.wait -= dt; continue; } d.vy += 1500 * dt; d.vx *= 1 - .6 * dt; d.px += d.vx * dt; d.py += d.vy * dt; if (d.py > H + 60) d.gone = 1; continue; }
    if (d.wait > 0) { d.wait -= dt; continue; } d.gone = 0;
    let tx = d.x, ty = d.y + Math.sin(t * 1.1 + d.x * .011 + d.y * .006) * u * .075; const ax = d.px - mx, ay = d.py - my, a = Math.hypot(ax, ay) + .01, push = Math.exp(-a * a / (u * u * 5)) * u * .75; tx += ax / a * push; ty += ay / a * push;
    let s = 1 + Math.sin(t * .9 - d.x * .012 + d.y * .01) * .07;
    for (const r of rings) { const bx = d.x - r.x, by = d.y - r.y, b = Math.hypot(bx, by) + .01, e = (b - (t - r.t) * u * 15) / (u * 1.7), k = Math.exp(-e * e) * Math.exp(-(t - r.t) * 1.3); tx += bx / b * k * u * .55; ty += by / b * k * u * .55; s += k * .3; }
    d.vx += ((tx - d.px) * 90 - d.vx * 11) * dt; d.vy += ((ty - d.py) * 90 - d.vy * 11) * dt; d.px += d.vx * dt; d.py += d.vy * dt; d.s = s;
  }
}
function draw() {
  g.clearRect(0, 0, W, H);
  if (away) { g.strokeStyle = 'rgba(195,184,226,.5)'; g.lineWidth = 1.2; g.beginPath(); for (const d of dots) if (d.v) { g.moveTo(d.x + R * .8, d.y); g.arc(d.x, d.y, R * .8, 0, 7); } g.stroke(); }
  for (const v of [false, true]) { g.fillStyle = v ? '#b7a4ee' : '#8b8a96'; g.beginPath(); for (const d of dots) if (d.v === v && !d.gone) { const sp = v && away ? Math.min(1.1, Math.abs(d.vy) / 900) : 0, rx = R * d.s * (1 - sp * .28), ry = R * d.s * (1 + sp); g.moveTo(d.px + rx, d.py); g.ellipse(d.px, d.py, rx, ry, 0, 0, 6.2832); } g.fill(); }
}
function toggle() {
  away = !away; btn.textContent = away ? 'Bring the checker back' : 'Take the checker away'; btn.setAttribute('aria-pressed', away); said.textContent = said.dataset[away ? 'gone' : 'here'];
  for (const d of dots) if (d.v) { const low = (H - d.y) / H; if (away) { d.wait = low * .55 + Math.random() * .16; d.vx = (Math.random() - .5) * 60; d.vy = 0; } else { d.px = d.x; d.py = -u * 2; d.vx = d.vy = 0; d.gone = 1; d.wait = low * .1 + (1 - d.y / H) * .4 + Math.random() * .12; } }
  if (still) { for (let i = 0; i < 400; i++) step(1 / 60); draw(); }
}
btn.addEventListener('click', toggle);
if (!still) { const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') [mx, my] = at(e); }); stage.addEventListener('pointerleave', () => (mx = my = -1e4)); stage.addEventListener('pointerdown', e => { const [x, y] = at(e); rings.push({ x, y, t }); }); }
function frame(n) { raf = 0; let d = Math.min(.05, (n - last) / 1000); last = n; while (d > 0) { step(Math.min(d, 1 / 60)); d -= 1 / 60; } draw(); go(); }
function go() { if (!raf && seen && !still && !document.hidden) raf = requestAnimationFrame(frame); }
lay(); draw(); new ResizeObserver(() => { lay(); draw(); }).observe(stage);
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; last = performance.now(); go(); }).observe(stage); document.addEventListener('visibilitychange', () => { last = performance.now(); go(); });
