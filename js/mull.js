// Mull, the Mullfox fox: one live vector rig. The website, the films and the stills all draw from this file.
//
//   draw(pose)          -> a list of shapes for one instant (pure, no DOM)
//   toSVG(shapes)       -> the same as an SVG string (stills)
//   class Mull          -> the performer: springs, breath, blinks, moods; step(dt) then draw(m.pose())
//   mount(svg, mull)    -> keeps an <svg> up to date without rebuilding it
//
// The head is points in 3D (x right, y down, z towards you), so a turn slides the nose, eyes and ears past each other.
// The tail is a chain that bends from the root and arrives late. Colours are flat, with one shade for depth.

export const PAL = {
  blush: '#E39A7E',
  coat: '#B34D31', shade: '#8A3A26', oat: '#EFE3CF', oatShade: '#D8C5A8', ear: '#E6C4B2',
  ink: '#22263A', inkLit: '#3A4058', star: '#E6B94A', glint: '#FFFFFF', tongue: '#D98873',
};
const { sin, cos, PI, max, min, hypot, abs, sqrt, exp, atan2 } = Math;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const f = (n) => (Math.round(n * 100) / 100);
const rad = (d) => d * PI / 180;

/* ---------- curves ---------- */
// A node is [x, y, z, inDx, inDy, outDx, outDy]; handles are offsets from the anchor.
const mirror = (half) => half.concat(half.slice(1, -1).reverse().map(([x, y, z, ix, iy, ox, oy]) => [-x, y, z, -ox, oy, -ix, iy]));
/** Cubic segments [[p0,c1,c2,p1], ...] of a closed node ring, each point passed through `at`. */
function segs(nodes, at, closed = true) {
  const n = nodes.length, out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = nodes[i], b = nodes[(i + 1) % n];
    out.push([at(a[0], a[1], a[2]), at(a[0] + a[5], a[1] + a[6], a[2]), at(b[0] + b[3], b[1] + b[4], b[2]), at(b[0], b[1], b[2])]);
  }
  return out;
}
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const segD = (s, close = true) => `M${pt(s[0][0])}` + s.map((q) => `C${pt(q[1])} ${pt(q[2])} ${pt(q[3])}`).join('') + (close ? 'Z' : '');
const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** Split one cubic at t (de Casteljau): exact, so two colours share one edge with no fringe. */
function split([a, b, c, d], t) {
  const ab = mid(a, b, t), bc = mid(b, c, t), cd = mid(c, d, t), x = mid(ab, bc, t), y = mid(bc, cd, t), m = mid(x, y, t);
  return [[a, ab, x, m], [m, y, cd, d]];
}
/** Catmull-Rom through points, as cubics. Points may carry a third value: 0 = a corner. */
function through(P, closed = false) {
  const n = P.length, out = [];
  const tan = (i) => {
    if (P[i][2] === 0) return [0, 0];
    if (!closed && (i === 0 || i === n - 1)) return [0, 0];
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n]; return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
  };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, t0 = tan(i), t1 = tan(j);
    out.push([P[i], [P[i][0] + t0[0], P[i][1] + t0[1]], [P[j][0] - t1[0], P[j][1] - t1[1]], P[j]]);
  }
  return out;
}

