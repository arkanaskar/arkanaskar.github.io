/* Homepage. Each scene loads only when it is about to be seen. */
import { near } from './run.js';
const el = id => document.getElementById(id);
const fail = e => { console.error(e); document.documentElement.classList.add('no3d'); };
import('./delta.js').then(m => { m.delta(el('dawn'), 'dawn'); near(el('tiger'), () => m.delta(el('tiger'), 'tiger')); }).catch(fail);
near(el('papers'), () => import('./papers.js').catch(e => { console.error(e); el('papers').hidden = true; }));
