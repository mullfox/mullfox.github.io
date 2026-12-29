// Motion and interaction for mullfox.com. anime.js v5 (MIT) is vendored in js/vendor: nothing loads from elsewhere.
// Native scrolling is never taken over: scroll-linked moves read the scroll position and are smoothed by
// anime's onScroll `sync`, so the page stays as fast and predictable as any plain page.

import { animate, createTimeline, stagger, onScroll, svg, utils, createAnimatable, splitText, scrambleText } from './vendor/anime.esm.min.js';
import { initPuzzle, drawBoard } from './puzzle.js';
import { stage } from './stage.js';

window.__mullfox = true;
const A = { animate, stagger, utils };
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const wide = matchMedia('(min-width: 1000px) and (min-height: 720px)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/** A scroll-linked progress 0..1 between two thresholds ("viewport target"), smoothed, handed to render. */
function scrub(target, render, { enter = 'bottom top', leave = 'top bottom', sync = 0.2 } = {}) {
  const o = { p: 0 };
  render(0);
  return animate(o, {
    p: [0, 1], duration: 1000, ease: 'linear',
    autoplay: onScroll({ target, enter, leave, sync }),
    onUpdate: () => render(o.p),
  });
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Runs once when the element comes into view. */
function onceInView(el, fn, margin = '0px 0px -12% 0px') {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { io.disconnect(); fn(); } });
  }, { rootMargin: margin, threshold: 0.01 });
  io.observe(el);
}
/** Calls fn(true/false) as the element enters and leaves the screen (to pause loops off screen). */
function whileInView(el, fn) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => fn(e.isIntersecting)), { threshold: 0 });
  io.observe(el);
}

/* ---------------- Header: glass after the first screen, the ink of what is beneath, out of the way on the way down ---------------- */

const head = $('.site-head');
const main = $('main');
const zones = $$('main [data-head]');
let lastY = scrollY;
function toneAt(y) {
  if (main.getBoundingClientRect().bottom <= y) return 'dark';
  for (let i = zones.length - 1; i >= 0; i--) {
    const r = zones[i].getBoundingClientRect();
    if (r.top <= y && r.bottom > y) return zones[i].dataset.head;
  }
  return 'light';
}

/* ---------------- Menu sheet (phones) ---------------- */

const sheet = $('#menu');
const menuBtn = $('.menu-btn');
function setMenu(open) {
  sheet.dataset.open = open ? 'on' : 'off';
  menuBtn.setAttribute('aria-expanded', String(open));
  root.style.overflow = open ? 'hidden' : '';
  if (open) {
    $('.sheet-close').focus();
    if (!reduced) animate($$('nav a', sheet), { y: [48, 0], opacity: [0, 1], duration: 700, delay: stagger(55, { start: 80 }), ease: 'outExpo' });
  } else {
    menuBtn.focus();
  }
}
menuBtn.addEventListener('click', () => setMenu(true));
$('.sheet-close').addEventListener('click', () => setMenu(false));
$$('nav a', sheet).forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.dataset.open === 'on') setMenu(false); });

/* ---------------- Hero ---------------- */

const hero = $('.hero');
const heroInner = $('.hero-inner');
const night = root.dataset.sky === 'night';
hero.dataset.head = night ? 'dark' : 'light';
const mullEl = $('[data-mull]');
// By day the star needs a deeper gold to stand clear of the sun.
const mull = stage(mullEl, { dark: night, pal: night ? undefined : { star: '#DE9A22' }, reduced, mood: 'smile' });