/* ---------- the drawing, front view ---------- */
const HEAD = mirror([
  [0, -80, 0, -32, 0, 32, 0],
  [79, -26, 0, -3, -31, 4, 25],
  [121, 41, -8, -20, -13, -12, 3],
  [92, 53, 6, 9, -3, 1, 2],
  [103, 71, 8, -7, -8, -16, 4],
  [46, 94, 30, 20, -6, -15, 5],
  [0, 104, 40, 17, 0, -17, 0],
]);
const MASK = mirror([
  [0, 45, 88, -6, -3, 6, -3],
  [19, 27, 84, -6, 9, 7, -10],
  [47, 14, 66, -14, -1, 20, 1],
  [112, 41, -2, -24, -11, -12, 3],
  [85, 53, 12, 9, -3, 1, 2],
  [95, 69, 12, -7, -7, -16, 4],
  [45, 88, 36, 18, -5, -15, 5],
  [0, 97, 46, 16, 0, -16, 0],
]);
const NOSE = mirror([[0, 47, 104, -8, 0, 8, 0], [14, 51, 102, -3, -4, 1, 5], [4, 61, 104, 5, -3, -2, 1.5], [0, 62, 104, 2, 0, -2, 0]]);
// The ear in its own plane: s across (+ = away from the head), u up.
const EAR = [[-35, -20, 0, 6, -14, 0, 36], [12, 106, 0, -25, -40, 13, -34], [38, -14, 0, 5, 40, -4, -22]];
const EAR_IN = [[-20, -6, 0, 4, -10, 1, 28], [7, 78, 0, -14, -28, 9, -22], [25, -4, 0, 4, 28, -6, -12]];
// The rounder head and ears that `build` blends towards: same nodes, softer handles.
const HEAD_R = mirror([
  [0, -72, 0, -38, 0, 38, 0], [90, -16, 0, -4, -34, 4, 22], [127, 44, -8, -21, -12, -13, 4], [103, 57, 6, 9, -4, 1, 3],
  [109, 77, 8, -7, -9, -17, 5], [55, 97, 30, 22, -6, -17, 5], [0, 105, 40, 22, 0, -22, 0],
]);
const MASK_R = mirror([
  [0, 40, 88, -7, -3, 7, -3], [21, 25, 84, -7, 8, 9, -12], [52, 10, 66, -17, -2, 24, 2], [117, 43, -2, -24, -12, -13, 4],
  [96, 57, 12, 9, -4, 1, 3], [101, 74, 12, -7, -8, -16, 5], [53, 91, 36, 20, -6, -16, 4], [0, 98, 46, 21, 0, -21, 0],
]);
const EAR_R = [[-37, -20, 0, 7, -14, -3, 40], [7, 100, 0, -20, -1, 19, 1], [40, -14, 0, 5, 44, -4, -22]];
const EAR_IN_R = [[-20, -6, 0, 4, -10, -2, 30], [4, 72, 0, -12, -2, 13, 1], [26, -4, 0, 4, 32, -6, -12]];
const GROUND = 614;
// Body, facing right. Figure space.
const TORSO = [
  [232, 352, 0, 30, -6, 0, 26], [198, 436, 0, 22, -30, -26, 36], [150, 552, 0, 0, -44, 0, 36],
  [186, 612, 0, -24, 0, 40, 2], [296, 610, 0, -30, 2, 22, -6], [330, 520, 0, -2, 40, 6, -30],
  [334, 440, 0, 9, 34, -9, -34], [302, 352, 0, 2, 32, -20, -14],
];
const RUFF = [
  [248, 352, 0, 10, -4, 0, 34], [276, 446, 0, -14, -34, 9, 24], [299, 521, 0, -10, -26, 4, -14],
  [310, 487, 0, -4, 10, 5, 10], [325, 507, 0, -5, -8, 4, -18], [326, 442, 0, 5, 22, -9, -32], [297, 352, 0, 3, 30, -16, -8],
];
const LEG = [
  [292, 440, 0, 8, -20, -6, 40], [295, 558, 0, 0, -30, 0, 14], [293, 600, 0, 1, -12, -1, 8], [299, 614, 0, -5, 0, 12, 0],
  [336, 614, 0, -14, 0, 8, 0], [339, 601, 0, 3, 6, -4, -8], [321, 588, 0, 8, 2, -4, -8], [320, 556, 0, -1, 14, 2, -36], [313, 440, 0, 8, 34, -8, -16],
];
const FOOT = [
  [192, 604, 0, -2, 6, 4, -14], [226, 586, 0, -16, -1, 18, 1], [268, 599, 0, -10, -10, 6, 6], [262, 614, 0, 9, 0, -10, 0], [201, 614, 0, 14, 0, -9, 0],
];
// Tail spine at rest, root to tip.
const TAIL = [[186, 578], [140, 592], [96, 566], [72, 508], [72, 440], [80, 374], [66, 314], [26, 276], [-20, 276]];
const TN = 30;
const tailRest = (() => {   // resample to equal steps, keep the heading of each step
  const s = through(TAIL), P = [];
  for (const q of s) for (let i = 0; i < 40; i++) { const t = i / 40, u = 1 - t; P.push([0, 1].map((k) => u ** 3 * q[0][k] + 3 * u * u * t * q[1][k] + 3 * u * t * t * q[2][k] + t ** 3 * q[3][k])); }
  P.push(TAIL[TAIL.length - 1]);
  let L = 0; const acc = [0]; for (let i = 1; i < P.length; i++) { L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); acc.push(L); }
  const at = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; return mid(P[i - 1], P[i], (d - acc[i - 1]) / (acc[i] - acc[i - 1])); };
  const Q = Array.from({ length: TN + 1 }, (_, i) => at(L * i / TN)); const h = [];
  for (let i = 0; i < TN; i++) h.push(atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0]));
  for (let i = 1; i < TN; i++) { while (h[i] - h[i - 1] > PI) h[i] -= 2 * PI; while (h[i] - h[i - 1] < -PI) h[i] += 2 * PI; }
  return { step: L / TN, h };
})();
const tailW = (t) => 45 * (0.36 * (1 - t) ** 2 + sin(PI * t ** 1.5) ** 0.82);

/* ---------- pose ---------- */
export const REST = {
  yaw: 0, pitch: 0, roll: 0, headX: 0, headY: 0,
  squash: 0, lean: 0, breath: 0,
  gazeX: 0, gazeY: 0,
  topL: -.74, botL: 1.3, slantL: .1, topR: -.74, botR: 1.3, slantR: .1, curveL: .2, curveR: .2, big: 1,
  brow: 0, browL: 0, browLa: 0, browR: 0, browRa: 0,      // brow height (+ up) and angle (+ = inner end down)
  mouthX: 0, mouthW: 1, smile: .5, open: 0, purse: 0,
  earL: 0, earR: 0, earLl: 0, earRl: 0,                   // swivel (0..1) and lean (degrees, + = outward)
  tail: Array(TN).fill(0),
  star: 0, starX: 0, starY: 0, starR: 0, rays: 0,
  shadow: 1,
};

