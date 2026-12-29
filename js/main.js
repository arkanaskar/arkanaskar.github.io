/* Homepage. Each scene loads only when it is about to be seen. */
import { near } from './kit.js';
const fail = e => { console.error(e); document.documentElement.classList.add('no3d'); };
import('./land.js').then(m => { m.land(document.getElementById('foot'), 'foot'); near(document.getElementById('summit'), () => m.land(document.getElementById('summit'), 'top')); }).catch(fail);
near(document.getElementById('papers'), () => import('./papers.js').catch(e => { console.error(e); document.getElementById('papers').hidden = true; }));
