// The inner pages (support, press kit, privacy): the glass header, the menu sheet, Mull on his hill, the page's index,
// entrances and the footer.
import { animate, stagger, utils, createAnimatable } from './vendor/anime.esm.min.js';
import { stage, footFox } from './stage.js';

window.__mullfox = true;
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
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
  const intro = $$('[data-rise]');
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

// Mull on his hill at the top of the page, in the mood the page names.
const band = $('.band');
const night = root.dataset.sky === 'night';
{
  const el = $('[data-mull]', band);
  const { fox } = stage(el, { dark: night, pal: night ? undefined : { star: '#DE9A22' }, reduced, mood: el.dataset.mull });
  if (!reduced && fine) {
    band.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      fox.lookAt([(e.clientX - (r.left + r.width * 0.7)) / (innerWidth * 0.5), (e.clientY - (r.top + r.height * 0.42)) / (innerHeight * 0.5)]);
    });
    band.addEventListener('pointerleave', () => fox.lookAt(null));
  }
}

// "On this page": built from the headings, so a new section lists itself.
const index = $('[data-index]');
const marks = [];
if (index) {
  const ul = document.createElement('ul');
  $$('.page h2').forEach((h) => {
    h.id ||= h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = '#' + h.id; a.textContent = h.textContent.replace(/"/g, '');
    li.append(a); ul.append(li); marks.push([h, a]);
  });
  index.append(ul); index.hidden = false;
}
function markIndex() {
  let on = 0;
  marks.forEach(([h], i) => { if (h.getBoundingClientRect().top < innerHeight * 0.35) on = i; });
  if (innerHeight - main.getBoundingClientRect().bottom > -4) on = marks.length - 1;
  marks.forEach(([, a], i) => { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}

footFox($('[data-mull-foot]'), { reduced, fine });
const footMark = $('.foot-name');
const footAnim = reduced ? null : createAnimatable(footMark, { scale: 700, y: 700, opacity: 700, ease: 'outQuart' });
let lastY = scrollY;
let queued = false;
function frame() {
  queued = false;
  const y = scrollY;
  head.dataset.glass = y > 24 ? 'on' : 'off';
  head.dataset.tone = main.getBoundingClientRect().bottom <= 38 || (night && band.getBoundingClientRect().bottom > 38) ? 'dark' : 'light';
  if (marks.length) markIndex();
  const dy = y - lastY;
  if (sheet.dataset.open !== 'on' && !head.contains(document.activeElement)) {
    if (y > innerHeight * 0.6 && dy > 6) head.dataset.hidden = 'on';
    else if (dy < -6 || y < innerHeight * 0.3) head.dataset.hidden = 'off';
  }
  lastY = y;
  if (footAnim) {
    const p = Math.min(1, Math.max(0, (innerHeight - main.getBoundingClientRect().bottom) / $('.site-foot').offsetHeight));
    footAnim.scale(0.9 + 0.1 * p); footAnim.y(24 * (1 - p)); footAnim.opacity(0.35 + 0.65 * p);
  }
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', frame);
frame();
