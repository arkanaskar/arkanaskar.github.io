import './tilt.js';
import { near } from './kit.js';

const fail = e => { console.error(e); document.documentElement.classList.add('no3d'); };
import('./hero.js').then(m => { window.hero3d = m.test; return m.start(); }).catch(fail);
near(document.getElementById('pile'), () => import('./pile.js').catch(console.error));
near(document.getElementById('bowl'), () => import('./bowl.js').catch(console.error));
near(document.getElementById('papers'), () => import('./papers.js').catch(e => { console.error(e); document.getElementById('papers').hidden = true; }));
