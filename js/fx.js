/* Visual effects layer: aurora background, scroll progress, cursor glow, 3D card tilt, page transitions.
   Purely decorative; everything is skipped for reduced-motion users and touch screens where it doesn't fit. */
'use strict';
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* aurora blobs behind every page */
  const au = document.createElement('div'); au.id = 'aurora'; au.setAttribute('aria-hidden', 'true'); au.innerHTML = '<i></i><i></i><i></i>';
  document.body.prepend(au);

  /* scroll progress bar */
  const bar = document.createElement('div'); bar.id = 'sprog'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  let ticking = false;
  const prog = () => { ticking = false; const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(prog); } }, { passive: true });

  /* page transition after each route change (app.js renders first; this listener runs after it) */
  const view = document.getElementById('view');
  const animate = () => { if (reduce || !view) return; view.classList.remove('pg-in'); void view.offsetWidth; view.classList.add('pg-in'); requestAnimationFrame(prog); };
  addEventListener('hashchange', () => requestAnimationFrame(animate));
  animate();

  if (reduce || !finePointer) return;

  /* soft light that follows the cursor (eased) */
  const glow = document.createElement('div'); glow.id = 'cglow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
  let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty, running = false;
  const loop = () => { x += (tx - x) * 0.14; y += (ty - y) * 0.14; glow.style.transform = `translate3d(${x}px,${y}px,0)`; if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) requestAnimationFrame(loop); else running = false; };
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; glow.style.opacity = '1'; if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });
  document.addEventListener('pointerleave', () => { glow.style.opacity = '0'; });

  /* 3D tilt on cards */
  const SEL = '.tcard,.pcard,.bt,.fcard,.cat-tile,.how-s';
  let cur = null;
  const clear = () => { if (cur) { cur.classList.remove('tilting'); cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); cur = null; } };
  addEventListener('pointermove', e => {
    const el = e.target.closest ? e.target.closest(SEL) : null;
    if (el !== cur) clear();
    if (!el) return;
    cur = el; const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    const max = r.width > 400 ? 4 : 8; /* big cards tilt less */
    el.style.setProperty('--rx', (-py * max).toFixed(2) + 'deg'); el.style.setProperty('--ry', (px * max).toFixed(2) + 'deg');
    el.classList.add('tilting');
  }, { passive: true });
  addEventListener('hashchange', clear);
  document.addEventListener('pointerleave', clear);
})();
