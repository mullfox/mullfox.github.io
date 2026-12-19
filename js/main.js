// Motion and interaction for mullfox.com. anime.js v5 (MIT) is vendored in js/vendor: nothing loads from elsewhere.
// Native scrolling is never taken over: scroll-linked moves read the scroll position and are smoothed by
// anime's onScroll `sync`, so the page stays as fast and predictable as any plain page.

import { animate, createTimeline, stagger, onScroll, svg, utils, createAnimatable, splitText, scrambleText } from './vendor/anime.esm.min.js';
import { initPuzzle } from './puzzle.js';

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
const mull = $('[data-mull]');
const aha = $('.aha', mull);
const mulling = $('.mulling', mull);
const sparks = $$('.sparks i', mull);

if (!reduced) {
  const tl = createTimeline({ defaults: { ease: 'outExpo' } });
  tl.add($$('.hero .line > span'), { y: ['105%', '0%'], duration: 1100, delay: stagger(110) }, 120)
    .add($$('.hero [data-rise]'), { opacity: [0, 1], y: [22, 0], duration: 1000, delay: stagger(90) }, 520)
    .add(mull, { opacity: [0, 1], scale: [0.94, 1], y: [24, 0], duration: 1400 }, 260)
    .add(aha, { opacity: [0, 1], duration: 520, ease: 'inOutSine' }, 1900)
    .add(mulling, { opacity: [1, 0], duration: 520, ease: 'inOutSine' }, 1900)
    .add(sparks, { opacity: [0, 1, 0], x: [6, 34], scaleX: [0.3, 1, 0.5], duration: 760, delay: stagger(18), ease: 'outQuart' }, 1960);
  // Each spark is a short gold ray pointing out of the idea star; its angle is set once, so it never spins.
  sparks.forEach((s, i) => { s.style.rotate = (i * 45 - 90) + 'deg'; });
}

// Mull leans a little towards the pointer; the headline answers the other way.
if (fine && !reduced) {
  const m = createAnimatable(mull, { x: 900, y: 900, ease: 'outQuart' });
  const h = createAnimatable($('.hero .display'), { x: 1200, ease: 'outQuart' });
  hero.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    m.x(nx * 18); m.y(ny * 12); h.x(nx * -8);
  });
  hero.addEventListener('pointerleave', () => { m.x(0); m.y(0); h.x(0); });
}

// The hero stays put on wide screens while Ember slides over it: it settles back and dims.
if (wide && !reduced) {
  const dim = $('.hero-dim');
  scrub($('.ember'), (p) => {
    heroInner.style.transform = `scale(${1 - 0.07 * p}) translateY(${-2 * p}%)`;
    dim.style.opacity = String(0.62 * p);
  }, { enter: 'bottom top', leave: 'top top', sync: 0.25 });
}

/* ---------------- Codename Ember ---------------- */

const ember = $('.ember');
const slashPaths = $$('.slash path', ember);
const sparkRects = $$('.spark-g rect', ember);
const emberWords = $$('.ember h2 .w > span');
if (!reduced) {
  const drawn = svg.createDrawable(slashPaths);
  utils.set(drawn, { draw: '0 0' });
  utils.set(sparkRects, { opacity: 0 });
  utils.set(emberWords, { y: '105%' });
  onceInView(ember, () => {
    const tl = createTimeline({ defaults: { ease: 'outExpo' } });
    tl.add(drawn[0], { draw: ['0 0', '0 1'], duration: 900, ease: 'inOutQuart' }, 0)
      .add(drawn[1], { draw: ['0 0', '0 1'], duration: 760, ease: 'inOutQuart' }, 120)
      .add(sparkRects, {
        opacity: [0, 1], x: () => [utils.random(-90, -20), 0], y: () => [utils.random(30, 90), 0],
        duration: () => utils.random(700, 1200), delay: stagger(40),
      }, 520)
      .add(emberWords, { y: ['105%', '0%'], duration: 1100, delay: stagger(120) }, 200)
      .add($('[data-scramble]'), { innerHTML: scrambleText({ chars: 'A-Z', revealRate: 14, settleDuration: 500 }) }, 700);
  }, '0px 0px -30% 0px');
  // The cut drifts as the section passes.
  scrub(ember, (p) => { $('.slash', ember).style.transform = `translate(${lerp(30, -30, p)}px, ${lerp(40, -40, p)}px)`; });
}

// Embers rising: a few dozen warm points on a canvas, running only while the section is on screen.
(function embers() {
  const canvas = $('.embers', ember);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, last = 0, parts = [];
  const spawn = (p, anywhere) => {
    p.x = w * (0.3 + 0.7 * Math.random());
    p.y = anywhere ? Math.random() * h : h + 8;
    p.r = 0.6 + Math.random() * 1.9;
    p.vy = 14 + Math.random() * 42;
    p.vx = -10 + Math.random() * 16;
    p.life = anywhere ? Math.random() * 4 : 0;
    p.max = 4 + Math.random() * 6;
    p.ph = Math.random() * 6.283;
    p.hot = Math.random();
    return p;
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = ember.clientWidth; h = ember.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(80, w / 18));
    parts = Array.from({ length: n }, () => spawn({}, true));
  };
  const draw = (t, dt) => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.life += dt;
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(t / 900 + p.ph) * 10) * dt;
      const k = p.life / p.max;
      if (k >= 1 || p.y < -10) { spawn(p, false); continue; }
      const flicker = 0.6 + 0.4 * Math.sin(t / 120 + p.ph * 7);
      ctx.globalAlpha = Math.sin(Math.PI * k) * flicker * 0.9;
      ctx.fillStyle = p.hot > 0.75 ? '#FFD9A0' : p.hot > 0.3 ? '#F08A4B' : '#E0662F';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const loop = (t) => {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    draw(t, dt);
    raf = requestAnimationFrame(loop);
  };
  size();
  addEventListener('resize', () => { size(); if (reduced) draw(0, 0); });
  if (reduced) { draw(0, 0); return; }
  whileInView(ember, (on) => {
    cancelAnimationFrame(raf); last = 0;
    if (on && !document.hidden) raf = requestAnimationFrame(loop);
  });
})();

/* ---------------- Star Battle: the dusk hill, pinned while its features pass ---------------- */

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
const order = ['sky', 'hint', 'proof', 'journey'];
let shown = null;
function updateFeatures() {
  let active = -1;
  const line = innerHeight * 0.56;
  feats.forEach((f, i) => { if (f.getBoundingClientRect().top < line) active = i; });
  if (active === shown) return;
  shown = active;
  feats.forEach((f, i) => f.classList.toggle('is-on', i === active));
  const key = active >= 0 ? feats[active].dataset.show : '';
  scene.dataset.show = key === 'all' ? order.join(' ') : order.slice(0, order.indexOf(key) + 1).join(' ');
}

/* ---------------- Try one now ---------------- */

initPuzzle($('#puzzle'), A, reduced);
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
      animate(split.lines, {
        y: ['100%', '0%'], duration: 1100, delay: stagger(110), ease: 'outExpo',
        onComplete: () => split.revert(),
      });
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

const footMark = $('.foot-mark');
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
