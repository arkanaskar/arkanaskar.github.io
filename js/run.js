/* When to load a scene, and when to let it rest. */
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = Math.min(innerWidth, innerHeight) < 560;

/* ---- run a scene only while it is on screen, and lower the resolution on slow devices ---- */
export function play(canvas, renderer, tick) {
  let raf = 0, last = 0, seen = false, slow = 0, n = 0;
  const go = () => { if (!raf && seen && !document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function frame(t) {
    raf = 0;
    const real = t - last; last = t;
    if (real < 200) { slow += real; if (++n === 50) { if (slow / n > 27 && renderer.getPixelRatio() > .8) { renderer.setPixelRatio(renderer.getPixelRatio() * .75); } slow = n = 0; } }
    tick(Math.min(.04, real / 1000));
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '80px' }).observe(canvas);
  document.addEventListener('visibilitychange', go);
}

export function near(el, start) {
  const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '700px' });
  o.observe(el);
}