if (!reduced) {
  // The day begins: the disc rises, the hills settle in one behind the other, the words arrive.
  const tl = createTimeline({ defaults: { ease: 'outExpo' } });
  tl.add($('.disc'), { y: ['46%', '0%'], opacity: [0, 1], duration: 2200 }, 60)
    .add($$('.world .l-far, .world .l-mid, .world .l-near'), { y: (_, i) => [90 + i * 46, 0], duration: 1700, delay: stagger(90) }, 60)
    .add($('.world .l-clouds'), { opacity: [0, 1], duration: 1600, ease: 'linear' }, 400)
    .add($$('.hero .line > span'), { y: ['105%', '0%'], duration: 1100, delay: stagger(110) }, 220)
    .add($$('.hero [data-rise]'), { opacity: [0, 1], y: [22, 0], duration: 1000, delay: stagger(90) }, 620);
  mull.fox.set({ star: 0 });
  mull.fox.v.star = 0;
  mull.fox.after(1.1, () => mull.fox.mullOver());
  mullEl.addEventListener('click', () => { if (!mull.fox.acting) mull.fox.hop().after(0.55, () => mull.fox.mullOver({ quick: true })); });
}

// He watches the pointer; the hills answer it by their distance.
if (fine && !reduced) {
  const movers = [['.disc', 5], ['.l-far', 9], ['.l-mid', 16], ['.l-near', 26]].map(([sel, d]) => [createAnimatable($(sel, heroInner), { x: 1300, ease: 'outQuart' }), d]);
  hero.addEventListener('pointermove', (e) => {
    const r = mullEl.getBoundingClientRect();
    mull.fox.lookAt([(e.clientX - (r.left + r.width * 0.7)) / (innerWidth * 0.5), (e.clientY - (r.top + r.height * 0.42)) / (innerHeight * 0.5)]);
    movers.forEach(([a, d]) => a.x((0.5 - e.clientX / innerWidth) * d));
  });
  hero.addEventListener('pointerleave', () => { mull.fox.lookAt(null); movers.forEach(([a]) => a.x(0)); });
}

// The hero stays put on wide screens while Ember slides over it: it drifts up and dusk falls on it.
if (wide && !reduced) {
  const dim = $('.hero-dim');
  scrub($('.ember'), (p) => {
    heroInner.style.transform = `translateY(${-9 * p}%)`;
    dim.style.opacity = String(0.6 * p);
  }, { enter: 'bottom top', leave: 'top top', sync: 0.25 });
}

/* ---------------- Codename Ember: a village on its festival night, and a sickle's cut across the sky ---------------- */

const ember = $('.ember');
const sceneSvg = $('.scene-svg', ember);
const slashPaths = $$('.slash path', ember);
const sparkRects = $$('.spark-g rect', ember);
const emberWords = $$('.ember h2 .w > span');

// On narrow screens the scene frames the temple and the road in, not the grove the words sit on.
const narrow = matchMedia('(max-width: 999px)');
const fitScene = () => sceneSvg.setAttribute('viewBox', narrow.matches ? '540 40 900 860' : '0 0 1440 900');
fitScene();
narrow.addEventListener('change', fitScene);

