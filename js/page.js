// The inner pages (support, press kit, privacy): the glass header, the menu sheet, entrances and the footer.
import { animate, stagger, utils, createAnimatable } from './vendor/anime.esm.min.js';

window.__mullfox = true;
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const head = $('.site-head');
const main = $('main');
const sheet = $('#menu');
const menuBtn = $('.menu-btn');
function setMenu(open) {
  sheet.dataset.open = open ? 'on' : 'off';
  menuBtn.setAttribute('aria-expanded', String(open));
  root.style.overflow = open ? 'hidden' : '';
  if (open) {
    $('.sheet-close').focus();
    if (!reduced) animate($$('nav a', sheet), { y: [48, 0], opacity: [0, 1], duration: 700, delay: stagger(55, { start: 80 }), ease: 'outExpo' });
  } else menuBtn.focus();
}
menuBtn.addEventListener('click', () => setMenu(true));
$('.sheet-close').addEventListener('click', () => setMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.dataset.open === 'on') setMenu(false); });

if (!reduced) {
  const intro = $$('.page [data-rise]');
  animate(intro, { opacity: [0, 1], y: [26, 0], duration: 1000, delay: stagger(90, { start: 80 }), ease: 'outExpo' });
  $$('[data-reveal]').forEach((block) => {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      block.classList.add('is-in');
      const kids = [...block.children];
      utils.set(kids, { opacity: 0 });
      animate(kids, { opacity: [0, 1], y: [24, 0], duration: 900, delay: stagger(70), ease: 'outExpo' });
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(block);
  });
}

const footMark = $('.foot-mark');
const footAnim = reduced ? null : createAnimatable(footMark, { scale: 700, y: 700, opacity: 700, ease: 'outQuart' });
let lastY = scrollY;
let queued = false;
function frame() {
  queued = false;
  const y = scrollY;
  head.dataset.glass = y > 24 ? 'on' : 'off';
  head.dataset.tone = main.getBoundingClientRect().bottom <= 38 ? 'dark' : 'light';
  const dy = y - lastY;
  if (sheet.dataset.open !== 'on' && !head.contains(document.activeElement)) {
    if (y > innerHeight * 0.6 && dy > 6) head.dataset.hidden = 'on';
    else if (dy < -6 || y < innerHeight * 0.3) head.dataset.hidden = 'off';
  }
  lastY = y;
  if (footAnim) {
    const p = Math.min(1, Math.max(0, (innerHeight - main.getBoundingClientRect().bottom) / $('.site-foot').offsetHeight));
    footAnim.scale(0.9 + 0.1 * p); footAnim.y(60 * (1 - p)); footAnim.opacity(0.35 + 0.65 * p);
  }
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', frame);
frame();
