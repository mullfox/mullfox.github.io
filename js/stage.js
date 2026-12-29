// Puts the live Mull on a page. The page already holds a still drawing of him; the live one takes its place when the
// script runs, and only moves while he is on screen. With reduced motion the still stays and nothing runs.
import { Mull, mount } from './mull.js';

const live = new Set();
let raf = 0, last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - (last || t)) / 1000);
  last = t;
  live.forEach((s) => { s.fox.step(dt); s.paint(s.fox.pose()); });
  raf = live.size ? requestAnimationFrame(frame) : 0;
  if (!raf) last = 0;
}
const wake = () => { if (!raf && live.size) { last = 0; raf = requestAnimationFrame(frame); } };

export function stage(el, { dark = false, pal, reduced = false, mood = 'smile', viewBox = '-110 40 540 590' } = {}) {
  const fox = new Mull({ mood, seed: 1 + Math.floor(Math.random() * 9999) });
  if (reduced) return { fox, el };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', viewBox); svg.setAttribute('aria-hidden', 'true');
  const s = { fox, el, paint: mount(svg, { dark, pal }) };
  fox.step(0.02);
  s.paint(fox.pose());
  el.querySelector('.still')?.replaceWith(svg);
  new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) live.add(s); else live.delete(s); wake(); }), { rootMargin: '60px' }).observe(el);
  return s;
}

/** Asleep on the studio's name in every footer; he opens his eyes if you come near, then dozes off again. */
export function footFox(el, { reduced, fine }) {
  const { fox } = stage(el, { dark: true, reduced, mood: 'sleepy', viewBox: '-110 90 540 540' });
  if (reduced || !fine) return;
  el.addEventListener('pointerenter', () => fox.clear().mood('curious').earFlick(1));
  el.addEventListener('pointerleave', () => fox.after(1.4, () => fox.mood('neutral', { topL: -0.2, topR: -0.2 })).after(2.6, () => fox.mood('sleepy')));
}