const loops = [];
if (!reduced) {
  const drawn = svg.createDrawable(slashPaths);
  utils.set(drawn, { draw: '0 0' });
  utils.set(sparkRects, { opacity: 0 });
  utils.set(emberWords, { y: '105%' });
  onceInView(ember, () => {
    const tl = createTimeline({ defaults: { ease: 'outExpo' } });
    tl.add(drawn[0], { draw: ['0 0', '0 1'], duration: 950, ease: 'inOutQuart' }, 0)
      .add(drawn[1], { draw: ['0 0', '0 1'], duration: 800, ease: 'inOutQuart' }, 120)
      .add(sparkRects, {
        opacity: [0, 1, 0.85], x: () => [utils.random(-60, -10), 0], y: () => [utils.random(-50, -10), 0],
        duration: () => utils.random(700, 1200), delay: stagger(45),
      }, 560)
      .add(emberWords, { y: ['105%', '0%'], duration: 1100, delay: stagger(120) }, 200)
      .add($('[data-scramble]'), { innerHTML: scrambleText({ chars: 'A-Z', revealRate: 14, settleDuration: 500 }) }, 700);
  }, '0px 0px -30% 0px');

  // Depth: the hills, the village and the near grove move at their own speeds as the section passes.
  const layers = [['.l-far', 10], ['.l-mid', 22], ['.l-near', 52], ['.slash', 34], ['.spark-g', 34]].map(([sel, d]) => [$(sel, ember), d]);
  scrub(ember, (p) => {
    for (const [el, d] of layers) el.style.transform = `translateY(${lerp(d, -d, p).toFixed(1)}px)`;
  }, { sync: 0.18 });

  // The festival, alive: lamps that flicker, fires that breathe, smoke that climbs and thins.
  loops.push(animate($$('.lamp', ember), {
    opacity: () => [utils.random(0.35, 0.7, 2), 1], duration: () => utils.random(500, 1500),
    delay: () => utils.random(0, 1200), alternate: true, loop: true, ease: 'inOutSine', autoplay: false,
  }));
  loops.push(animate($$('.ek-star', ember), {
    opacity: () => [utils.random(0.2, 0.5, 2), 1], duration: () => utils.random(1600, 3600),
    delay: () => utils.random(0, 2000), alternate: true, loop: true, ease: 'inOutSine', autoplay: false,
  }));
  loops.push(animate($$('.fire-glow', ember), {
    scale: () => [utils.random(0.95, 0.98, 2), utils.random(1.02, 1.06, 2)], opacity: [0.85, 1],
    duration: () => utils.random(220, 520), alternate: true, loop: true, ease: 'inOutSine', autoplay: false,
  }));
  loops.push(animate($$('.flame', ember), {
    scaleY: () => [utils.random(0.85, 0.95, 2), utils.random(1.05, 1.2, 2)], scaleX: [1, 0.92],
    duration: () => utils.random(160, 360), alternate: true, loop: true, ease: 'inOutSine', autoplay: false,
  }));
  loops.push(animate($$('.smoke', ember), {
    y: [0, -70], opacity: [0, 0.3, 0], scaleX: [0.8, 1.4],
    duration: 7200, delay: stagger(1200), loop: true, ease: 'linear', autoplay: false,
  }));
}

// Embers from the fires in the square: warm points rising on a canvas, only while the section is on screen.
(function embers() {
  const canvas = $('.embers', ember);
  const ctx = canvas.getContext('2d');
  const sources = $$('.fire-pt', ember);
  let w = 0, h = 0, raf = 0, last = 0, parts = [], origin = [];
  const where = () => {
    const box = canvas.getBoundingClientRect();
    origin = sources.map((el) => { const r = el.getBoundingClientRect(); return [r.left - box.left, r.top - box.top]; });
  };
  const spawn = (p, aged) => {
    const [fx, fy] = origin[Math.floor(Math.random() * origin.length)] || [w * 0.7, h * 0.7];
    p.x = fx + (Math.random() - 0.5) * 10;
    p.y = fy;
    p.r = 0.6 + Math.random() * 1.6;
    p.vy = 16 + Math.random() * 44;
    p.vx = -8 + Math.random() * 14;
    p.max = 2.5 + Math.random() * 5;
    p.life = 0;
    p.ph = Math.random() * 6.283;
    p.hot = Math.random();
    if (aged) { const t = Math.random() * p.max; p.life = t; p.y -= p.vy * t; p.x += p.vx * t; }
    return p;
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    where();
    const n = Math.round(Math.min(70, w / 20));
    parts = Array.from({ length: n }, () => spawn({}, true));
  };
  const draw = (t, dt) => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.life += dt;
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(t / 700 + p.ph) * 12) * dt;
      const k = p.life / p.max;
      if (k >= 1 || p.y < -10) { spawn(p, false); continue; }
      const flicker = 0.6 + 0.4 * Math.sin(t / 110 + p.ph * 7);
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.4)) * (1 - k * 0.5) * flicker;
      ctx.fillStyle = p.hot > 0.7 ? '#FFE2A8' : p.hot > 0.3 ? '#F5A15A' : '#E0662F';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const loop = (t) => {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    where();
    draw(t, dt);
    raf = requestAnimationFrame(loop);
  };
  size();
  addEventListener('resize', () => { size(); if (reduced) draw(0, 0); });
  if (reduced) { draw(0, 0); return; }
  whileInView(ember, (on) => {
    cancelAnimationFrame(raf); last = 0;
    loops.forEach((a) => (on ? a.play() : a.pause()));
    if (on && !document.hidden) raf = requestAnimationFrame(loop);
  });
})();