// Proportions. Mull is the "Young fox" the owner chose on 29 Dec 2026. FIRST is the taller fox he grew from, kept for reference.
export const FIRST = { head: 1, bodyW: 1, bodyH: 1, round: 0, eye: 1, eyeW: 1, eyeX: 0, eyeY: 0, nose: 1, noseY: 0, mouthY: 0, earH: 1, earW: 1, earRound: 0, earX: 0, tail: 1, tailW: 1, tailOut: 0, tailMove: 1, blush: 0, tuck: 0, lid: 0 };
export const BUILD = { ...FIRST, head: 1.15, bodyW: .95, bodyH: .85, round: .9, eye: 1.36, eyeW: 1.08, eyeY: 9, eyeX: 3, lid: .24, nose: .82, noseY: 3, earH: .84, earW: 1.06, earRound: .5, earX: 3, tail: .92, tailW: 1.06, tailOut: .34, tailMove: .82, tuck: 6 };
const mix = (A, C, t) => t ? A.map((a, i) => a.map((v, j) => lerp(v, C[i][j], t))) : A;
export function draw(p, { dark = false, star = true, pal: own, build } = {}) {
  const G = build ? { ...BUILD, ...build } : BUILD;
  const pal = own ? { ...PAL, ...own } : PAL;
  const out = []; const add = (id, d, fill, o = {}) => out.push({ id, d, fill, ...o });
    // body space: planted at the ground, leaning and squashing more the higher you go
  const sy = 1 - p.squash * .1, sx = 1 + p.squash * .05;
  const B = (x, y) => { const h = (GROUND - y) / 260; const br = p.breath * smoothstep(0, .6, h) * (1 - smoothstep(.75, 1.05, h));
    y = GROUND - (GROUND - y) * G.bodyH; x = 240 + (x - 240) * G.bodyW;
    return [240 + (x - 240) * (sx + br * .012) + p.lean * max(0, h) ** 1.5, GROUND - (GROUND - y) * sy - p.breath * 1.6 * clamp(h)]; };

  if (p.shadow) add('shadow', ellipse(214, 617, 142 * sx, 8), pal.ink, { opacity: dark ? .34 : .09 });

  /* tail */
  {
    const tW = (t) => tailW(t) * G.tailW; let [x, y] = B(186, 578); y -= max(0, G.tailW - 1) * 40 + (1 - G.bodyH) * 26; const S = [[x, y]]; let acc = 0; const H = [];
    for (let i = 0; i < TN; i++) { acc += p.tail[i] * G.tailMove - (i > 3 && i < 12 ? -G.tailOut * -1 / 8 : i > 14 && i < 24 ? -G.tailOut * .55 / 9 : 0); const h = tailRest.h[i] + acc; H.push(h); x += cos(h) * tailRest.step * G.tail; y += sin(h) * tailRest.step * G.tail; S.push([x, y]); }
    const edge = (inset, from, to) => { const L = [], R = [];
      for (let i = from; i <= to; i++) { const t = i / TN, h = i === 0 ? H[0] : i === TN ? H[TN - 1] : (H[i - 1] + H[i]) / 2, w = max(0, tW(t) - inset);
        const nx = -sin(h), ny = cos(h); L.push([S[i][0] + nx * w * .92, S[i][1] + ny * w * .92]); R.push([S[i][0] - nx * w * 1.08, S[i][1] - ny * w * 1.08]); }
      return [L, R]; };
    const [L, R] = edge(0, 0, TN); const tip = [S[TN][0], S[TN][1], 0];
    add('tail', segD(through([...L.slice(0, -1), tip, ...R.slice(0, -1).reverse()], true)), pal.coat);
    // a soft shade down the inner side of the brush
    const [, Ri] = edge(0, 2, 21); const inn = Ri.map((q, k) => { const i = k + 2, t = k / (Ri.length - 1), h = (H[i - 1] + H[i]) / 2, w = tW(i / TN); const a = w * (1.08 - .62 * sin(PI * t) ** .8); return [S[i][0] + sin(h) * a, S[i][1] - cos(h) * a]; });
    add('tailShade', segD(through([...Ri.map((q, k) => k === 0 || k === Ri.length - 1 ? [...q, 0] : q), ...inn.slice(1, -1).reverse()], true)), pal.shade, { opacity: .55 });
    // the oat tip: inside a coat rim, with a fur chevron
    const a = 23, [l, r] = edge(6.5, a, TN - 1); const e = TN - 1; const end = [lerp(S[e][0], S[TN][0], .35), lerp(S[e][1], S[TN][1], .35), 0];
    const at = (i, k) => { const j = Math.floor(i), v = i - j, h = (H[j - 1] + H[j]) / 2, w = tW(i / TN) - 6.5, c = mid(S[j], S[j + 1], v); return [c[0] - sin(h) * w * k, c[1] + cos(h) * w * k, 0]; };
    add('tailTip', segD(through([[...l[0], 0], ...l.slice(1, -1), end, ...r.slice(1, -1).reverse(), [...r[0], 0], at(a - 1.6, -.66), at(a + .3, -.36), at(a - 2.4, 0), at(a + .3, .36), at(a - 1.6, .66)], true)), pal.oat);
  }

  /* legs and torso */
  const legAt = (dx, dy) => (x, y) => B(x + dx, y + dy);
  const limb = (id, at, coat) => {
    const s = segs(LEG, at); add(id, segD(s), coat);
    const L = split(s[0], .93)[1], Rr = split(s[7], .07)[0];   // the sock starts part-way down each side
    const st = L[0], en = Rr[3];
    if (dark) add(id + 'Rim', segD(s), 'none', { stroke: coat, sw: 5 });
    add(id + 'Sock', `M${pt(st)}C${pt(L[1])} ${pt(L[2])} ${pt(L[3])}` + s.slice(1, 7).map((q) => `C${pt(q[1])} ${pt(q[2])} ${pt(q[3])}`).join('') + `C${pt(Rr[1])} ${pt(Rr[2])} ${pt(Rr[3])}Q${f((st[0] + en[0]) / 2 + 2)} ${f((st[1] + en[1]) / 2 - 9)} ${pt(st)}Z`, pal.ink);
    for (const [k, tx] of [[0, 314], [1, 325]]) add(id + 'Toe' + k, `M${pt(at(tx, 612.5))}Q${pt(at(tx - 2.5, 606))} ${pt(at(tx - 1, 601))}`, 'none', { stroke: pal.inkLit, sw: 1.8 });
  };
  limb('legF', legAt(16, -4), pal.shade);
  const torso = segD(segs(TORSO, B)); add('torso', torso, pal.coat);
  const ruff = segD(segs(RUFF, B)); add('ruff', ruff, pal.oat);
  limb('legN', legAt(-9, 0), pal.coat);
  add('ruffOver', segD(segs(RUFF, B)), pal.oat);
  // the thigh: a circle, drawn by its shadow only
  {
    const c = [216, 556], r = 62, A = [], I = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, a = rad(lerp(-160, 14, t)); const w = 9 * sin(PI * t) ** .7; A.push([...B(c[0] + cos(a) * r, c[1] + sin(a) * r)]); I.push([...B(c[0] + cos(a) * (r + w), c[1] + sin(a) * (r + w))]); }
    add('thigh', segD(through([[...A[0], 0], ...A.slice(1, -1), [...A[16], 0], ...I.slice(1, -1).reverse()], true)), pal.shade, { clip: torso });
  }
  if (dark) add('footRim', segD(segs(FOOT, B)), pal.coat, { stroke: pal.coat, sw: 5 });
  add('foot', segD(segs(FOOT, B)), pal.ink);
  for (const [k, tx] of [[0, 244], [1, 256]]) add('footToe' + k, `M${pt(B(tx, 612.5))}Q${pt(B(tx - 2, 606))} ${pt(B(tx - 1, 601))}`, 'none', { stroke: pal.inkLit, sw: 1.8 });

  /* head: rotate in 3D, a touch of perspective, then roll about the neck */
  const cy = cos(p.yaw), syw = sin(p.yaw), cp = cos(p.pitch), sp = sin(p.pitch), cr = cos(p.roll), sr = sin(p.roll);
  const [nx, ny] = B(268, 372);
  const H3 = (x, y, z = 0) => {
    const X = x * cy + z * syw, Z = -x * syw + z * cy, Y = y * cp + Z * sp, Z2 = -y * sp + Z * cp, k = 760 / (760 - Z2);
    const hx = X * k * G.head + p.headX, hy = (Y * k - 84 + G.tuck) * G.head + p.headY;                 // skull centre sits 84 above the neck
    return [nx + hx * cr - hy * sr, ny + hx * sr + hy * cr];
  };
  // the skull is a ball: its outline does not narrow when it turns, so those points only shift a little
  const Hskull = (x, y, z) => { if (z !== 0) return H3(x, y, z); const q = H3(x * lerp(1 / max(.6, cy), 1, .25), y / max(.8, lerp(1, cp, .8)), 0); return q; };

  /* shadow of the head on the neck */
  {
    const d = segD(segs(mix(HEAD, HEAD_R, G.round), (x, y, z) => { const q = Hskull(x, y, z); return [q[0] - 5, q[1] + 15]; }));
    add('neckShade', d, pal.shade, { clip: torso }); add('ruffShade', d, pal.oatShade, { clip: ruff });
  }

  /* ears: a cupped leaf standing on the skull; swivel turns it about its own axis */
  const ear = (side, swivel, lean) => {
    const id = side > 0 ? 'earR' : 'earL', phi = swivel * rad(62) , la = rad(15 + lean);
    const cw = sqrt(cos(phi) ** 2 + (.5 * sin(phi)) ** 2), dep = 12;
    const at = (cup) => (s, u) => { s *= G.earW; u = u > 0 ? u * G.earH : u; const ss = s * (cup ? max(.16, cos(phi)) : cw) + (cup ? sin(phi) * dep : 0), zz = -14 - s * sin(phi) * .6 + (cup ? 8 * cos(phi) : 0);
      const x = 49 + G.earX + ss * cos(la) + u * sin(la), y = -54 + ss * sin(la) * .9 - u * cos(la); return H3(side * x, y, zz); };
    const s = segs(mix(EAR, EAR_R, G.earRound), at(false)), a = split(s[0], .69), b = split(s[1], .33);
    if (dark) add(id + 'Rim', segD(s), pal.coat, { stroke: pal.coat, sw: 7 });
    add(id, segD(s), pal.coat);
    // turning shows the back of the ear on the edge nearer the crown
    const wb = clamp(swivel * 1.15); add(id + 'Back', segD(segs(mix(EAR, EAR_R, G.earRound), (x, u) => at(false)(x - lerp(76, 30, wb), u))), pal.shade, { clip: segD(s), opacity: swivel > .02 ? 1 : 0 });
    add(id + 'In', segD(segs(mix(EAR_IN, EAR_IN_R, G.earRound), at(true))), pal.ear, { clip: segD(s) });
    const m = mid(a[1][0], b[0][3], .5), base = at(false)(0, -10), dd = hypot(base[0] - m[0], base[1] - m[1]) || 1;
    const q = [m[0] + (base[0] - m[0]) / dd * 9, m[1] + (base[1] - m[1]) / dd * 9];
    add(id + 'Tip', `M${pt(a[1][0])}C${pt(a[1][1])} ${pt(a[1][2])} ${pt(a[1][3])}C${pt(b[0][1])} ${pt(b[0][2])} ${pt(b[0][3])}Q${pt(q)} ${pt(a[1][0])}Z`, pal.ink, { stroke: dark ? 'none' : pal.ink, sw: .6 });
  };
  ear(-1, p.earL, p.earLl); ear(1, p.earR, p.earRl);

  const head = segD(segs(mix(HEAD, HEAD_R, G.round), Hskull));
  add('head', head, pal.coat, { stroke: pal.coat, sw: 7 });
  add('mask', segD(segs(mix(MASK, MASK_R, G.round), H3)), pal.oat);

  if (G.blush) for (const sd of [-1, 1]) { const c = H3(sd * 76, 50 + G.eyeY * .4, 34); add(sd > 0 ? 'blushR' : 'blushL', ellipse2(c, 14 * G.head * cy, 8 * G.head), pal.blush, { opacity: G.blush, clip: segD(segs(mix(MASK, MASK_R, G.round), H3)) }); }

  /* eyes: an ink ellipse cut by two lids, all one shape, so a blink, a squint and a smile are the same eye */
  const eye = (side, top, bot, slant, curve) => {
    if (G.lid) top -= G.lid * smoothstep(.9, 1.9, bot - top);   // a cuter build holds an open eye wider; blinks and squints are untouched
    const id = side > 0 ? 'eyeR' : 'eyeL', E = p.big * G.eye, rx = 13.2 * E * G.eyeW, ry = 17 * E, ex = side * (37 + G.eyeX), ey = 1 + G.eyeY;
    const gx = p.gazeX * 4.6, gy = p.gazeY * 4.6; const at = (x, y) => H3(ex + x, ey + y, 62 - abs(x) * .3);
    const bow = (x) => ry * curve * (x / (rx + 2)) ** 2, sl = (x) => slant * side * x * .5;   // slant + = outer end lower
    const lidT = (x) => ry * top + bow(x) + sl(x), lidB = (x) => ry * bot + bow(x) * .5 + sl(x) * .5;
    const rim = (x) => gy - ry * sqrt(max(0, 1 - min(1, abs(x - gx) / rx) ** 2));
    const gap = bot - top, shut = 1 - smoothstep(.16, .5, gap), P = [];
    for (let i = 0; i < 96; i++) { const a = 2 * PI * i / 96, x = gx + rx * cos(a), t = lidT(x); P.push(at(x, max(t, min(lidB(x), gy + ry * sin(a))))); }
    add(id, 'M' + P.map(pt).join('L') + 'Z', pal.ink);
    // the lid line: thin over an open eye with a small flick at the outer corner, one drawn stroke when shut
    const T = [], U = [], N = 18;
    for (let i = 0; i <= N; i++) { const u = lerp(-1, 1, i / N), o = u * side, xs = u * (rx + 2.5), ys = ry * (top + bot) / 2 + bow(xs) + sl(xs), xo = gx + u * rx * .985, yo = max(lidT(xo), rim(xo));
      const w = lerp(2.6 * smoothstep(-1, .2, o) * (1 - smoothstep(.6, 1, o)), 0, shut), x = lerp(xo, xs, shut), y = lerp(yo, ys, shut); T.push(at(x, y - w * .75)); U.push(at(x, y + w * .55 + .3)); }
    add(id + 'Lid', segD(through([[...T[0], 0], ...T.slice(1, -1), [...T[N], 0], ...U.slice(1, -1).reverse()], true)), pal.ink, { stroke: pal.ink, sw: lerp(.8, 5.2, shut) });
    // one light, high and to the left, kept under the lid; a small bounce opposite
    const open = smoothstep(.6, 1.2, gap), hx = gx - 4.2 * E + p.gazeX * 1.6, hy = max(gy - 6.8 * E + p.gazeY * 1.6, lidT(hx) + 7 * E);
    add(id + 'Hi', ellipseAt(at(hx, hy), 4.6 * E * open), pal.glint); add(id + 'Lo', ellipseAt(at(gx + 4.8 * G.eye, gy + 7.6 * G.eye), 1.9 * G.eye ** 1.6 * open), pal.glint, { opacity: .5 });
  };
  eye(-1, p.topL, p.botL, p.slantL, p.curveL); eye(1, p.topR, p.botR, p.slantR, p.curveR);

  /* brows: only while he acts */
  const brow = (side, h, ang) => {
    const id = side > 0 ? 'browR' : 'browL', y = -25 - h * 9 + G.eyeY - (G.eye - 1) * 20; const at = (x, yy) => H3(side * (38 + G.eyeX + x), y + yy, 66);
    const A = [], I = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = lerp(-15, 16, u), arch = -(4 + h * 4) * (1 - (2 * u - 1) ** 2), tilt = -ang * 7 * (u * 2 - 1), w = 3.3 * sin(PI * lerp(.14, .93, u)) ** .7; A.push(at(x, arch + tilt - w)); I.push(at(x, arch + tilt + w)); }
    add(id, segD(through([...A, ...I.reverse()], true)), pal.ink, { opacity: clamp(p.brow) });
  };
  brow(-1, p.browL, p.browLa); brow(1, p.browR, p.browRa);

  /* nose and mouth */
  add('nose', segD(segs(NOSE, (x, y, z) => H3(x * G.nose, 47 + G.noseY + (y - 47) * G.nose, z))), pal.ink);
  add('noseHi', segD(through([[-7, 50.5], [-1, 49.3], [4, 50.4]].map(([x, y]) => H3(x * G.nose, 47 + G.noseY + (y - 47) * G.nose, 105))), false), 'none', { stroke: pal.inkLit, sw: 2.4 });
  {
    const m = (x, y) => H3(x + p.mouthX * 9, y + G.mouthY, 98), w = 13 * p.mouthW * (1 - p.purse * .72), c = p.smile * 8, y0 = 72 - p.smile * 1.5, op = p.open * 15;
    if (p.open > .04) {
      const up = y0 + c * .5 - op * .62 * (1 - clamp(p.smile * 1.4)); const d = `M${pt(m(-w, y0))}C${pt(m(-w, lerp(y0, up, .9)))} ${pt(m(-w * .5, up))} ${pt(m(0, up))}C${pt(m(w * .5, up))} ${pt(m(w, lerp(y0, up, .9)))} ${pt(m(w, y0))}C${pt(m(w * .96, y0 + op * 1.1))} ${pt(m(w * .5, y0 + op * 1.45 + c * .4))} ${pt(m(0, y0 + op * 1.45 + c * .4))}C${pt(m(-w * .5, y0 + op * 1.45 + c * .4))} ${pt(m(-w * .96, y0 + op * 1.1))} ${pt(m(-w, y0))}Z`;
      add('mouth', d, pal.ink, { stroke: pal.ink, sw: 2.4 });
      add('tongue', ellipse2(m(0, y0 + op * 1.42 + c * .4), w * .62, op * .62), pal.tongue, { clip: d, opacity: smoothstep(.35, .7, p.open) * smoothstep(.1, .5, p.smile) });
      add('mouthLine', 'M0 0Z', 'none');
    } else {
      add('mouth', 'M0 0Z', pal.ink); add('tongue', 'M0 0Z', pal.tongue, { opacity: 0 });
      add('mouthLine', `M${pt(m(-w, y0 - c * .15))}Q${pt(m(-w * .45, y0 + c))} ${pt(m(0, y0 + c * .42 - p.smile))}Q${pt(m(w * .45, y0 + c))} ${pt(m(w, y0 - c * .15))}`, 'none', { stroke: pal.ink, sw: 3.4 });
    }
  }

  /* the idea */
  if (star) {
    const x = 402 + p.starX, y = 100 + p.starY + (1 - G.bodyH) * 130, k = max(0, p.star);
    add('star', starPath(x, y, 23 * k, p.starR), pal.star, { stroke: pal.star, sw: 5 * k, opacity: k > .02 ? 1 : 0 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, r0 = 34 + 26 * p.rays, len = 15 * sin(PI * clamp(p.rays)); add('ray' + i, `M${f(x + cos(a) * r0)} ${f(y + sin(a) * r0)}L${f(x + cos(a) * (r0 + len))} ${f(y + sin(a) * (r0 + len))}`, 'none', { stroke: pal.star, sw: 6 * sin(PI * clamp(p.rays)) ** .6 || 0, opacity: p.rays > .03 && p.rays < .94 ? 1 : 0 }); }
  }
  return out;
}
const ellipse = (x, y, rx, ry) => `M${f(x - rx)} ${f(y)}A${f(rx)} ${f(ry)} 0 1 1 ${f(x + rx)} ${f(y)}A${f(rx)} ${f(ry)} 0 1 1 ${f(x - rx)} ${f(y)}Z`;
const ellipse2 = (c, rx, ry) => ellipse(c[0], c[1], rx, ry);
const ellipseAt = (c, r) => ellipse(c[0], c[1], max(.01, r), max(.01, r));
export function starPath(cx, cy, r, rot = -10) {
  const P = []; for (let i = 0; i < 10; i++) { const a = rad(rot - 90 + i * 36), q = i % 2 ? r * .5 : r; P.push([cx + cos(a) * q, cy + sin(a) * q]); }
  return 'M' + P.map(pt).join('L') + 'Z';
}

