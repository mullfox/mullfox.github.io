// The live puzzle: Star Battle starter-0001, 6×6, one star per row, column and region.
// The page never decides correctness itself: the solution and the hint steps below are
// the engine's own output for this puzzle (sb6s1:555444355554355500551222111212111111).

const REG = '555444355554355500551222111212111111';
const SOL = [3, 6, 16, 19, 29, 32];
const STEPS = [
  { c: [20, 24, 25, 26, 28], s: 0, t: 'Every open cell of row 6 lies in region 2, so the stars region 2 still needs must come from row 6. The rest of region 2 is empty.' },
  { c: [21, 22, 23], s: 0, t: 'Every open cell of row 5 lies in region 3, so the stars region 3 still needs must come from row 5. The rest of region 3 is empty.' },
  { c: [0, 1, 2, 7, 8, 9, 10, 13, 14, 15], s: 0, t: 'Every open cell of row 4 lies in region 6, so the stars region 6 still needs must come from row 4. The rest of region 6 is empty.' },
  { c: [32], s: 1, t: 'The open cells left in column 3 are exactly as many as the stars it still needs, so they all hold one.' },
  { c: [27, 31, 33], s: 0, t: 'Stars can’t touch, not even diagonally, so the cells around row 6, column 3 are empty.' },
  { c: [29], s: 1, t: 'The open cells left in row 5 are exactly as many as the stars it still needs, so they all hold one.' },
  { c: [34, 35], s: 0, t: 'Stars can’t touch, not even diagonally, so the cells around row 5, column 6 are empty.' },
  { c: [30], s: 0, t: 'All the stars row 6 needs are placed, so its other cells are empty.' },
  { c: [19], s: 1, t: 'The open cells left in column 2 are exactly as many as the stars it still needs, so they all hold one.' },
  { c: [12, 18], s: 0, t: 'Stars can’t touch, not even diagonally, so the cells around row 4, column 2 are empty.' },
  { c: [6], s: 1, t: 'The open cells left in column 1 are exactly as many as the stars it still needs, so they all hold one.' },
  { c: [11], s: 0, t: 'All the stars row 2 needs are placed, so its other cells are empty.' },
  { c: [3], s: 1, t: 'The open cells left in column 4 are exactly as many as the stars it still needs, so they all hold one.' },
  { c: [4], s: 0, t: 'Stars can’t touch, not even diagonally, so the cells around row 1, column 4 are empty.' },
  { c: [5], s: 0, t: 'All the stars row 1 needs are placed, so its other cells are empty.' },
  { c: [16], s: 1, t: 'The open cells left in column 5 are exactly as many as the stars it still needs, so they all hold one.' },
];
const TINT = ['#2f3f8f', '#1f7f86', '#3a7a3e', '#9a3f6a', '#4b5a78', '#8a5a1e'];
const LIT = ['#4459c0', '#2db0b6', '#52a957', '#c95890', '#6b7ea6', '#b57a2c'];
const NAMES = ['indigo', 'teal', 'green', 'berry', 'slate', 'amber'];
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.95 6.05 6.65.85-4.9 4.6 1.3 6.6L12 17.2l-6 3.3 1.3-6.6-4.9-4.6 6.65-.85z" fill="#FFD879"/></svg>';
const INTRO = 'Tap a cell once to mark it empty, twice for a star. One star in each row, each column and each colour, and no two stars touch.';
const SOLVED = 'Solved. That is the only answer: two different solvers checked it before it shipped.';

const colour = (s) => s.replace(/\bregion (\d+)\b/g, (_, k) => 'the ' + NAMES[Number(k) - 1] + ' region');
const isSolved = (m) => SOL.every((i) => m[i] === 2) && m.filter((v) => v === 2).length === SOL.length;

/** The same puzzle as a picture, for the Star Battle scene: region tints, and a star waiting in each answer cell. */
export function drawBoard(el) {
  el.innerHTML = [...REG].map((d, i) => `<i class="r${Math.floor(i / 6) + 1}" style="--t:${TINT[d]};--l:${LIT[d]};--k:${Math.max(0, SOL.indexOf(i))}">${SOL.includes(i) ? STAR : ''}</i>`).join('');
}