/* ---------------- Star Battle: the dusk hill, pinned while its features pass ---------------- */

drawBoard($('.sky-board'));
const sb = $('.sb');
const scene = $('[data-scene]');
const starSvg = $('.stars', scene);
(function stars() {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 46; i++) {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', (rnd() * 100).toFixed(1));
    c.setAttribute('cy', (rnd() * 44).toFixed(1));
    c.setAttribute('r', (0.12 + rnd() * 0.22).toFixed(2));
    c.setAttribute('fill', '#FFF5E1');
    starSvg.appendChild(c);
  }
})();

const plates = $$('.plate', scene);
if (!reduced) {
  const twinkle = animate($$('circle', starSvg), {
    opacity: () => [utils.random(0.25, 0.6, 2), 1],
    duration: () => utils.random(1400, 3400),
    delay: () => utils.random(0, 2400),
    loop: true, alternate: true, ease: 'inOutSine', autoplay: false,
  });
  whileInView(scene, (on) => (on ? twinkle.play() : twinkle.pause()));

  plates.forEach((el) => {
    const d = Number(el.dataset.depth);
    animate(el, { y: [d * 34, d * -34], ease: 'linear', autoplay: onScroll({ target: sb, sync: 0.25 }) });
  });

  if (fine) {
    const movers = plates.map((el) => [createAnimatable(el, { x: 1100, ease: 'outQuart' }), Number(el.dataset.depth)]);
    const sky = createAnimatable(starSvg, { x: 1400, y: 1400, ease: 'outQuart' });
    sb.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      movers.forEach(([a, d]) => a.x(-nx * d * 22));
      sky.x(nx * 6); sky.y(ny * 4);
    });
    sb.addEventListener('pointerleave', () => { movers.forEach(([a]) => a.x(0)); sky.x(0); sky.y(0); });
  }

  // Now and then, a shooting star.
  const shoot = $('.shoot', scene);
  let shootTimer = 0;
  const fire = () => {
    shoot.style.left = utils.random(8, 46) + '%';
    shoot.style.top = utils.random(4, 22) + '%';
    animate(shoot, {
      x: [0, 300], y: [0, 98], rotate: [18, 18], opacity: [0, 1, 0], scaleX: [0.3, 1, 0.6],
      duration: 1100, ease: 'inOutSine',
    });
    shootTimer = setTimeout(fire, utils.random(6000, 11000));
  };
  whileInView(scene, (on) => {
    clearTimeout(shootTimer);
    if (on) shootTimer = setTimeout(fire, utils.random(1500, 3500));
  });
}

