/* Homepage: the river behind everything, the newspapers, and how things move. */
import { near, reduce } from './run.js';
const el = id => document.getElementById(id), root = document.documentElement, all = q => document.querySelectorAll(q);
import('./river.js').then(m => m.river(el('river'), document.querySelector('.hero'), el('talk'))).catch(e => { console.error(e); root.classList.add('no3d'); root.classList.remove('early'); });
near(el('papers'), () => import('./papers.js').catch(e => { console.error(e); el('papers').hidden = true; }));

if (!reduce) {
  /* things rise into place the first time you reach them */
  const seen = new IntersectionObserver(l => { let n = 0; for (const e of l) if (e.isIntersecting) { e.target.style.setProperty('--late', n++ * .07 + 's'); e.target.classList.add('come'); e.target.classList.remove('wait'); seen.unobserve(e.target); setTimeout(() => e.target.classList.remove('come'), 2200); } }, { rootMargin: '0px 0px -6% 0px' });
  all('section h2, section .lead, .say, .tile, .rows li, .press a, .close .wrap > :not(.foot)').forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('wait'); seen.observe(x); } });
  /* light follows the pointer across a tile, and buttons lean towards it */
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const tile = e.target.closest?.('.tile'), btn = e.target.closest?.('.btn');
    if (tile) { const b = tile.getBoundingClientRect(); tile.style.setProperty('--x', e.clientX - b.left + 'px'); tile.style.setProperty('--y', e.clientY - b.top + 'px'); }
    if (btn) { const b = btn.getBoundingClientRect(); btn.style.setProperty('--mx', (e.clientX - b.left - b.width / 2) * .16 + 'px'); btn.style.setProperty('--my', (e.clientY - b.top - b.height / 2) * .28 + 'px'); }
  }, { passive: true });
}