export function initPuzzle(root, A, reduced) {
  // Tells anyone watching the board (Mull does) what just happened.
  const tell = (type, cell = -1) => root.dispatchEvent(new CustomEvent('board', { detail: { type, cell } }));
  const cells = [...root.querySelectorAll('.pz-cell')];
  const msgEl = root.querySelector('.pz-msg');
  const hintBtn = root.querySelector('.pz-hint');
  const resetBtn = root.querySelector('.pz-reset');
  const grid = root.querySelector('.pz-grid');
  let m = Array(36).fill(0);
  let hi = [];
  let msg = null;

  const say = (text) => {
    if (msgEl.textContent === text) return;
    msgEl.textContent = text;
    if (!reduced) A.animate(msgEl, { opacity: [0, 1], y: [6, 0], duration: 420, ease: 'outQuart' });
  };

  function render() {
    cells.forEach((el, i) => {
      const d = Number(REG[i]);
      const v = m[i];
      const lit = hi.includes(i);
      el.style.background = lit ? LIT[d] : TINT[d];
      el.classList.toggle('lit', lit);
      const want = v === 2 ? 'star' : v === 1 ? 'dot' : '';
      if ((el.dataset.v || '') !== want) {
        el.dataset.v = want;
        el.innerHTML = v === 2 ? STAR : v === 1 ? '<span class="dot"></span>' : '';
      }
      el.setAttribute('aria-label', 'Row ' + (Math.floor(i / 6) + 1) + ', column ' + (i % 6 + 1) + ', ' + NAMES[d] + ' region, ' + (v === 2 ? 'star' : v === 1 ? 'marked empty' : 'open'));
    });
    const done = isSolved(m);
    say(colour(done ? SOLVED : msg || INTRO));
    hintBtn.textContent = done ? 'Solved' : 'Hint';
    hintBtn.disabled = done;
  }

  function popStar(i) {
    if (reduced) return;
    const svg = cells[i].querySelector('svg');
    if (svg) A.animate(svg, { scale: [0.3, 1], rotate: [-40, 0], duration: 560, ease: 'outExpo' });
  }

  function celebrate() {
    if (reduced) return;
    const stars = SOL.map((i) => cells[i].querySelector('svg')).filter(Boolean);
    A.animate(stars, { scale: [0.3, 1.18, 1], rotate: [-90, 0], duration: 1100, delay: A.stagger(90), ease: 'outExpo' });
    // A small burst of gold from each star, drawn as plain dots inside the board.
    const box = root.getBoundingClientRect();
    const dots = [];
    SOL.forEach((i, k) => {
      const r = cells[i].getBoundingClientRect();
      for (let n = 0; n < 7; n++) {
        const dot = document.createElement('i');
        dot.className = 'burst';
        dot.style.left = (r.left - box.left + r.width / 2 - 3) + 'px';
        dot.style.top = (r.top - box.top + r.height / 2 - 3) + 'px';
        dot.style.background = n % 2 ? '#FFD879' : '#FFF5E1';
        dot.dataset.k = String(k);
        root.appendChild(dot);
        dots.push(dot);
      }
    });
    A.animate(dots, {
      x: () => A.utils.random(-70, 70),
      y: () => A.utils.random(-70, 40),
      scale: [1, 0],
      opacity: [1, 0],
      duration: () => A.utils.random(700, 1100),
      delay: (el) => Number(el.dataset.k) * 90 + 120,
      ease: 'outQuart',
      onComplete: () => dots.forEach((d) => d.remove()),
    });
  }

  function tap(i) {
    const was = isSolved(m);
    m = m.slice();
    m[i] = (m[i] + 1) % 3;
    hi = [];
    msg = null;
    if (m.filter((v) => v === 2).length === 6 && !isSolved(m)) msg = 'Six stars, but at least one breaks a rule. Ask for a hint and it will show you which.';
    render();
    if (!reduced) A.animate(cells[i], { scale: [0.9, 1], duration: 360, ease: 'outQuart' });
    if (isSolved(m) && !was) { celebrate(); tell('solved', i); }
    else { if (m[i] === 2) popStar(i); tell(msg ? 'wrong' : m[i] === 2 ? 'star' : 'mark', i); }
  }

  function hint() {
    if (isSolved(m)) return;
    const wrong = m.map((v, i) => ((v === 2 && !SOL.includes(i)) || (v === 1 && SOL.includes(i)) ? i : -1)).filter((i) => i >= 0);
    if (wrong.length) {
      hi = wrong;
      msg = wrong.length === 1 ? 'Before the next step: the lit cell does not fit this sky. Tap it to change it.' : 'Before the next step: the lit cells do not fit this sky. Tap them to change them.';
      render();
      tell('wrong', wrong[0]);
      if (!reduced) A.animate(wrong.map((i) => cells[i]), { scale: [0.92, 1], duration: 520, delay: A.stagger(40), ease: 'outQuart' });
      return;
    }
    let k = 0;
    while (k < STEPS.length && STEPS[k].c.every((i) => m[i] === (STEPS[k].s ? 2 : 1))) k++;
    if (k >= STEPS.length) return;
    const s = STEPS[k];
    m = m.slice();
    s.c.forEach((i) => { m[i] = s.s ? 2 : 1; });
    hi = s.c;
    msg = s.t;
    render();
    if (!reduced) A.animate(s.c.map((i) => cells[i]), { scale: [0.9, 1], duration: 520, delay: A.stagger(35), ease: 'outQuart' });
    if (isSolved(m)) { celebrate(); tell('solved', s.c[0]); }
    else { if (s.s) popStar(s.c[0]); tell('hint', s.c[0]); }
  }

  cells.forEach((el, i) => {
    el.addEventListener('click', () => tap(i));
    el.addEventListener('keydown', (e) => {
      const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6 };
      if (!(e.key in moves)) return;
      e.preventDefault();
      const j = i + moves[e.key];
      if (j < 0 || j > 35) return;
      if ((e.key === 'ArrowRight' && i % 6 === 5) || (e.key === 'ArrowLeft' && i % 6 === 0)) return;
      cells[j].focus();
    });
  });
  hintBtn.addEventListener('click', hint);
  resetBtn.addEventListener('click', () => {
    m = Array(36).fill(0);
    hi = [];
    msg = null;
    render();
    tell('reset');
    if (!reduced) A.animate(cells, { scale: [0.94, 1], opacity: [0.6, 1], duration: 520, delay: A.stagger(14, { grid: [6, 6], from: 'center' }), ease: 'outQuart' });
  });
  grid.setAttribute('aria-describedby', 'pz-msg');
  msgEl.id = 'pz-msg';
  render();
}