/* ---------- output ---------- */
let uid = 0;
export function toSVG(shapes, { vb = '-110 40 540 600', bg = '', attrs = '' } = {}) {
  const u = 'm' + (++uid); let defs = '', body = '';
  for (const s of shapes) {
    if (s.opacity === 0 || s.d === 'M0 0Z') continue; let c = '';
    if (s.clip) { const id = `${u}-${s.id}`; defs += `<clipPath id="${id}"><path d="${s.clip}"/></clipPath>`; c = ` clip-path="url(#${id})"`; }
    body += `<path d="${s.d}" fill="${s.fill}"${s.stroke && s.stroke !== 'none' ? ` stroke="${s.stroke}" stroke-width="${f(s.sw)}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.opacity != null && s.opacity !== 1 ? ` opacity="${f(s.opacity)}"` : ''}${c}/>`;
  }
  const [x, y, w, h] = vb.split(' ').map(Number);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${attrs}>${defs ? `<defs>${defs}</defs>` : ''}${bg ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;
}

/* ---------- the performer ---------- */
// Every part of him is a spring with its own weight. Moods only set where each part wants to go; the springs decide how it
// gets there, so eyes arrive first, then the head, then the ears, and the tail last.
const SPRING = {            // stiffness (rad/s), damping (1 = no overshoot)
  yaw: [9.5, .78], pitch: [9.5, .74], roll: [8, .6], headX: [10, .7], headY: [13, .42],
  squash: [21, .3], lean: [6.5, .55], gazeX: [38, .95], gazeY: [38, .95],
  topL: [34, .85], topR: [34, .85], botL: [34, .9], botR: [34, .9], slantL: [26, .9], slantR: [26, .9], curveL: [30, .9], curveR: [30, .9], big: [26, .42],
  brow: [24, 1], browL: [25, .5], browR: [25, .5], browLa: [22, .7], browRa: [22, .7],
  mouthX: [16, .7], mouthW: [24, .6], smile: [20, .7], open: [26, .55], purse: [22, .8],
  earL: [19, .5], earR: [19, .5], earLl: [17, .24], earRl: [17, .24],
  star: [17, .34], starX: [9, .6], starY: [9, .5], starR: [11, .3], flick: [7.5, .34], curl: [5, .6],
};
const BASE = { ...REST, flick: 0, curl: 0 }; delete BASE.tail; delete BASE.breath; delete BASE.rays; delete BASE.shadow;
const OPEN = { topL: -.74, botL: 1.3, slantL: .1, curveL: .2, topR: -.74, botR: 1.3, slantR: .1, curveR: .2, big: 1 };
const FACE = { ...OPEN, brow: 0, browL: 0, browLa: 0, browR: 0, browRa: 0, mouthX: 0, mouthW: 1, smile: .5, open: 0, purse: 0 };
/** What each mood asks for. Anything a mood leaves out goes back to rest. */
export const MOODS = {
  neutral: {},
  // one brow up, one down; both eyes up and aside; lips pushed over: turning it over
  think:  { yaw: .24, pitch: -.13, roll: .085, gazeX: .85, gazeY: -.8, topR: -1.25, topL: -.45, botL: .85, slantL: .12, brow: 1, browR: 1.1, browL: .05, browLa: .12, purse: 1, smile: 0, mouthX: .7, earR: .85, lean: 5, curl: .5 },
  weigh:  { yaw: -.27, pitch: .06, roll: -.07, gazeX: -.85, gazeY: .45, topL: -1.1, topR: -.4, botR: .85, slantR: .12, brow: 1, browL: 1.1, browR: .05, browRa: .12, purse: 1, smile: 0, mouthX: -.7, earL: .7, earR: .1, lean: -5, curl: -.35 },
  // both brows knit, eyes narrow, everything drawn in: the breath before the idea
  knit:   { yaw: .1, pitch: .09, roll: .05, gazeX: .3, gazeY: .1, topL: -.2, topR: -.2, botL: .72, botR: .72, slantL: 0, slantR: 0, brow: 1, browL: -.1, browR: -.1, browLa: .04, browRa: .04, purse: 1, mouthW: .8, smile: .05, earLl: 9, earRl: 9, squash: .62, lean: -3, curl: -.7 },
  aha:    { yaw: .17, pitch: -.15, roll: .04, gazeX: .55, gazeY: -.75, big: 1.14, topL: -1.5, topR: -1.5, brow: 1, browL: 1.25, browR: 1.25, open: .7, mouthW: .56, smile: .1, earLl: -5, earRl: -5, squash: -.22, lean: 6, star: 1, curl: .1 },
  happy:  { yaw: .05, pitch: -.04, roll: .08, topL: .1, botL: .1, slantL: 0, curveL: .55, topR: .1, botR: .1, slantR: 0, curveR: .55, smile: 1, open: .46, mouthW: 1.1, earLl: 4, earRl: 4, lean: 3, star: 1, curl: .1 },
  smile:  { smile: .95, mouthW: 1.12, topL: -.66, topR: -.66, botL: 1.02, botR: 1.02, roll: .04 },
  curious:{ yaw: .16, roll: .16, gazeX: .4, topL: -1.1, topR: -1.1, brow: 1, browL: .5, browR: .9, smile: .35, earR: .25, earLl: -3, lean: 7, curl: .5 },
  sleepy: { pitch: .16, roll: -.05, topL: .14, botL: .14, curveL: -.3, topR: .14, botR: .14, curveR: -.3, slantL: 0, slantR: 0, smile: .4, earLl: 13, earRl: 13, squash: .25, lean: -4, curl: -.4 },
};
const DT = 1 / 240, HIST = 512;

export class Mull {
  constructor({ seed = 7, mood = 'neutral', idle = true, scale = 1 } = {}) {
    this.t = 0; this.acc = 0; this.breathRate = 1.9; this.swayRate = 1.75; this.idle = idle; this.scale = scale; this.seed = seed; this.queue = []; this.look = null;
    this.v = { ...BASE }; this.u = {}; this.goal = { ...BASE }; for (const k in BASE) this.u[k] = 0;
    this.hist = new Float32Array(HIST); this.hi = 0; this.blinkAt = 1.4; this.blinkT = -9; this.rayT = -9; this.flutterT = -9; this.flutterS = 1; this.nextEar = 4; this.nextGlance = 3; this.glance = [0, 0]; this.keepStar = false;
    this.mood(mood); for (const k in this.goal) this.v[k] = this.goal[k];
  }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return (this.seed % 100000) / 100000; }
  /** Set a mood; `over` adjusts single parts. */
  mood(name, over = {}) { this.moodName = name; const keep = this.keepStar ? { star: this.goal.star, starX: this.goal.starX, starY: this.goal.starY } : {}; this.goal = { ...BASE, ...FACE, ...keep, ...MOODS[name], ...over }; return this; }
  set(over) { Object.assign(this.goal, over); return this; }
  /** A push: adds speed to a part, for hits, flicks and hops. */
  kick(over) { for (const k in over) this.u[k] += over[k]; return this; }
  blink() { this.blinkT = this.t; return this; }
  rays() { this.rayT = this.t; return this; }
  earFlick(side = 1) { this.flutterT = this.t; this.flutterS = side; return this; }
  /** Look towards a point, -1..1 each way; null to look ahead. Only the eyes and head follow; the mood keeps the face. */
  lookAt(p) { this.look = p; return this; }
  /** Run fn after `s` seconds of his own time. */
  after(s, fn) { this.queue.push([this.t + s, fn]); this.queue.sort((a, b) => a[0] - b[0]); return this; }
  clear() { this.queue.length = 0; return this; }
  /** The studio's signature act: turns it over, weighs it, stalls, gets it. Resolves in about 5.5 s. */
  mullOver({ quick = false, beats = null } = {}) {
    const T = beats || (quick ? [0, .75, 1.35, 1.75, 2.75] : [0, 1.35, 2.35, 3.2, 4.4]);
    this.clear(); this.look = null; this.acting = true; this.keepStar = false; this.set({ star: 0 });
    this.after(T[0], () => { this.blink(); this.after(.07, () => this.mood('think')); });
    if (!quick) this.after(.85, () => this.kick({ browR: 7 }));
    this.after(T[1], () => { this.blink(); this.after(.06, () => this.mood('weigh')); });
    this.after(T[2], () => this.mood('knit'));
    this.after(T[3], () => { this.mood('aha'); this.kick({ squash: -9, headY: -150, flick: 9, starY: 0 }); this.v.starY = 34; this.v.star = 0; this.v.starR = -70; this.goal.starR = 0; this.rays(); });
    this.after(T[4], () => { this.blink(); this.after(.06, () => { this.mood('happy'); this.kick({ flick: -5, headY: 40 }); }); });
    this.after(T[4] + 1.6, () => { this.blink(); this.keepStar = true; this.after(.06, () => { this.mood('smile'); this.acting = false; }); });
    return this;
  }
  hop() { this.kick({ squash: 9, headY: 60, flick: 6 }); this.after(.12, () => this.kick({ squash: -13, headY: -190 })); return this; }

  tick() {
    this.t += DT; while (this.queue.length && this.queue[0][0] <= this.t) this.queue.shift()[1]();
    const g = this.goal, v = this.v, u = this.u; let ex = {};
    if (this.look && !this.acting) { const [x, y] = this.look; ex = { gazeX: clamp(x * 1.7, -1, 1), gazeY: clamp(y * 1.7, -1, 1), yaw: g.yaw * .3 + clamp(x, -1, 1) * .34, pitch: g.pitch * .3 + clamp(y, -1, 1) * .2, roll: g.roll * .5 + x * .05, lean: g.lean + x * 7 }; }
    else if (this.idle && !this.acting) { ex = { gazeX: g.gazeX + this.glance[0], gazeY: g.gazeY + this.glance[1], yaw: g.yaw + this.glance[0] * .16, pitch: g.pitch + this.glance[1] * .08 }; }
    const rollV = u.roll, yawV = u.yaw, hyV = u.headY, leanV = u.lean;
    for (const k in SPRING) {
      const [w, z] = SPRING[k]; const goal = ex[k] ?? g[k]; let a = w * w * (goal - v[k]) - 2 * z * w * u[k];
      if (k === 'earLl') a += (rollV * 260 + hyV * 5 - yawV * 60) * .8;          // ears drag behind the head
      if (k === 'earRl') a += (-rollV * 260 + hyV * 5 + yawV * 60) * .8;
      if (k === 'flick') a += -leanV * .7 - yawV * 1.2;                          // the tail answers the body
      u[k] += a * DT; v[k] += u[k] * DT;
    }
    this.hist[this.hi = (this.hi + 1) % HIST] = v.flick + v.curl;
    if (this.idle) {
      if (!this.acting && this.t > this.blinkAt) { if (this.moodName !== 'sleepy' && this.moodName !== 'happy') this.blink(); this.blinkAt = this.t + (this.rnd() < .18 ? .32 : 2.2 + this.rnd() * 3.4); }
      if (!this.acting && this.t > this.nextEar) { this.earFlick(this.rnd() < .5 ? -1 : 1); this.nextEar = this.t + 4 + this.rnd() * 6; }
      if (!this.acting && this.t > this.nextGlance) { this.glance = this.rnd() < .45 ? [0, 0] : [(this.rnd() - .4) * 1.5, (this.rnd() - .6) * .9]; this.nextGlance = this.t + 1.3 + this.rnd() * 2.8; }
    }
  }
  step(dt) { this.acc += min(dt, .1); while (this.acc >= DT) { this.acc -= DT; this.tick(); } return this; }

  pose() {
    const p = { ...REST, ...this.v }, t = this.t;
    const w = this.breathRate, br = sin(t * w + .45 * sin(t * w)); p.breath = br * .9; p.headY += -br * 1.1;
    p.squash = clamp(p.squash, -1.1, 1.1); p.big = clamp(p.big, .8, 1.3); p.open = max(0, p.open); p.purse = clamp(p.purse);
    p.yaw = clamp(p.yaw, -.4, .4); p.pitch = clamp(p.pitch, -.3, .2);
    // blink: shut fast, open slower
    const b = t - this.blinkT; const c = b < 0 || b > .27 ? 0 : b < .07 ? smoothstep(0, .07, b) : b < .1 ? 1 : 1 - smoothstep(.1, .27, b);
    if (c > 0) for (const s of ['L', 'R']) { p['top' + s] = lerp(p['top' + s], .24, c); p['bot' + s] = lerp(p['bot' + s], .24, c); p['curve' + s] = lerp(p['curve' + s], -.28, c); }
    if (c > 0) p.brow = min(p.brow, 1), p.browL -= c * .25, p.browR -= c * .25;
    const e = t - this.flutterT; if (e > 0 && e < .5) { const q = sin(e * 46) * exp(-e * 9); p[this.flutterS > 0 ? 'earRl' : 'earLl'] += q * 11; p[this.flutterS > 0 ? 'earR' : 'earL'] += abs(q) * .3; }
    p.earL = clamp(p.earL, -.1, 1.1); p.earR = clamp(p.earR, -.1, 1.1); p.earLl = clamp(p.earLl, -16, 24); p.earRl = clamp(p.earRl, -16, 24);
    // the tail: one wave travelling from the root to the tip, arriving later the further it goes
    p.tail = Array.from({ length: TN }, (_, i) => { const k = i / TN, lag = Math.round(i * 5.2), h = this.hist[(this.hi - lag + HIST) % HIST];
      return h * (.008 + .034 * k) + sin(t * this.swayRate - k * 3.4) * (.006 + .02 * k); });
    const r = (t - this.rayT) / .62; p.rays = r > 0 && r < 1 ? 1 - (1 - r) ** 2.6 : 0;
    p.starY += sin(t * 2.1) * 3; p.starR += sin(t * 1.3) * 5 - 6;
    return p;
  }
}