// Time to the next daily sky (00:00 UTC), shown on the glass chip.
const countdown = $('.countdown', scene);
let tick = 0;
const pad = (n) => String(n).padStart(2, '0');
const updateCountdown = () => {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const left = Math.max(0, Math.floor((next - now.getTime()) / 1000));
  countdown.textContent = `${pad(Math.floor(left / 3600))}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
};
updateCountdown();
whileInView(scene, (on) => {
  clearInterval(tick);
  if (on) { updateCountdown(); tick = setInterval(updateCountdown, 1000); }
});

const feats = $$('.feat');
let shown = null;
function updateFeatures() {
  let active = -1;
  const line = innerHeight * 0.56;
  feats.forEach((f, i) => { if (f.getBoundingClientRect().top < line) active = i; });
  if (active === shown) return;
  shown = active;
  feats.forEach((f, i) => f.classList.toggle('is-on', i === active));
  const key = active >= 0 ? feats[active].dataset.show : '';
  scene.dataset.show = key;
}

/* ---------------- Try one now ---------------- */

initPuzzle($('#puzzle'), A, reduced);
// Mull sits beside the board and follows the game.
{
  const el = $('[data-mull-play]');
  const pal = stage(el, { dark: true, reduced, mood: 'smile' });
  const { fox } = pal;
  let calm = 0;
  const settle = (s) => { const id = ++calm; fox.after(s, () => { if (id === calm && !fox.acting) { fox.mood('smile'); } }); };
  const watch = (cell) => {
    const c = $(`#puzzle [data-i="${cell}"]`), a = el.getBoundingClientRect();
    if (!c) return fox.lookAt(null);
    const b = c.getBoundingClientRect();
    return fox.lookAt([(b.left - a.left - a.width * 0.7) / (innerWidth * 0.42), (b.top - a.top - a.height * 0.4) / (innerHeight * 0.55)]);
  };
  $('#puzzle').addEventListener('board', ({ detail: { type, cell } }) => {
    watch(cell);
    if (type === 'solved') { fox.keepStar = false; fox.mood('aha'); fox.v.star = 0; fox.v.starR = -70; fox.rays().kick({ squash: -9, headY: -160, flick: 9 }).lookAt(null); fox.after(0.9, () => { fox.blink(); fox.after(0.06, () => fox.mood('happy').hop()); }); calm += 1; return; }
    if (type === 'star') { fox.mood('curious').kick({ headY: -50, flick: 3 }); settle(1.6); }
    if (type === 'mark') { fox.mood('smile'); settle(1); }
    if (type === 'wrong') { fox.blink().mood('weigh', { star: 0 }); settle(3); }
    if (type === 'hint') { fox.blink().mood('think', { star: 0 }); settle(2.2); }
    if (type === 'reset') { fox.mood('smile').lookAt(null).earFlick(1); }
  });
}
if (!reduced) {
  $$('.play-back img').forEach((el, i) => {
    animate(el, { y: [40 + i * 18, 0], ease: 'linear', autoplay: onScroll({ target: $('.play'), enter: 'bottom top', leave: 'bottom bottom', sync: 0.25 }) });
  });
}

/* ---------------- Films: the frame opens out to the edges as it arrives ---------------- */

const reelFrame = $('.reel-frame');
const video = $('video', reelFrame);
const reelBtn = $('.reel-ctl');
let userPaused = reduced;
const setPlaying = (play) => {
  if (play) video.play().catch(() => {}); else video.pause();
  reelBtn.textContent = play ? 'Pause' : 'Play';
  reelBtn.setAttribute('aria-pressed', String(!play));
};
if (reduced) { video.removeAttribute('autoplay'); setPlaying(false); }
reelBtn.addEventListener('click', () => { userPaused = !video.paused; setPlaying(video.paused); });
whileInView(reelFrame, (on) => { if (!userPaused) setPlaying(on); });

if (!reduced) {
  const margin = Math.max(20, Math.min(64, innerWidth * 0.04));
  scrub($('.reel'), (p) => {
    const e = 1 - p;
    reelFrame.style.clipPath = `inset(${(e * 6).toFixed(2)}% ${(e * margin).toFixed(1)}px round ${(e * 28).toFixed(1)}px)`;
    video.style.transform = `scale(${(1 + e * 0.12).toFixed(4)})`;
  }, { enter: 'bottom top', leave: 'top top', sync: 0.2 });
}

/* ---------------- Licensing: the answer page slides out from behind the puzzle ---------------- */

const back = $('.sheets .back');
const front = $('.sheets .front');
if (!reduced) {
  scrub($('.sheets'), (p) => {
    const q = 1 - (1 - p) * (1 - p);
    back.style.transform = `translate(${lerp(-56, 0, q)}px, ${lerp(-52, 0, q)}px) rotate(${lerp(0, 3, q)}deg)`;
    front.style.transform = `rotate(${lerp(0, -1.2, q)}deg)`;
  }, { enter: 'bottom top', leave: 'center center', sync: 0.2 });
} else {
  back.style.transform = 'rotate(3deg)';
}

