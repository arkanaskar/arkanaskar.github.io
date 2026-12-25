/* Photos and cards lean towards the pointer and catch the light. */
import { reduce } from './kit.js';
if (!reduce && matchMedia('(hover:hover)').matches) {
  for (const el of document.querySelectorAll('figure,.mini,.love,.nobody,.ev,.brain')) {
    if (el.parentElement.closest('.t3')) continue;
    el.classList.add('t3');
    const shine = document.createElement('i'); shine.className = 'shine'; shine.setAttribute('aria-hidden', 'true'); el.append(shine);
    let raf = 0, x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, on = 0, last = 0;
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
    const run = t => {
      const dt = Math.min(.03, (t - last) / 1000); last = t;
      vx += ((tx - x) * 170 - vx * 11) * dt; vy += ((ty - y) * 170 - vy * 11) * dt; x += vx * dt; y += vy * dt;
      el.style.setProperty('--ry', (x * 13).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 13).toFixed(2) + 'deg');
      el.style.setProperty('--sx', 50 + x * 90 + '%'); el.style.setProperty('--sy', 50 + y * 90 + '%'); el.style.setProperty('--px', (10 - x * 16).toFixed(1) + 'px'); el.style.setProperty('--py', (10 - y * 16).toFixed(1) + 'px');
      raf = on || Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) > .004 ? requestAnimationFrame(run) : 0;
    };
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; on = 1; el.classList.add('hot'); go(); });
    el.addEventListener('pointerleave', () => { tx = ty = on = 0; el.classList.remove('hot'); go(); });
  }
}