/* ---------- on a page ---------- */
const NS = 'http://www.w3.org/2000/svg';
/** Draw into an <svg>, creating each shape once and afterwards changing only what moved. */
export function mount(el, opts = {}) {
  const nodes = new Map(), defs = document.createElementNS(NS, 'defs'), key = 'mull' + (++uid); el.append(defs);
  const put = (n, k, v) => { if (n.c[k] !== v) { n.c[k] = v; n.e.setAttribute(k, v); } };
  return (pose) => {
    for (const s of draw(pose, opts)) {
      let n = nodes.get(s.id);
      if (!n) {
        const e = document.createElementNS(NS, 'path'); n = { e, c: {} }; el.append(e); nodes.set(s.id, n);
        e.setAttribute('stroke-linecap', 'round'); e.setAttribute('stroke-linejoin', 'round');
        if (s.clip) { const cp = document.createElementNS(NS, 'clipPath'); cp.id = key + s.id; const q = document.createElementNS(NS, 'path'); cp.append(q); defs.append(cp); n.clip = { e: q, c: {} }; e.setAttribute('clip-path', `url(#${cp.id})`); }
      }
      put(n, 'd', s.d); put(n, 'fill', s.fill); put(n, 'opacity', String(f(s.opacity ?? 1)));
      put(n, 'stroke', s.stroke || 'none'); if (s.stroke) put(n, 'stroke-width', String(f(s.sw)));
      if (n.clip) put(n.clip, 'd', s.clip);
    }
  };
}