/* ---------------- Entrances: each block's parts in turn, once ---------------- */

const counters = $$('[data-count]');
if (!reduced) counters.forEach((el) => { el.textContent = '0'; });
function countUp(el) {
  const n = Number(el.dataset.count);
  const o = { v: 0 };
  animate(o, { v: n, duration: n > 50 ? 1900 : 1200, ease: 'outExpo', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-GB'); } });
}

if (!reduced) {
  $$('[data-reveal]').forEach((block) => {
    onceInView(block, () => {
      block.classList.add('is-in');
      const kids = [...block.children];
      utils.set(kids, { opacity: 0 });
      animate(kids, { opacity: [0, 1], y: [28, 0], duration: 1000, delay: stagger(85), ease: 'outExpo' });
      $$('[data-count]', block).forEach((el, i) => setTimeout(() => countUp(el), 200 + i * 120));
    });
  });

  $$('[data-lines]').forEach((el) => {
    onceInView(el, () => {
      const split = splitText(el, { lines: { wrap: 'clip' } });
      el.style.opacity = '1';
      // The lines exist only once the fonts have loaded, so the move waits for the split to say it is ready.
      split.addEffect(({ lines }) => animate(lines, {
        y: ['110%', '0%'], duration: 1100, delay: stagger(110), ease: 'outExpo',
        onComplete: () => split.revert(),
      }));
    });
  });

  // Features rise in one by one as they reach the reading line.
  feats.forEach((f) => {
    utils.set(f, { opacity: 0.001 });
    onceInView(f, () => animate(f, { opacity: [0, 1], y: [36, 0], duration: 1000, ease: 'outExpo' }), '0px 0px -18% 0px');
  });
}

/* ---------------- Buttons: a slight pull towards the pointer ---------------- */

if (fine && !reduced) {
  $$('.mag').forEach((el) => {
    const a = createAnimatable(el, { x: 600, y: 600, ease: 'outQuart' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      a.x((e.clientX - (r.left + r.width / 2)) * 0.22);
      a.y((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    el.addEventListener('pointerleave', () => { a.x(0); a.y(0); });
  });
}

/* ---------------- Footer: the name settles in as the page lifts away ---------------- */

const footMark = $('.foot-name');
// Asleep on his own name; he opens his eyes if you come near, then dozes off again.
{
  const el = $('[data-mull-foot]');
  const { fox } = stage(el, { dark: true, reduced, mood: 'sleepy', viewBox: '-110 90 540 540' });
  if (!reduced && fine) {
    el.addEventListener('pointerenter', () => fox.clear().mood('curious').earFlick(1));
    el.addEventListener('pointerleave', () => fox.after(1.4, () => fox.mood('neutral', { topL: -0.2, topR: -0.2 })).after(2.6, () => fox.mood('sleepy')));
  }
}
const footAnim = reduced ? null : createAnimatable(footMark, { scale: 700, y: 700, opacity: 700, ease: 'outQuart' });

/* ---------------- One scroll loop for the cheap things ---------------- */

let queued = false;
function onScrollFrame() {
  queued = false;
  const y = scrollY;
  head.dataset.glass = y > 24 ? 'on' : 'off';
  head.dataset.tone = toneAt(38);
  const dy = y - lastY;
  if (sheet.dataset.open !== 'on' && !head.contains(document.activeElement)) {
    if (y > innerHeight * 0.9 && dy > 6) head.dataset.hidden = 'on';
    else if (dy < -6 || y < innerHeight * 0.5) head.dataset.hidden = 'off';
  }
  lastY = y;
  updateFeatures();
  if (footAnim) {
    const fh = $('.site-foot').offsetHeight;
    const p = clamp01((innerHeight - main.getBoundingClientRect().bottom) / fh);
    footAnim.scale(lerp(0.9, 1, p)); footAnim.y(lerp(60, 0, p)); footAnim.opacity(lerp(0.35, 1, p));
  }
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScrollFrame); } }, { passive: true });
addEventListener('resize', onScrollFrame);
onScrollFrame();
