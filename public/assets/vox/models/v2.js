/* V2 batch Blocklings models: vine_stalker, ram_brute, star_seer, aurora_queen, thunder_giant, cinder_smith,
   fire_breather, ice_fisher, yeti_cub, kite_kid, mushroom_sage. Format: ../FORMAT.md */
(function () {
'use strict';
if (!window.VOX || !VOX.kit || !VOX.kit.B) return;
const { B, sym, mx, shade, cmix, hash3, clamp, lerp, frac, TAU, E1, E2, E3, GL } = VOX.kit;
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const eOut = t => 1 - (1 - t) * (1 - t), eIn = t => t * t, eInOut = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const bump = (p, a, b) => Math.sin(Math.PI * seg(p, a, b));

// ---------------------------------------------------------------- shared helpers
const P_STD = { legA: [-2, 4, 0], legB: [2, 4, 0], body: [0, 4, 0], head: [0, 10, 0] };
const piv = o => Object.assign({}, P_STD, o);
const XR = (f, a, b) => [Math.min(f(a), f(b)), Math.max(f(a), f(b))];
function legs(V, boot, leg, cuff) {
  V.box(-4, -2, 0, 1, -1, 2, boot, B.legA); V.box(1, 3, 0, 1, -1, 2, boot, B.legB);
  if (cuff != null) { V.box(-4, -2, 1, 1, -1, 2, (x, y, z) => z === 2 || x === -4 || z === -1 ? cuff : undefined, B.legA); V.box(1, 3, 1, 1, -1, 2, (x, y, z) => z === 2 || x === 3 || z === -1 ? cuff : undefined, B.legB); }
  V.box(-3, -2, 2, 3, -1, 0, leg, B.legA); V.box(1, 2, 2, 3, -1, 0, leg, B.legB);
}
// action progress, remembered for the fx hook (hooks run every frame during an action)
function track(A, p, name) { A.__v2 = { p, t: A.t, name }; }
function cur(A) { const s = A.__v2; return s && A.t - s.t < .07 ? s : null; }
// a line of pixel particles in world space, with a sag (tiles)
function line(part, a, b, n, size, c, e = 1, sag = 0) {
  for (let i = 0; i <= n; i++) { const k = i / n; part([lerp(a[0], b[0], k), lerp(a[1], b[1], k) - sag * 4 * k * (1 - k), lerp(a[2], b[2], k)], size, c, e); }
}
// stateless drifting motes in a bone's voxel space: rise > 0 floats up, rise < 0 falls
function motes(t, A, part, bone, at, sp, n, period, rise, cs, size, e = 1, seed = 0, wob = 1.2) {
  for (let i = 0; i < n; i++) {
    const ph = frac(t / period + i / n + seed * .37), h1 = hash3(i, 7, seed + 3) - .5, h2 = hash3(i, 9, seed + 5) - .5;
    const p = [at[0] + h1 * sp[0] + Math.sin(ph * 9 + i * 2) * wob, at[1] + rise * ph + (hash3(i, 4, seed) - .5) * sp[1], at[2] + h2 * sp[2] + Math.cos(ph * 7 + i) * wob];
    const k = ph < .12 ? ph / .12 : ph > .8 ? (1 - ph) / .2 : 1;
    part(A.at(bone, p), size * k, cs[i % cs.length], e);
  }
}
// keep a prop built upright in the hand (staff, sceptre, pole) close to its rest angle while the arm swings,
// so it does not sweep around the shoulder through the head: k = 1 fully upright, < 1 follows the arm a little
function upright(J, arm, prop, rx0, rz0, k = 1) { J[prop].rx -= (J[arm].rx - rx0) * k; J[prop].rz -= (J[arm].rz - rz0) * k; }
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ================================================================ 16 Vine Stalker (fighter, nature)
function buildVine(V, T) {
  const LF = 0x5cb144, LFd = 0x3f8a33, LFl = 0x8fd45f, VEIN = 0xc2ec8a, SK = 0xe3b48c, SH = 0x1b2a1e,
    PT = 0xf590b4, PTl = 0xffd3e3, PTd = 0xd9648f, EY = 0xd9ff7a, EYc = 0xffffff, TU = 0x2f5a3a, TUd = 0x23452c,
    BELT = 0x6b4a2c, BOOT = 0x4b3324, VN = 0x4f9a3a, VNd = 0x3a7a2c, TH = 0xeadcae, MO = 0x6a2f2a;
  legs(V, BOOT, TUd, LFd);
  // leafy tunic: skirt of leaf tabs, belt, team sash
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y === 6 ? BELT : y <= 5 ? (hash3(x, y, z) < .2 ? LFd : LF) : (hash3(x, y, z) < .1 ? TUd : TU), B.body);
  V.box(-5, 4, 3, 3, -4, 3, (x, y, z) => ((x + z) & 1) ? (hash3(x, 3, z) < .5 ? LF : LFd) : undefined, B.body);
  V.set(-1, 6, 3, 0xd8a64a, B.body, GL); V.set(0, 6, 3, 0xd8a64a, B.body, GL);
  for (let y = 7; y <= 9; y++) { V.set(y - 9, y, 3, T, B.body); V.set(y - 8, y, 3, shade(T, .85), B.body); }
  // leaf mantle collar
  V.box(-6, 5, 9, 10, -5, 4, (x, y, z) => { const edge = x === -6 || x === 5 || z === -5 || z === 4; if (y === 10) return edge ? undefined : LFd; return edge && ((x + z) & 1) ? undefined : (hash3(x, y, z) < .3 ? LFl : LF); }, B.body);
  // arms: leaf sleeves, vine wraps, bare hands
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 7, 9, -1, 0, (x, y) => y === 7 ? LFd : LF, arm);
    V.box(a0, a1, 5, 6, -1, 0, (x, y, z) => (y + z) & 1 ? VN : BELT, arm);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 3, 4, -1, 1, SK, arm);
  });
  // hood: leaf green with light veins running down and back, a serrated hem
  const vein = (x, y, z) => (x === -7 || x === 6) ? (((y + (z >> 1)) & 3) === 0 && z < 5) : z === -7 ? (x === -1 || x === 0 || ((y + Math.abs(x + .5) | 0) & 3) === 0) : false;
  V.box(-7, 6, 10, 20, -7, 6, (x, y, z) => vein(x, y, z) ? LFl : (y === 10 ? LFd : LF), B.head);
  V.box(-7, 6, 9, 9, -7, 6, (x, y, z) => (x === -7 || x === 6 || z === -7) && ((x + z) & 1) ? LFd : undefined, B.head);
  V.box(-5, 4, 11, 18, 6, 6, null, B.head);
  V.box(-7, 6, 10, 20, 6, 6, (x, y) => (x <= -6 || x >= 5 || y >= 19 || y === 10) ? LFd : undefined, B.head);
  V.paint('z', 5, -5, 18, [
    'SSSSSSSSSS',
    'SSSSSSSSSS',
    'SEeSSSSEeS',
    'SEESSSSEES',
    'ssssssssss',
    'sssssmssss',
    'ssmmmmssss',
    'ssssssssss',
  ], { S: SH, E: [EY, E3], e: [EYc, E3], s: SK, m: MO }, B.head);
  // petal half mask, protruding
  V.paint('z', 6, -6, 19, [
    '.l........l.',
    'lPPPl..lPPPl',
    'PPPPPPPPPPPP',
    'PP..PPPP..PP',
    'PP..PPPP..PP',
    '.PPPdPPdPPP.',
    '..dP....Pd..',
  ], { P: [PT, GL], l: [PTl, GL], d: [PTd, GL] }, B.head);
  V.set(-1, 17, 7, LFl, B.head, E1); V.set(0, 17, 7, LF, B.head, E1); V.set(-1, 18, 7, LFl, B.head, E1);
  sym(V, (s, f) => { V.set(f(-7), 17, 6, PT, B.head, GL); V.set(f(-8), 18, 6, PTl, B.head, GL); V.set(f(-7), 18, 6, PT, B.head, GL); });
  // leaf ears on the hood sides, flaring out and up
  sym(V, (s, f) => {
    const c = (x, y, z, col) => V.set(f(x), y, z, col, B.head);
    for (let y = 14; y <= 17; y++) for (let z = -3; z <= 1; z++) if (!(y === 17 && z === 1) && !(y === 14 && z === -3)) c(-8, y, z, z === -1 ? VEIN : LF);
    for (let y = 16; y <= 19; y++) for (let z = -3; z <= 0; z++) if (!(y === 19 && z !== -2)) c(-9, y, z, z === -1 && y < 19 ? VEIN : LF);
    c(-10, 19, -2, LFl); c(-10, 20, -2, LFl); c(-10, 18, -1, LF);
  });
  // big leaf point sweeping up and back (the lower layers on the head, the tip on `extra` so it bobs)
  const lay = [[21, -6, 5, -6, 5], [22, -5, 4, -6, 2], [23, -4, 3, -7, -1], [24, -3, 2, -8, -3], [25, -2, 1, -9, -5], [26, -1, 0, -10, -7], [27, -1, 0, -10, -9]];
  for (const [y, x0, x1, z0, z1] of lay) V.box(x0, x1, y, y, z0, z1, (x, yy, z) => {
    const edge = x === x0 || x === x1 || z === z0 || z === z1;
    if (edge && yy < 26 && ((x + z) & 1) && (z === z0 || x === x0 || x === x1)) return undefined;
    return (x === -1 || x === 0) ? VEIN : edge ? LFd : (((Math.abs(x + .5) + z) | 0) % 3 === 0 ? LFl : LF);
  }, y >= 24 ? B.extra : B.head);
  // whip handle (prop) + three vine segments chained d1 -> d2 -> d3 so the vine sways like a living thing
  V.box(-6, -6, 4, 4, -2, 4, (x, y, z) => V.has(x, y, z) ? undefined : z === -2 ? PT : (z & 1) ? BELT : VNd, B.prop);
  V.box(-6, -6, 4, 4, 5, 7, VN, B.d1); V.set(-7, 5, 6, LF, B.d1); V.set(-6, 5, 7, TH, B.d1);
  V.box(-6, -6, 4, 4, 8, 10, (x, y, z) => z === 9 ? VNd : VN, B.d2); V.set(-5, 5, 9, LFl, B.d2); V.set(-6, 3, 10, TH, B.d2);
  V.box(-6, -6, 4, 4, 11, 13, VN, B.d3); V.set(-7, 4, 12, LF, B.d3); V.set(-6, 5, 13, TH, B.d3);
  V.set(-6, 4, 14, PT, B.d3, E2); V.set(-6, 5, 14, PTl, B.d3, E2); V.set(-6, 4, 15, PTd, B.d3, E1); V.set(-7, 4, 14, PT, B.d3, E2);
  return { pal: [LF, PT, TU, T, VN, EY] };
}
const VINE_DROOP = [.85, .55, .5];
VOX.define('vine_stalker', {
  name: 'Vine Stalker', cls: 'fighter', element: 'nature', height: 27,
  pivots: piv({ armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 4.5, .5], extra: [-.5, 23.5, -4], d1: [-5.5, 4.5, 5], d2: [-5.5, 4.5, 8], d3: [-5.5, 4.5, 11] }),
  parents: { d1: 'prop', d2: 'd1', d3: 'd2' },
  build: (V, K, T) => buildVine(V, T),
  eyes: { boxes: [[-4, -3, 15, 16, 5, 5], [2, 3, 15, 16, 5, 5]], lid: 0x1b2a1e },
  idle: { pose: { armA: { rx: -.3 }, prop: { rx: -.35 }, armB: { rz: .08 } }, extraSwing: .5, bob: { extra: { rx: .06, rate: .7 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'swing', sparks: [0x9fe870, 0xffd3e3, 0xffffff] },
  super: { style: 'spin', sparks: [0x9fe870, 0xf590b4, 0xffffff] },
  glows: [{ bone: 'head', at: [-3, 16, 5.8], r: .07, color: [.8, 1, .45], a: .6 }, { bone: 'head', at: [3, 16, 5.8], r: .07, color: [.8, 1, .45], a: .6 }, { bone: 'd3', at: [-5.5, 4.5, 14.5], r: .09, color: [1, .5, .7], a: .55 }],
  hooks: {
    idle(J, t, A) {
      const w = t * 2.2;
      for (let i = 0; i < 3; i++) { const b = J['d' + (i + 1)]; b.rx = VINE_DROOP[i] + (.1 + .05 * i) * Math.sin(w - i * .9); b.ry = (.12 + .1 * i) * Math.sin(w * .63 - i * .8); }
      // every few seconds the vine flicks up by itself, like it is sniffing the air
      const fp = frac(t / 5.7 + .3);
      if (fp < .16) { const k = Math.sin(fp / .16 * Math.PI); J.d1.rx -= .7 * k; J.d2.rx -= .6 * Math.sin(Math.min(1, fp / .16 * 1.2) * Math.PI); J.d3.rx -= .9 * k; J.armA.rx -= .15 * k; }
    },
    attack(J, p, A) {
      track(A, p, 'attack');
      // side-arm whip crack: the arm winds back and out, then snaps forward below the wide hood (never overhead)
      { const w = eOut(seg(p, 0, .38)), s = eIn(seg(p, .38, .5)), r = eInOut(seg(p, .5, 1)), a0 = -.42;
        J.armA.rx = lerp(lerp(lerp(a0, .55, w), -1.15, s), a0, r); J.armA.rz = lerp(lerp(-.06, -.75, w), -.35, s) * (1 - r) - .06 * r; }
      const lagK = eOut(seg(p, 0, .38)) * (1 - seg(p, .38, .48)), crack = bump(p, .36, .8);
      for (let i = 0; i < 3; i++) { const b = J['d' + (i + 1)]; b.rx = lerp(b.rx + .5 * lagK, -.12 * (i + 1) * .6, crack); b.ry *= 1 - crack; }
    },
    super(J, p, A) {
      track(A, p, 'super');
      const k = bump(p, .05, .95);
      for (let i = 0; i < 3; i++) { const b = J['d' + (i + 1)]; b.rx = lerp(b.rx, -.05, k); b.ry = lerp(b.ry, .25, k); }
      J.prop.rx = lerp(J.prop.rx, 0, k); J.armA.rx += .2 * k;   // whip streams straight out from the arm, arm a little lower: clear of the hood
    },
    impact(k, A, st, action) {
      if (action === 'super') A.burst(A.at('fig', [0, 6, 0]), 26, [0x5cb144, 0x8fd45f, 0xf590b4, 0xffd3e3], { speed: 2.4, up: .35, gravity: 1.5, life: .8, size: .045 });
      else A.burst(A.forward(.75, .3), 8, [0x8fd45f, 0xf590b4], { speed: 1, life: .5 });
    },
    fx(t, A, part, glow) {
      // petals drifting off the mask and leaf hood
      motes(t, A, part, 'head', [0, 22, -2], [12, 2, 10], 3, 4.2, -26, [0xf590b4, 0x8fd45f, 0xffd3e3], .7, 0, 2, 2);
      const s = cur(A);
      if (s && s.name === 'super' && s.p > .15 && s.p < .9 && Math.random() < .7) A.burst(A.at('d3', [-5.5, 4.5, 14.5]), 1, [0x8fd45f, 0xf590b4], { speed: .3, life: .5, gravity: .5, size: .03 });
    },
  },
});

// ================================================================ 17 Ram Brute (tank, stone)
function sweep(V, part, path, r0, r1, f, colFn, skip, xs = 1) {
  const pts = [];
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, a = path[i], b = path[i + 1]; pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), (i + t) / (path.length - 1)]); }
  for (const [px, py, pz, t] of pts) {
    const r = lerp(r0, r1, t);
    for (let x = Math.floor(px - r); x <= Math.ceil(px + r); x++) for (let y = Math.floor(py - r); y <= Math.ceil(py + r); y++) for (let z = Math.floor(pz - r); z <= Math.ceil(pz + r); z++) {
      if (Math.hypot((x + .5 - px) / xs, y + .5 - py, z + .5 - pz) > r) continue;
      if (skip && skip(x, y, z)) continue;
      const c = colFn(x, y, z, t); if (c == null) continue;
      if (!V.has(f(x), y, z) || c[2]) V.set(f(x), y, z, c[0], part, c[1] || 0);
    }
  }
}
function buildRam(V, T) {
  const SK = 0xc98a62, SKd = 0xa86e4c, ST = 0x86848c, STd = 0x66646d, STl = 0xa3a1a8, HO = 0xf0dfb4, HOd = 0xc4a46e, HOk = 0x9a7c4e,
    FUR = 0x7a5236, FURd = 0x5a3b25, FURl = 0x936646, AMB = 0xffb54a, AMBc = 0xffe2a0, BOOT = 0x4a3a30, K = 0x24160f, W = 0xffffff, GOLD = 0xe7b347, M = 0x6b2a20;
  // stone-shod boots, fur leggings
  V.box(-5, -2, 0, 1, -2, 2, (x, y, z) => y === 1 && z === 2 ? STd : BOOT, B.legA); V.box(1, 4, 0, 1, -2, 2, (x, y, z) => y === 1 && z === 2 ? STd : BOOT, B.legB);
  V.box(-4, -2, 2, 3, -1, 1, (x, y, z) => hash3(x, y, z) < .3 ? FURd : FUR, B.legA); V.box(1, 3, 2, 3, -1, 1, (x, y, z) => hash3(x, y, z) < .3 ? FURd : FUR, B.legB);
  // barrel torso: bare chest, fur belt, stone buckle, team loincloth
  V.box(-5, 4, 4, 9, -3, 2, (x, y, z) => y <= 5 ? (hash3(x, y, z) < .25 ? FURd : FUR) : y === 6 ? FURd : (z === 2 && y === 8 && (x === -3 || x === 2) ? SKd : SK), B.body);
  V.box(-2, 1, 5, 7, 3, 3, (x, y) => (y === 6 && (x === -1 || x === 0)) ? AMB : ST, B.body, GL); V.set(-1, 6, 3, AMB, B.body, E2); V.set(0, 6, 3, AMB, B.body, E2);
  V.box(-2, 1, 2, 4, 3, 3, (x, y) => y === 2 ? shade(T, .8) : T, B.body);
  V.box(-6, 5, 9, 10, -4, 3, (x, y, z) => { const e = x === -6 || x === 5 || z === -4 || z === 3; return y === 10 && e ? undefined : (hash3(x, y, z) < .3 ? FURl : FUR); }, B.body);
  // arms: huge stone pauldrons, bare arms, stone bracers, big fists
  sym(V, (s, f) => {
    // pauldrons sit one row lower and their inner top edge is cut, so they never grind into the helm's cheek guards
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -9, -6);
    V.box(a0, a1, 7, 10, -2, 2, (x, y, z) => {
      const ox = s < 0 ? x === a0 : x === a1, ix = s < 0 ? x === a1 : x === a0; if ((y === 10 && ox && Math.abs(z) === 2) || (ix && (y >= 9 || z >= 1))) return undefined;
      return y === 7 ? STd : (y === 10 ? STl : (hash3(x, y, z) < .12 ? STl : ST));
    }, arm, GL);
    V.set(s < 0 ? a0 - 1 : a1 + 1, 9, 0, STd, arm); V.set(s < 0 ? a0 - 1 : a1 + 1, 8, 0, STd, arm);
    [a0, a1] = XR(f, -8, -6); V.box(a0, a1, 6, 6, -1, 1, SK, arm);
    V.box(a0, a1, 4, 5, -1, 1, (x, y) => y === 5 ? STl : ST, arm, GL);
    [a0, a1] = XR(f, -9, -6); V.box(a0, a1, 1, 3, -1, 2, (x, y, z) => z === 2 && y >= 2 ? STd : SK, arm);
  });
  // head: face below a stone ram helm
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => y >= 17 || x === -6 || x === 5 || z === -6 ? (hash3(x, y, z) < .1 ? STl : ST) : SK, B.head, 0);
  V.box(-7, 6, 17, 20, -7, 6, (x, y, z) => y === 17 ? STd : (hash3(x, y, z) < .14 ? STl : ST), B.head);
  V.box(-6, 5, 21, 21, -6, 5, (x, y, z) => hash3(x, y, z) < .14 ? STl : ST, B.head);
  V.box(-1, 0, 22, 22, -5, 4, STd, B.head);
  V.box(-7, -7, 11, 16, -3, 3, (x, y) => y === 11 ? STd : ST, B.head); V.box(6, 6, 11, 16, -3, 3, (x, y) => y === 11 ? STd : ST, B.head);
  V.paint('z', 7, -2, 20, [
    '.a.',
    'aca',
    '.a.',
  ], { a: [AMB, E3], c: [AMBc, E3] }, B.head);
  V.box(-3, 2, 18, 20, 6, 6, STl, B.head);
  V.paint('z', 5, -6, 16, [
    'sbbbbssbbbbs',
    'ssskwsskwsss',
    'ssskksskksss',
    'sssssnnsssss',
    'ssmmmmmmmmss',
    'sssmttttmsss',
  ], { s: SK, b: 0x3a2418, k: K, w: W, n: SKd, m: M, t: W }, B.head);
  V.box(-2, 1, 13, 14, 6, 6, (x, y) => (y === 13 && (x === -2 || x === 1)) ? 0x5a2e22 : SKd, B.head); // broad snout
  V.box(-1, 0, 12, 12, 7, 7, GOLD, B.head, GL); V.set(-2, 12, 6, GOLD, B.head, GL); V.set(1, 12, 6, GOLD, B.head, GL); // nose ring
  V.box(-6, -4, 17, 17, 6, 6, STd, B.head); V.box(3, 5, 17, 17, 6, 6, STd, B.head); // brow ridge
  // curled ram horns: out, back, down and forward around the ear
  const path = [[-6.2, 20.2, 1], [-8, 21.8, -.5], [-9.4, 21.2, -2.9], [-9.8, 18.6, -4.1], [-9.6, 15.9, -3.3], [-9.2, 14.1, -1], [-8.8, 13.9, 1.7], [-8.4, 15.4, 3.5]];
  sym(V, (s, f) => sweep(V, B.head, path, 2.5, 1, f, (x, y, z, t) => [t > .9 ? HOk : (Math.floor(t * 22) % 3 === 0 ? HOd : HO), GL, false], (x) => x >= -6, .72));
  return { pal: [ST, HO, SK, T, FUR, AMB] };
}
VOX.define('ram_brute', {
  name: 'Ram Brute', cls: 'tank', element: 'stone', height: 23, scale: 1.05,
  pivots: piv({ armA: [-7, 9.5, 0], armB: [7, 9.5, 0], prop: [-7.5, 2.5, .5], prop2: [7.5, 2.5, .5] }),
  build: (V, K, T) => buildRam(V, T),
  eyes: { boxes: [[-3, -2, 14, 15, 5, 5], [1, 2, 14, 15, 5, 5]], lid: 0xc98a62 },
  idle: { breathe: 1.2, rate: .9, pose: { armA: { rz: -.12 }, armB: { rz: .12 }, body: { rx: .06 } } },
  attack: { style: 'bash', sparks: [0xffb54a, 0xffe2a0, 0xffffff] },
  super: { style: 'custom', time: 1.4, impacts: [.48] },
  glows: [{ bone: 'head', at: [-.5, 20, 6.5], r: .1, color: [1, .65, .2], a: .5, flicker: .3 }],
  particles: [{ kind: 'smoke', bone: 'head', at: [-.5, 12, 7.5], spread: [3, 0, 1], count: 3, rise: 5, speed: 1.4, colors: [0xeeeae4, 0xd9d4cc], emissive: 0, size: .9 }],
  hooks: {
    idle(J, t, A) {
      // paws the ground every few seconds, head down, ready to charge
      const c = frac(t / 5.2 + .4);
      if (c < .3) {
        const k = bump(c, 0, .3), sc = Math.sin(seg(c, .03, .27) * Math.PI * 3);
        J.legA.rx = -.15 * k + .55 * sc * k; J.legA.tz = -.6 * sc * k; J.head.rx += .14 * k; J.body.rx += .16 * k; J.armA.rx -= .25 * k; J.armB.rx -= .25 * k;
      }
    },
    attack(J, p, A) { const k = bump(p, .15, .7); J.head.rx += .2 * k; J.body.rx += .25 * k; J.armA.rx -= .4 * k; J.armB.rx = Math.max(J.armB.rx, -.95); },   // shoulder-led charge: the arm stays low so the pauldron stays off the helm
    fidget(J, p, A, kind) { if (kind === 'glance') J.head.ry *= .5; },   // the horned helm turns less, clear of the pauldrons
    hop(J, p) { if (p > .2 && p < .8) { const s = Math.sin((p - .2) / .6 * Math.PI); J.armA.rz += .35 * s; J.armB.rz -= .35 * s; } },   // heavy: barely flaps its arms
    super(J, p, A) {
      track(A, p, 'super');
      const crouch = eOut(seg(p, 0, .22)) * (1 - seg(p, .22, .3)), dash = eIn(seg(p, .22, .48)), back = eInOut(seg(p, .62, 1));
      J.fig.tz = (-2.5 * crouch + 17 * dash) * (1 - back);
      J.fig.sy *= 1 - .1 * crouch; J.fig.sx *= 1 + .05 * crouch;
      const run = (seg(p, .2, .5) > 0 && p < .5) ? Math.sin(p * 60) : 0;
      J.legA.rx = .9 * run; J.legB.rx = -.9 * run;
      const head = Math.max(crouch, dash) * (1 - back);
      J.head.rx += .3 * head; J.body.rx += .4 * head; J.armA.rx = -.6 * head + .3 * run; J.armB.rx = -.6 * head - .3 * run;
      const st = bump(p, .48, .6); J.fig.sy *= 1 - .12 * st; J.fig.sx *= 1 + .08 * st;
      return .25 * bump(p, .62, .9);
    },
    impact(k, A, st, action) {
      if (action !== 'super') { A.burst(A.forward(.35, .05), 6, 'dust', { speed: .7, size: .04, life: .5 }); return; }
      const p = A.forward(.75, .15);
      A.burst(p, 22, [0xffb54a, 0xffe2a0, 0xffffff], { speed: 2.2, up: .7, size: .04, life: .55 });
      A.burst(p, 16, [0x9c968c, 0x7a746b, 0xbab4a9], { speed: 1.6, up: 1.1, size: .06, life: .9, gravity: 5 });
      A.burst(p, 10, 'dust', { speed: 1, size: .06, life: .7, gravity: 1 });
    },
    fx(t, A, part, glow) {
      const c = frac(t / 5.2 + .4), n = Math.floor(seg(c, .03, .27) * 3 + .5);
      if (c < .3 && n !== A.__scr) { A.__scr = n; if (n > 0) A.burst(A.at('legA', [-3, 0, 3]), 3, 'dust', { speed: .5, size: .035, life: .5, gravity: 2 }); }
      const s = cur(A);
      if (s && s.p > .22 && s.p < .5 && Math.random() < .6) A.burst(A.at('fig', [0, 0, -2]), 1, 'dust', { speed: .3, size: .05, life: .6, gravity: .5 });
    },
  },
});

// ================================================================ 18 Star Seer (caster, shadow)
const SEER_C = [-.5, 6, 10]; // crystal ball centre: in front of the veil, clear of the face when the head peers down
function buildSeer(V, T) {
  const RB = 0x2c2a5e, RBd = 0x201e48, RBl = 0x3d3a80, STR = 0xfff2b0, GOLD = 0xf3c14e, GOLDd = 0xc9962e, VL = 0x8a5be0, VLd = 0x6a3fc0, VLl = 0xa982f0,
    SK = 0xe8b494, SH = 0x17142e, EY = 0xf2e2ff, EYc = 0xffffff, BL = 0xb48cff, BLl = 0xe2d4ff, BLt = 0x8fe6ff, BOOT = 0x2a2238;
  const starry = (x, y, z, base) => { const h = hash3(x, y, z); return h < .06 ? [STR, E2] : h < .1 ? [RBl, 0] : [base, 0]; };
  // slippers peeking out of a long starry robe
  V.box(-4, -2, 0, 1, 2, 4, BOOT, B.legA); V.box(1, 3, 0, 1, 2, 4, BOOT, B.legB); V.set(-3, 1, 5, GOLD, B.legA, GL); V.set(2, 1, 5, GOLD, B.legB, GL);
  V.box(-5, 4, 2, 9, -4, 3, (x, y, z) => (x === -5 || x === 4) ? undefined : starry(x, y, z, RB)[0], B.body);
  V.box(-6, 5, 0, 1, -5, 4, (x, y, z) => y === 0 ? GOLDd : RB, B.body);
  V.tint(-6, 5, 0, 9, -5, 4, (x, y, z, c) => { const h = hash3(x, y, z); return c === RB && h < .07 ? [STR, E2] : undefined; });
  V.box(-4, 3, 6, 6, -4, 3, (x, y, z) => (z === 3 && (x === -1 || x === 0)) ? T : GOLD, B.body, GL);
  V.box(-1, 0, 2, 5, 4, 4, (x, y) => y === 2 ? shade(T, .8) : T, B.body);
  // high collar
  V.box(-6, 5, 9, 10, -5, 4, (x, y, z) => { const e = x === -6 || x === 5 || z === -5 || z === 4; return y === 10 && e && z !== -5 ? undefined : y === 9 && (x < -4 || x > 3) ? undefined : RBd; }, B.body);
  // bell sleeves + hands
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 7, 9, -1, 0, RB, arm);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 4, 6, -2, 1, (x, y) => y === 4 ? GOLD : RBl, arm);
    [a0, a1] = XR(f, -6, -5); V.box(a0, a1, 2, 3, -1, 0, SK, arm);
  });
  // hood, shadowed face strip with glowing eyes, coin band, violet veil
  V.box(-7, 6, 10, 21, -7, 6, (x, y, z) => starry(x, y, z, RB)[0], B.head);
  V.tint(-7, 6, 10, 21, -7, 6, (x, y, z, c) => c === STR ? [STR, E2] : undefined);
  // warm face flush with the hood front, framed by a violet rim
  V.paint('z', 6, -5, 17, [
    'kkkksskkkk',
    'sEessssEes',
    'sEEssssEEs',
    'sEEssssEEs',
    'rssssssssr',
    'ssssssssss',
    'ssssssssss',
    'ssssssssss',
  ], { s: SK, k: 0x3a2a4a, E: [EY, E3], e: [EYc, E3], r: 0xe8907a }, B.head);
  V.box(-7, 6, 10, 21, 6, 6, (x, y) => (x <= -6 || x >= 5 || y >= 18) ? VLd : undefined, B.head);
  // coin band across the brow, flush with the hood so it never hides the eyes
  V.box(-7, 6, 18, 19, 6, 6, (x, y) => y === 19 ? ((x & 1) ? GOLD : GOLDd) : ((x & 1) ? GOLD : VLd), B.head, GL);
  V.box(-7, 6, 20, 20, 6, 6, GOLDd, B.head, GL);
  // veil over the lower face only, with a coin fringe
  V.paint('z', 7, -5, 13, [
    '.VVVVVVVV.',
    '.VlVVVVlV.',
    '.VVVVVVVV.',
    '..VVVVVV..',
    '..c.cc.c..',
  ], { V: VL, l: VLl, c: [GOLD, GL] }, B.head);
  // pointed hood tip with a crescent moon (extra: sways)
  V.box(-5, 4, 22, 22, -5, 3, RB, B.head); V.box(-3, 2, 23, 23, -4, 0, RBd, B.head);
  V.paint('z', -2, -3, 28, [
    '.mm..',
    'mm...',
    'm....',
    'mm..m',
    '.mmm.',
  ], { m: [GOLD, E1 | GL] }, B.extra);
  V.paint('z', -1, -3, 28, ['.mm..', 'mm...', 'm....', 'mm..m', '.mmm.'], { m: [GOLDd, GL] }, B.extra);
  // crystal ball (d1): floats between the hands
  const C = SEER_C;
  for (let x = -5; x <= 4; x++) for (let y = 1; y <= 11; y++) for (let z = 5; z <= 15; z++) {
    const d = Math.hypot(x + .5 - C[0], y + .5 - C[1], z + .5 - C[2]); if (d > 3.4) continue;
    const hl = (x === -2 && y === 9 && z >= 9) || (x === -3 && y === 8 && z >= 9), core = d < 1.8, sw = Math.sin((x + .5) * 1.3 + (y + .5) * .9 - (z + .5) * .7) > .55;
    V.set(x, y, z, hl ? 0xffffff : core ? BLl : sw ? BLt : BL, B.d1, (core || hl) ? E3 : E2 | GL);
  }
  return { pal: [RB, VL, GOLD, T, BL, EY] };
}
VOX.define('star_seer', {
  name: 'Star Seer', cls: 'caster', element: 'shadow', height: 28,
  pivots: piv({ armA: [-5, 9.5, 0], armB: [5, 9.5, 0], extra: [-.5, 24, -1.5], d1: SEER_C }),
  build: (V, K, T) => buildSeer(V, T),
  eyes: { boxes: [[-4, -3, 14, 16, 6, 6], [2, 3, 14, 16, 6, 6]], lid: 0xb88470 },
  idle: { breathe: .8, pose: { armA: { rx: -.86, rz: .1 }, armB: { rx: -.86, rz: -.1 } }, bob: { extra: { rz: .12, rate: .5 }, d1: { ty: .7, rate: .45 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'cast', projectile: {
    build(V) { V.paint('z', 0, -2, 2, ['..s..', 'sssss', '.sws.', 'ss.ss'], { s: [0xffe27a, 3], w: [0xffffff, 3] }, 0); V.box(-1, 1, 0, 1, 1, 1, 0xc8b4ff, 0, 3); },
    spin: 'tumble', size: 1.2, glow: { r: .16, color: 0xc8a0ff }, trail: [0xffe27a, 0xc8b4ff, 0xffffff], burst: [0xffe27a, 0xc8b4ff, 0xffffff] },
    from: { bone: 'd1', at: SEER_C }, flight: .45, arc: .3 },
  super: { style: 'bigcast', impacts: [.62, .7, .78], projSize: .5, flight: .5 },
  glows: [{ bone: 'd1', at: SEER_C, r: .26, color: [.7, .5, 1], a: .55, flicker: .3 }, { bone: 'head', at: [-3, 15.5, 7], r: .1, color: [.85, .65, 1], a: .75 }, { bone: 'head', at: [3, 15.5, 7], r: .1, color: [.85, .65, 1], a: .75 }],
  particles: [
    { kind: 'orbit', bone: 'd1', at: SEER_C, spread: [6, 3, 0], count: 4, speed: .7, colors: [0xffe27a, 0xffffff, 0xc8b4ff], size: .7 },
    { kind: 'spark', bone: 'extra', at: [-1, 26.5, -1.5], spread: [5, 6, 1], count: 2, chance: .7, colors: [0xffe27a, 0xffffff], size: .6 },
  ],
  hooks: {
    idle(J, t, A) {
      // hands circle around the ball, the ball turns slowly
      const w = t * 1.6; J.armA.rx += .08 * Math.sin(w); J.armA.rz += .08 * Math.cos(w); J.armB.rx += .08 * Math.sin(w + Math.PI); J.armB.rz -= .08 * Math.cos(w + Math.PI);
      J.d1.ry = t * .8;
      // peers into the ball: the ball drifts forward as the head dips so the veil never sinks into it
      const c = frac(t / 6.3 + .2); if (c < .22) { const k = bump(c, 0, .22); J.head.rx += .13 * k; J.body.rx += .08 * k; J.d1.tz += 1.6 * k; J.d1.ty -= .5 * k; const g = 1 + .12 * k; J.d1.sx *= g; J.d1.sy *= g; J.d1.sz *= g; }
    },
    attack(J, p, A) {
      const k = bump(p, .1, .7); J.d1.ty += 2 * k; J.d1.tz += 1.5 * k;
      // hands stay on the ball (no overhead raise through the wide hood): lift, then push forward
      const up = bump(p, 0, .62), push = bump(p, .45, .9);
      J.armA.rx = -1.02 - .15 * up - .1 * push; J.armA.rz = .04 - .14 * up; J.armB.rx = -1.02 - .15 * up - .1 * push; J.armB.rz = -.04 + .14 * up;
    },
    super(J, p, A) {
      track(A, p, 'super');
      // the ball floats up over the brim, in front of the hood; arms open wide in a V below it
      const k = bump(p, .05, .97), o = eOut(Math.min(1, k * 1.6)); J.d1.ty += 20 * k; J.d1.tz += 2.6 * o; const g = 1 + .2 * k; J.d1.sx *= g; J.d1.sy *= g; J.d1.sz *= g; J.head.rx -= .12 * k;
      J.armA.rx = lerp(-1.02, -1.2, k); J.armA.rz = lerp(.04, -1.15, o); J.armB.rx = lerp(-1.02, -1.2, k); J.armB.rz = lerp(-.04, 1.15, o);
      return .22 * k;
    },
    impact(k, A, st, action) {
      if (action !== 'super') return;
      const p = A.forward(1.15 + (k - 1) * .12, 1.05 + k * .08);
      A.burst(p, 14, [0xffe27a, 0xffffff, 0xc8b4ff], { speed: .6, up: -1.6, gravity: 2.5, size: .04, life: .8 });
    },
    fx(t, A, part, glow) {
      const s = cur(A);
      if (s && s.p > .1 && s.p < .9) { glow(A.at('d1', SEER_C), .35, [.6, .4, 1], .4); if (Math.random() < .5) A.burst(A.at('d1', SEER_C), 1, [0xffe27a, 0xffffff], { speed: .9, life: .4, gravity: -.5, size: .03 }); }
    },
  },
});

// ================================================================ 19 Aurora Queen (caster, frost)
const AUR = [[.37, .96, .69], [.25, .85, .82], [.42, .55, 1], [.63, .44, 1], [1, .5, .78]];
function aurora(u) { u = frac(u) * AUR.length; const i = Math.floor(u) % AUR.length, k = clamp(u - Math.floor(u), 0, 1), a = AUR[i], b = AUR[(i + 1) % AUR.length]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
const hexOf = c => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255);
function buildAurora(V, T) {
  const SK = 0xf6e0d6, HR = 0xf2f8ff, HRd = 0xb9d2f4, GW = 0x6f9be6, GWd = 0x5379c8, GWl = 0xa9c8f6, SIL = 0xd6e2f2, ICE = 0xa8f0ff, ICEd = 0x5fd0f6, ICEc = 0xffffff,
    K = 0x2a3a6a, EYc = 0x7fd0ff, CH = 0xf7b6c4, M = 0xc0607a, SHOE = 0x9fb8e0;
  V.box(-4, -2, 0, 1, 3, 5, SHOE, B.legA); V.box(1, 3, 0, 1, 3, 5, SHOE, B.legB);
  // gown with snowflake sparkle, silver belt, team brooch
  V.box(-5, 4, 2, 9, -4, 3, (x, y, z) => (x === -5 || x === 4) ? undefined : y === 6 ? SIL : (hash3(x, y, z) < .07 ? GWl : (y < 6 && ((x + y) & 3) === 0 && z === 3 ? GWl : GW)), B.body);
  V.box(-6, 5, 0, 1, -5, 4, (x, y, z) => y === 0 ? GWd : GW, B.body);
  V.set(-1, 6, 4, T, B.body, GL); V.set(0, 6, 4, T, B.body, GL); V.set(-1, 7, 4, shade(T, .8), B.body); V.set(0, 5, 4, shade(T, .8), B.body);
  V.box(-6, 5, 9, 9, -5, 4, (x, y, z) => (x + z) & 1 ? ICE : SIL, B.body, GL);
  // arms
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 6 ? GWd : GW, arm);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 4, 5, -1, 1, GWl, arm);
    [a0, a1] = XR(f, -6, -5); V.box(a0, a1, 2, 3, -1, 0, SK, arm);
  });
  // head: long frost-white hair framing the face
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => (x === -6 || x === 5 || z <= -4 || y >= 19) ? (hash3(x, y, z) < .25 ? HRd : HR) : SK, B.head);
  V.box(-7, 6, 8, 18, -7, -3, (x, y, z) => (x === -7 || x === 6 || z === -7) ? (((x + y) & 3) === 0 ? HRd : HR) : undefined, B.head);
  V.box(-6, 5, 18, 19, 5, 5, (x, y) => (x <= -4 || x >= 3 || y === 19) ? HR : undefined, B.head);
  V.paint('z', 5, -6, 17, [
    'H..........H',
    'HsKKssssKKsH',
    'Hskwsssskwsh',
    'Hskcssssksch',
    'Hrsssssssssr',
    'ssssssssssss',
    'sssssmmsssss',
  ], { H: HR, h: HR, s: SK, K: K, k: K, w: 0xffffff, c: EYc, r: CH, m: M }, B.head);
  // tall crystal crown
  V.box(-6, 5, 20, 20, -6, 5, (x, y, z) => (x === -6 || x === 5 || z === -6 || z === 5) ? SIL : undefined, B.head, GL);
  const spikes = [[-5, 3, 23], [-3, 4, 25], [-1, 4, 28], [1, 4, 25], [3, 3, 23], [-5, -3, 22], [3, -3, 22], [-1, -5, 24]];
  for (const [x0, z0, top] of spikes) for (let y = 21; y <= top; y++) {
    const w = y < top - 2 ? 2 : 1, xs = w === 2 ? x0 : x0 + (x0 < -1 ? 1 : 0), zs = w === 2 ? z0 - 1 : z0 - 1;
    for (let x = xs; x < xs + w; x++) for (let z = zs; z < zs + w; z++) V.set(x, y, z, y === top ? ICEc : (y > top - 3 ? ICE : ICEd), B.head, (y >= top - 1 ? E2 : E1) | GL);
  }
  V.box(-1, 0, 21, 21, 5, 5, ICEc, B.head, E3);
  // ice sceptre (prop): upright in the right hand, snowflake crystal on top
  V.box(-6, -6, 0, 15, 1, 1, (x, y, z) => V.has(x, y, z) ? undefined : (y % 5 === 0 ? ICEd : 0x5a6e9c), B.prop, GL);
  V.paint('z', 1, -8, 19, ['..i..', 'i.c.i', '.ccc.', 'i.c.i', '..i..'], { i: [ICE, E2 | GL], c: [ICEc, E3] }, B.prop);
  V.box(-7, -5, 17, 17, 0, 2, (x, y, z) => V.has(x, y, z) ? undefined : ICE, B.prop, E2 | GL);
  // aurora cape in three hanging strips: extra (shoulders) -> d1 -> d2, so it ripples
  const cape = (x, y) => hexOf(aurora(x * .04 - y * .05 + .1));
  // high fan collar behind the head (scalloped top), then the cape
  for (let x = -9; x <= 8; x++) {
    const ax = Math.abs(x + .5), top = ax < 6 ? 17 + Math.round(ax * .5) : 22 - ((x + 9) % 3 === 1 ? 0 : 1) - (ax > 8 ? 2 : 0);
    for (let y = 9; y <= top; y++) { if (y < 12 && ax > 7) continue; V.set(x, y, -8, cape(x, y), B.extra, E1); }
  }
  V.box(-6, 5, 9, 10, -7, -7, (x, y) => cape(x, y), B.extra, E1);
  V.box(-7, 6, 6, 8, -7, -7, (x, y) => cape(x, y), B.extra, E1);
  V.box(-8, 7, 3, 5, -7, -7, (x, y) => cape(x, y), B.d1, E1);
  V.box(-9, 8, 0, 2, -7, -7, (x, y) => y === 0 && (x & 1) ? undefined : cape(x, y), B.d2, E1);
  return { pal: [GW, HR, ICE, T, 0x5ff0b0, 0xa070ff] };
}
VOX.define('aurora_queen', {
  name: 'Aurora Queen', cls: 'caster', element: 'frost', height: 28,
  pivots: { legA: [-2.5, 1, 4], legB: [2.5, 1, 4], body: [0, 2, 0], head: [0, 10, 0], armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-5.5, 3.5, 1.5], extra: [-.5, 9.5, -6.5], d1: [-.5, 6, -6.5], d2: [-.5, 3, -6.5] },
  parents: { legA: 'fig', legB: 'fig', extra: 'body', d1: 'extra', d2: 'd1' },
  build: (V, K, T) => buildAurora(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xf6e0d6 },
  // sceptre leans out from the hand (prop rz) so the crystal stays beside the head; the fan collar leans back off the hair
  idle: { breathe: .8, pose: { armA: { rx: -.1, rz: .05 }, armB: { rx: -.35, rz: .2 }, prop: { rz: .34 }, extra: { rx: -.12, tz: -1.2 } }, extraSwing: .6, fidgets: ['glance', 'shift'] },
  attack: { style: 'cast', from: { bone: 'prop', at: [-5.5, 17.5, 1.5] }, projectile: {
    build(V) { V.box(0, 0, -3, 3, 0, 0, 0xbff4ff, 0, 2 | 4); V.box(-1, 1, -1, 1, 0, 0, 0x8fdcff, 0, 2 | 4); V.set(0, 4, 0, 0xffffff, 0, 3); V.set(0, 0, -1, 0xbff4ff, 0, 2); V.set(0, 0, 1, 0xbff4ff, 0, 2); },
    spin: 'fly', size: 1.1, glow: { r: .12, color: 0x9fe8ff }, trail: [0xbff4ff, 0xffffff, 0x5ff0b0], burst: 'frost' }, flight: .4, arc: .15 },
  super: { style: 'bigcast', projSize: .8 },
  glows: [{ bone: 'head', at: [-.5, 25, 3.5], r: .16, color: [.6, .9, 1], a: .45, flicker: .2 }, { bone: 'prop', at: [-5.5, 17.5, 1.5], r: .1, color: [.7, .95, 1], a: .55 }],
  particles: [{ kind: 'spark', bone: 'head', at: [-.5, 25, 0], spread: [12, 6, 10], count: 4, chance: .6, colors: 'frost', size: .55 }],
  hooks: {
    idle(J, t, A) {
      const w = t * 2.4;
      J.extra.rx += .05 * Math.sin(w); J.d1.rx = .12 + .16 * Math.sin(w - 1.1); J.d2.rx = .1 + .2 * Math.sin(w - 2.2);
      J.d1.rz = .05 * Math.sin(w * .6 - .6); J.d2.rz = .08 * Math.sin(w * .6 - 1.4);
    },
    // the cape flares back and up like wings (never forward over the head); arms open out as they rise and the
    // sceptre stays upright in the hand instead of sweeping round the shoulder
    super(J, p, A) {
      track(A, p, 'super'); const k = bump(p, .05, .95); J.extra.rx -= .2 * k; J.extra.sx *= 1 + .3 * k; J.d1.rx += .45 * k; J.d2.rx += .35 * k;
      const o = Math.min(1, 1.8 * bump(p, 0, .92)); J.armA.rz -= .7 * o; J.armB.rz += .7 * o; upright(J, 'armA', 'prop', -.22, -.01, .9);
      return .12 * k;
    },
    attack(J, p, A) {
      const k = bump(p, .2, .8); J.extra.rx -= .2 * k; J.d1.rx += .15 * k; J.d2.rx += .2 * k;
      J.armA.rz -= .62 * Math.min(1, 1.8 * bump(p, 0, .75)); upright(J, 'armA', 'prop', -.22, -.01, .85);
    },
    hop(J, p, A) { upright(J, 'armA', 'prop', -.22, -.01, 1); },
    fidget(J, p, A, kind) { if (kind === 'glance') J.head.ry *= .45; },   // a smaller glance: the head corners stay off the fan collar
    impact(k, A, st, action) {
      if (action !== 'super') return;
      const p = A.forward(1.15, .1);
      A.burst(p, 26, AUR.map(hexOf), { speed: .8, up: 2.2, gravity: -1.2, size: .045, life: 1.1 });
      A.burst(p, 14, 'frost', { speed: 1.8, up: .6, size: .035, life: .6 });
      A.burst(A.at('fig', [0, 2, -4]), 16, AUR.map(hexOf), { speed: .7, up: 1.8, gravity: -1, size: .035, life: .9 });
    },
    fx(t, A, part, glow) {
      // shimmer that shifts through the aurora colours across the cape
      const segs = [['extra', 9, 21, -6.7, -9, 8], ['extra', 6, 8, -5.7, -7, 6], ['d1', 3, 5, -5.7, -8, 7], ['d2', 0, 2, -5.7, -9, 8]];
      for (const [b, y0, y1, zz, x0, x1] of segs) for (let x = x0; x <= x1; x += 3) for (let y = y0; y <= y1; y += 2) {
        if (b === 'extra' && zz < -6 && Math.abs(x + .5) < 6.5 && y > 10) continue;
        const ph = t * .55 + x * .07 - y * .05, c = aurora(ph);
        part(A.at(b, [x + .5, y + .5 + .5 * Math.sin(t * 3 + x), zz]), .5 + .25 * Math.sin(t * 4 + x * 1.7 + y), c, 1);
      }
      glow(A.at('d1', [-.5, 4, -7]), .22, aurora(t * .3), .35);
      motes(t, A, part, 'fig', [0, 30, 0], [22, 2, 18], 5, 5, -28, [0xffffff, 0xd8ecff], .55, 1, 11, 1.5);
      const s = cur(A);
      if (s && s.p > .1 && s.p < .7) glow(A.at('head', [-.5, 25, 3]), .3, aurora(t), .5);
    },
  },
});

// ================================================================ 20 Thunder Giant (tank, storm)
function buildGiant(V, T) {
  const SK = 0xd08e5e, SKd = 0xa86c44, SKl = 0xe2a678, CL = 0xa3abbe, CLl = 0xc9cfdc, CLd = 0x7c849a, CLk = 0x585f75, BROW = 0x343a4e, EYc = 0xffffff, EY = 0xffe14a,
    PANT = 0x4a3d78, PANTd = 0x3a2f62, BOOT = 0x3a3046, WOOD = 0xc47c3a, WOODd = 0x96582a, SKIN = 0xf7eac8, SKINd = 0xe6d3a2, ROPE = 0xf3e2b0, RIM = 0xbe3a2a, LEATH = 0x6b4a33,
    GOLD = 0xf6c945, BOLT = 0xffe14a, STK = 0x6b4a33, KNOB = 0xf6efe0;
  V.box(-6, -1, 0, 1, -2, 2, (x, y, z) => z === 2 && y === 1 ? GOLD : BOOT, B.legA); V.box(0, 5, 0, 1, -2, 2, (x, y, z) => z === 2 && y === 1 ? GOLD : BOOT, B.legB);
  V.box(-5, -2, 2, 3, -1, 1, PANT, B.legA); V.box(1, 4, 2, 3, -1, 1, PANT, B.legB);
  // broad bronze torso, belt
  V.box(-7, 6, 4, 10, -3, 3, (x, y, z) => y === 4 ? PANTd : y === 5 ? (x === -1 || x === 0 ? GOLD : T) : (z === 3 && y === 9 && x !== -1 && x !== 0 ? SKd : (hash3(x, y, z) < .08 ? SKl : SK)), B.body);
  // big war drum strapped to the belly (axis along z): warm wood shell, red rims with gold tacks, cream skin
  for (let x = -6; x <= 5; x++) for (let y = 0; y <= 10; y++) {
    const r = Math.hypot(x + .5, y - 4.6); if (r > 4.7) continue;
    for (let z = 4; z <= 9; z++) {
      const a = Math.atan2(y - 4.6, x + .5); let c, fl = 0;
      if (z === 9 && r <= 3.7) c = r > 2.9 ? SKINd : SKIN;
      else if (z === 9 || z === 4) { const tack = (Math.floor((a / TAU + .5) * 12) & 1) && r > 3.9; c = tack ? GOLD : RIM; fl = tack ? GL : 0; }
      else { const zig = Math.floor((a / TAU + .5) * 14) & 1; c = zig ? (z === 5 || z === 8 ? ROPE : WOOD) : (z === 6 || z === 7 ? ROPE : WOODd); }
      V.set(x, y, z, c, B.body, fl);
    }
  }
  V.paint('z', 10, -2, 6, ['..b.', '.bb.', 'bbbb', '.bb.', '.b..'], { b: [BOLT, E2] }, B.body);
  V.box(-7, -6, 6, 10, 4, 4, LEATH, B.body); V.box(5, 6, 6, 10, 4, 4, LEATH, B.body);
  // thick arms, gold cuffs, big fists, a drumstick in each
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB, pr = s < 0 ? B.prop : B.prop2; let [a0, a1] = XR(f, -10, -8);
    V.box(a0, a1, 6, 10, -2, 1, (x, y) => y === 10 ? SKd : SK, arm);
    V.box(a0, a1, 4, 5, -2, 1, GOLD, arm, GL);
    V.box(a0, a1, 0, 3, -2, 1, (x, y) => y === 3 ? SKd : SK, arm);
    const xs = f(-9);
    V.box(xs, xs, 1, 1, 2, 7, STK, pr); V.box(Math.min(xs, f(-8)), Math.max(xs, f(-8)), 1, 2, 8, 9, KNOB, pr, GL);
  });
  // head: bronze skin, heavy dark brows, bright glowing eyes, big nose
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => hash3(x, y, z) < .08 ? SKl : SK, B.head);
  V.paint('z', 5, -6, 17, [
    'ssssssssssss',
    'sddddssdddds',
    'sscEsssscEss',
    'ssEEssssEEss',
    'ssssssssssss',
  ], { s: SK, d: SKd, E: [EY, E3], c: [EYc, E3] }, B.head);
  V.box(-5, -2, 17, 17, 6, 6, BROW, B.head); V.box(1, 4, 17, 17, 6, 6, BROW, B.head);
  V.box(-6, -4, 18, 18, 6, 6, BROW, B.head); V.box(3, 5, 18, 18, 6, 6, BROW, B.head);
  V.box(-1, 0, 12, 14, 6, 6, (x, y) => y === 14 && x === -1 ? SKl : SKd, B.head);
  const puff = (cx, cy, cz, r, part) => {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
      if (Math.hypot(x + .5 - cx, y + .5 - cy, z + .5 - cz) > r) continue;
      const k = y + .5 - cy, h = hash3(x, y, z);
      if (h < .045) { V.set(x, y, z, BOLT, part, E2); continue; }
      V.set(x, y, z, k > r * .5 ? CLl : k >= 0 ? CL : k < -r * .45 ? CLk : CLd, part);
    }
  };
  // storm-cloud beard (kept below the eyes, above the drum)
  for (const [x, y, z, r] of [[-4.2, 11.6, 6, 2.3], [-1.5, 11.4, 7, 2.4], [1.5, 11.4, 7, 2.4], [4.2, 11.6, 6, 2.3], [0, 10.4, 7.6, 1.9], [-6.2, 13.5, 3, 2.1], [6.2, 13.5, 3, 2.1], [-6.5, 11, 1.5, 1.8], [6.5, 11, 1.5, 1.8]]) puff(x, y, z, r, B.head);
  // storm-cloud topknot
  for (const [x, y, z, r] of [[0, 21.5, 0, 3.2], [-3, 22.5, -1, 2.5], [2.5, 23, 1, 2.5], [0, 24.8, -.5, 2.2]]) puff(x, y, z, r, B.head);
  return { pal: [SK, CL, PANT, T, WOOD, EY] };
}
function giantBeat(t) { const c = frac(t / 3.4) * 3.4, beats = [0, .28, .56, .7, .84]; let best = 9, idx = -1; for (let i = 0; i < beats.length; i++) { const d = c - beats[i]; if (d >= 0 && d < best) { best = d; idx = i; } } return { d: best, i: idx, n: Math.floor(t / 3.4) * 10 + idx }; }
VOX.define('thunder_giant', {
  name: 'Thunder Giant', cls: 'tank', element: 'storm', height: 27, scale: 1.08,
  pivots: piv({ armA: [-8.5, 9.5, 0], armB: [8.5, 9.5, 0], prop: [-8.5, 1.5, .5], prop2: [8.5, 1.5, .5] }),
  build: (V, K, T) => buildGiant(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xa86c44 },
  idle: { breathe: .7, rate: .8, pose: { armA: { rx: -.5, rz: .1 }, armB: { rx: -.5, rz: -.1 }, prop: { rx: .45, ry: .75 }, prop2: { rx: .45, ry: -.75 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'slam', sparks: 'storm' },
  super: { style: 'custom', time: 1.5, impacts: [.62] },
  glows: [{ bone: 'head', at: [-3, 15, 6], r: .08, color: [1, .9, .3], a: .7 }, { bone: 'head', at: [3, 15, 6], r: .08, color: [1, .9, .3], a: .7 }],
  particles: [{ kind: 'spark', bone: 'head', at: [0, 11, 8], spread: [12, 5, 4], count: 5, chance: .62, colors: [0xffe14a, 0xffffff, 0xc8b4ff], size: .6, speed: 1.3 },
    { kind: 'spark', bone: 'head', at: [0, 23, 0], spread: [7, 4, 5], count: 2, chance: .7, colors: [0xffe14a, 0xffffff], size: .5 }],
  hooks: {
    idle(J, t, A) {
      // drums a little rhythm on the belly, then rests
      const b = giantBeat(t), k = b.d < .16 ? Math.sin(b.d / .16 * Math.PI) : 0, side = b.i & 1;
      if (b.i >= 0 && b.d < .16 && !(A.actor && A.actor.act)) { const arm = side ? J.armB : J.armA; arm.rx -= .45 * k; }   // no drumming mid-attack
    },
    // two-handed smash: the arms open a little as they go up (clear of the cloud beard) and the sticks straighten,
    // so they pass beside the head instead of crossing over it
    attack(J, p) { const w = eOut(seg(p, 0, .42)), r = eInOut(seg(p, .6, 1)), q = w * (1 - r), o = eOut(seg(p, 0, .18)) * (1 - r); J.armA.rz -= .5 * o; J.armB.rz += .5 * o; J.prop.ry *= 1 - q; J.prop2.ry *= 1 - q; },
    hop(J, p) { if (p < .2) { const k = Math.sin(p / .2 * Math.PI / 2); J.armA.rx -= .4 * k; J.armB.rx -= .4 * k; } },   // no squash arm-swing: the sticks stay off the drum
    super(J, p, A) {
      track(A, p, 'super');
      const roll = p < .55 ? Math.sin(p * 90) : 0, w = eOut(seg(p, .55, .62)), r = eInOut(seg(p, .78, 1));
      J.armA.rx += -.35 * Math.max(0, roll) * (1 - w); J.armB.rx += -.35 * Math.max(0, -roll) * (1 - w);
      J.fig.sy *= 1 + .03 * Math.sin(p * 70) * (1 - w);
      J.armA.rz -= 1.3 * w * (1 - r); J.armB.rz += 1.3 * w * (1 - r); J.armA.rx -= .7 * w * (1 - r); J.armB.rx -= .7 * w * (1 - r);
      J.head.rx -= .35 * w * (1 - r); J.body.rx -= .1 * w * (1 - r);
      return .15 * bump(p, .55, .75);
    },
    impact(k, A, st, action) {
      if (action !== 'super') return;
      for (const [d, s] of [[.9, -.35], [1.2, 0], [.9, .35]]) { const f = A.forward(d, .02), r = A.forward(d, .02); const q = [f[0] + s * .5 * Math.cos(0), f[1], f[2]]; A.burst(q, 10, 'storm', { speed: 1.6, up: .8, size: .04, life: .5 }); }
      A.burst(A.at('body', [0, 5, 9]), 18, 'storm', { speed: 2.2, up: .3, gravity: 0, size: .035, life: .5 });
    },
    fx(t, A, part, glow) {
      // beat flash on the drum skin
      const b = giantBeat(t);
      if (b.i >= 0 && b.d > .08 && b.n !== A.__beat) { A.__beat = b.n; A.burst(A.at('body', [b.i & 1 ? 1 : -2, 4.6, 10.5]), 4, [0xffe14a, 0xffffff], { speed: .8, size: .025, life: .3, gravity: 0 }); }
      if (b.i >= 0 && b.d < .2) glow(A.at('body', [-.5, 4.6, 10.5]), .16, [1, .85, .3], .4 * (1 - b.d / .2));
      // little zigzag bolts crackling inside the cloud beard
      const fr = Math.floor(t * 9);
      if (hash3(fr, 3, 9) < .45) {
        const x0 = (hash3(fr, 1, 2) - .5) * 9, y0 = 12 + hash3(fr, 2, 2) * 2;
        for (let i = 0; i < 4; i++) part(A.at('head', [x0 + ((i & 1) ? .9 : -.3), y0 - i * 1.1, 9.9]), .6, i ? 0xffe14a : 0xffffff, 1);
      }
      const s = cur(A);
      if (s && s.name === 'super' && s.p > .58 && s.p < .92) {
        // three lightning bolts strike the ground in front
        const seed = Math.floor(t * 20);
        for (let j = 0; j < 3; j++) {
          const g = A.forward(j === 1 ? 1.2 : .9, 0), off = (j - 1) * .45, base = [g[0] + off * Math.cos(Math.atan2(g[0], g[2])), 0, g[2] - off * Math.sin(Math.atan2(g[0], g[2]))];
          let prev = [base[0], 1.15, base[2]];
          for (let i = 1; i <= 8; i++) { const q = [base[0] + (hash3(seed, i, j) - .5) * .14, 1.15 - i * 1.15 / 8, base[2] + (hash3(seed, j, i) - .5) * .14]; line(part, prev, q, 3, .9, i & 1 ? 0xfff6b0 : 0xffffff, 1); prev = q; }
          glow([base[0], .1, base[2]], .2, [1, .9, .4], .6);
        }
      }
    },
  },
});

// ================================================================ 21 Cinder Smith (tank, fire)
function buildSmith(V, T) {
  const SK = 0xe3a27a, SKd = 0xc4825c, SOOT = 0x8a6a5a, BRD = 0x5a3020, BRDl = 0x74412a, BAND = 0xb83a2e, BANDd = 0x902a22, BR = 0xd8a64a, LENS = 0x3a2a24,
    SHIRT = 0x5a5250, APR = 0x8a5a36, APRd = 0x6a4226, STI = 0xd9aa66, GLV = 0x6a4226, BOOT = 0x3a2c28, IR = 0x4b4f58, IRd = 0x383b42, IRl = 0x6f7480,
    WOOD = 0x8a5a35, HY = 0xfff2a0, HO = 0xffa63a, HR = 0xff6a2a, K = 0x24160f, W = 0xffffff, M = 0x6b2a20;
  V.box(-5, -2, 0, 1, -2, 2, BOOT, B.legA); V.box(1, 4, 0, 1, -2, 2, BOOT, B.legB);
  V.box(-4, -2, 2, 3, -1, 1, 0x4a423e, B.legA); V.box(1, 3, 2, 3, -1, 1, 0x4a423e, B.legB);
  // shirt + leather apron with stitching, team neckerchief
  V.box(-5, 4, 4, 9, -3, 2, (x, y, z) => hash3(x, y, z) < .1 ? shade(SHIRT, 1.12) : SHIRT, B.body);
  V.box(-4, 3, 2, 9, 3, 3, (x, y) => (x === -4 || x === 3 || y === 2) ? STI : (y === 9 ? APRd : APR), B.body);
  V.box(-2, 1, 5, 6, 4, 4, APRd, B.body); V.set(-1, 6, 4, BR, B.body, GL);
  V.box(-5, 4, 9, 10, -4, 3, (x, y, z) => { const e = x === -5 || x === 4 || z === -4 || z === 3; return y === 10 && e ? undefined : (y === 9 && z === 3 && (x === -1 || x === 0) ? shade(T, .8) : T); }, B.body);
  // big arms, rolled sleeves, leather gloves
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -8, -6);
    V.box(a0, a1, 8, 10, -2, 1, SHIRT, arm); V.box(a0, a1, 7, 7, -2, 1, shade(SHIRT, 1.2), arm);
    V.box(a0, a1, 4, 6, -1, 1, (x, y, z) => hash3(x, y, z) < .15 ? SOOT : SK, arm);
    V.box(a0, a1, 1, 3, -1, 1, (x, y) => y === 3 ? APRd : GLV, arm);
  });
  // head: bandana, goggles, big beard, sooty cheeks
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => hash3(x, y, z) < .07 ? SOOT : SK, B.head);
  V.box(-7, 6, 18, 21, -7, 6, (x, y, z) => y === 18 ? BANDd : (((x + y + z) % 5 === 0) ? 0xf0e6d0 : BAND), B.head);
  V.box(-6, 5, 22, 22, -6, 5, BAND, B.head); V.box(-5, 4, 23, 23, -5, 3, BANDd, B.head);
  V.box(-1, 0, 20, 21, -8, -8, BAND, B.extra); V.box(-2, 1, 17, 19, -8, -8, (x, y) => y === 17 ? BANDd : BAND, B.extra);
  for (const x0 of [-5, 1]) { V.box(x0, x0 + 3, 19, 21, 7, 7, BR, B.head, GL); V.box(x0 + 1, x0 + 2, 20, 20, 7, 7, (x) => x === x0 + 2 ? HO : LENS, B.head, GL); }
  V.box(-1, 0, 20, 20, 7, 7, BR, B.head, GL);
  V.paint('z', 5, -6, 17, [
    'sbbbssssbbbs',
    'sskwsssskwss',
    'sskksssskkss',
    'osssssssssso',
  ], { s: SK, b: BRD, k: K, w: W, o: SOOT }, B.head);
  V.box(-1, 0, 13, 14, 6, 7, SKd, B.head);
  // beard (bushy, falls over the chest)
  V.box(-6, 5, 9, 13, 6, 6, (x, y) => (y === 13 && x >= -2 && x <= 1) ? undefined : (y === 12 && x >= -3 && x <= 2) ? M : (hash3(x, y, 6) < .3 ? BRDl : BRD), B.head);
  V.box(-5, 4, 8, 12, 7, 7, (x, y) => (y >= 12 && x >= -3 && x <= 2) ? undefined : (hash3(x, y, 7) < .3 ? BRDl : BRD), B.head);
  V.box(-3, 2, 7, 8, 7, 8, BRD, B.head);
  V.box(-6, -6, 9, 15, -2, 5, BRD, B.head); V.box(5, 5, 9, 15, -2, 5, BRD, B.head);
  // anvil shield (prop2): held low, clear of the beard
  V.paint('z', 6, 4, 7, [
    'hhAAAAAAAA..',
    '.hhAAAAAAA..',
    '...aAAAAa...',
    '....AAAA....',
    '....aAAa....',
    '...aAAAAa...',
    '..AAAAAAAA..',
    '..aaaaaaaa..',
  ], { h: [IRl, GL], A: [IR, GL], a: [IRd, 0] }, B.prop2);
  V.paint('z', 5, 4, 7, ['hhAAAAAAAA..', '.hhAAAAAAA..', '...aAAAAa...', '....AAAA....', '....aAAa....', '...aAAAAa...', '..AAAAAAAA..', '..aaaaaaaa..'], { h: [IRd, 0], A: [IRd, 0], a: [IRd, 0] }, B.prop2);
  V.box(6, 13, 7, 7, 5, 6, IRl, B.prop2, GL); V.set(9, 3, 7, HO, B.prop2, E2); V.set(9, 4, 7, HY, B.prop2, E2);
  V.box(6, 8, 3, 3, 3, 4, APRd, B.prop2);
  // glowing hammer (prop): handle forward from the fist, red-hot head
  V.box(-7, -7, 2, 2, -2, 8, (x, y, z) => V.has(x, y, z) ? undefined : (z === -2 ? IRd : WOOD), B.prop);
  for (let x = -9; x <= -5; x++) for (let y = 0; y <= 4; y++) for (let z = 9; z <= 12; z++) {
    const core = x >= -8 && x <= -6 && y >= 1 && y <= 3, face = x === -9 || x === -5;
    V.set(x, y, z, face ? (core ? HY : HO) : (core ? HO : (hash3(x, y, z) < .4 ? HR : 0xd8501e)), B.prop, face ? E3 : E2);
  }
  return { pal: [APR, SHIRT, BAND, T, IR, HO] };
}
VOX.define('cinder_smith', {
  name: 'Cinder Smith', cls: 'tank', element: 'fire', height: 24, scale: 1.05,
  pivots: piv({ armA: [-7, 9.5, 0], armB: [7, 9.5, 0], prop: [-7, 2.5, .5], prop2: [7, 2.5, .5], extra: [-.5, 21, -7.5] }),
  build: (V, K, T) => buildSmith(V, T),
  eyes: { boxes: [[-4, -3, 15, 16, 5, 5], [2, 3, 15, 16, 5, 5]], lid: 0xe3a27a },
  // hammer carried tipped forward and a little out, clear of the head
  idle: { breathe: .8, pose: { armA: { rx: -.4, rz: -.15 }, prop: { rx: -.45 }, armB: { rx: .02, rz: .05 }, prop2: { rx: .1 } }, bob: { extra: { rx: .15, rate: .8 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'swing', sparks: 'fire' },
  super: { style: 'bash', sparks: 'fire' },
  glows: [{ bone: 'prop', at: [-6.5, 2.5, 11], r: .2, color: [1, .5, .15], a: .6, flicker: .25 }],
  particles: [{ kind: 'spark', bone: 'prop', at: [-7, 2.5, 11], spread: [6, 6, 5], count: 3, chance: .6, colors: 'fire', size: .55 },
    { kind: 'smoke', bone: 'head', at: [-9, 17, 4], spread: [2, 0, 2], count: 2, rise: 7, speed: .8, colors: [0x8a8580, 0xa09a94], emissive: 0, size: .8 }],
  hooks: {
    idle(J, t, A) {
      // flips the hammer every few seconds and catches it
      const c = frac(t / 5.6 + .5);
      // the flip happens out to the side (tx), so the spinning hammer head never passes through the head
      if (c < .16) { const k = seg(c, 0, .16), b = Math.sin(k * Math.PI); J.prop.rx -= TAU * eInOut(k); J.prop.ty += 7 * b; J.prop.tx -= 7 * Math.min(1, b * 1.6); J.armA.rx -= .35 * b; }
    },
    attack(J, p) { const w = eOut(seg(p, 0, .38)), r = eInOut(seg(p, .5, 1)); J.armA.rz -= .9 * w * (1 - r); J.prop.ry -= .6 * w * (1 - r); },
    // anvil shove: the anvil stays upright and is pushed forward instead of flipping up into the beard
    super(J, p, A) { track(A, p, 'super'); upright(J, 'armB', 'prop2', -.1, .11, 1); },
    hop(J) { upright(J, 'armB', 'prop2', -.1, .11, 1); },
    fidget(J, p, A, kind) { if (kind === 'glance') J.head.ry *= .55; },   // the long beard sweeps less over the anvil
    impact(k, A, st, action) {
      if (action !== 'super') { A.burst(A.forward(.5, .25), 8, 'fire', { speed: 1.2, size: .03, life: .5 }); return; }
      const p = A.forward(.55, .3);
      A.burst(p, 26, 'fire', { speed: 2.4, up: .6, size: .045, life: .6 });
      A.burst(p, 10, [0x6a6460, 0x8a8580], { speed: .6, up: 1.2, gravity: -.5, size: .07, life: 1 });
    },
    fx(t, A, part, glow) {
      // embers float up from the hot hammer head
      if (Math.random() < .25) A.burst(A.at('prop', [-7, 4, 11]), 1, [0xffd27a, 0xffa63a, 0xff6a2a], { speed: .2, up: .6, gravity: -.6, size: .022, life: .9 });
      const c = frac(t / 5.6 + .5);
      if (c < .16 && Math.random() < .8) A.burst(A.at('prop', [-7, 2.5, 11]), 1, 'fire', { speed: .3, size: .025, life: .4, gravity: 1 });
      const s = cur(A);
      if (s && s.p > .3 && s.p < .7) glow(A.at('prop2', [9, 4, 7]), .25, [1, .5, .15], .5);
    },
  },
});

// ================================================================ 22 Fire Breather (caster, fire)
function buildBreather(V, T) {
  const SK = 0xd99a6e, SKd = 0xb97a52, HAIR = 0x2a1a14, BAND = 0xe0402e, VR = 0xd8362a, VC = 0xf6e6c8, PANT = 0x5b3f8a, PANTd = 0x47306e, BOOT = 0x3a2a24,
    GOLD = 0xf3c14e, K = 0x24160f, W = 0xffffff, M = 0x7a2e22, WOOD = 0x8a5a35, RAG = 0x6a5a4a, RAGd = 0x4a3e34;
  V.box(-4, -2, 0, 1, -1, 3, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 3, BOOT, B.legB); V.set(-3, 1, 3, GOLD, B.legA, GL); V.set(2, 1, 3, GOLD, B.legB, GL);
  V.box(-4, -1, 2, 3, -2, 1, PANT, B.legA); V.box(0, 3, 2, 3, -2, 1, PANT, B.legB);
  // striped performer vest over bare chest, team sash
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y <= 5 ? (y === 5 ? T : PANTd) : (z === 2 && (x === -1 || x === 0) ? SK : (((x + 8) >> 1) & 1 ? VR : VC)), B.body);
  for (const y of [6, 8]) { V.set(-2, y, 3, GOLD, B.body, GL); V.set(1, y, 3, GOLD, B.body, GL); }
  V.box(-1, 0, 4, 4, 3, 3, T, B.body);
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 8, 9, -1, 0, (x) => ((x & 1) ? VR : VC), arm);
    V.box(a0, a1, 5, 7, -1, 0, SK, arm); V.box(a0, a1, 5, 5, -1, 0, GOLD, arm, GL);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 3, 4, -1, 1, SK, arm);
  });
  // head: grin, puffed cheeks, gold hoop, tall black topknot with a red band
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => (y >= 19 || z <= -4 || ((x === -6 || x === 5) && y >= 16 && z <= 1)) ? HAIR : SK, B.head);
  V.paint('z', 5, -6, 18, [
    'HHHHHHHHHHHH',
    'sbbbssssbbbs',
    'sskwsssskwss',
    'sskksssskkss',
    'srssssssssrs',
    'ssmtttttmsss',
    'sssmmmmmssss',
  ], { H: HAIR, s: SK, b: HAIR, k: K, w: W, r: 0xf08a70, m: M, t: W }, B.head);
  V.box(-1, 0, 14, 15, 6, 6, SKd, B.head);
  V.box(-7, -7, 12, 13, 1, 1, GOLD, B.head, GL); V.set(-7, 11, 1, GOLD, B.head, GL);
  V.box(-6, 5, 21, 21, -6, 5, (x, y, z) => (x === -6 || x === 5 || z === -6 || z === 5) ? BAND : HAIR, B.head);
  V.box(-2, 1, 22, 23, -2, 1, BAND, B.head); V.box(-2, 1, 24, 26, -2, 1, HAIR, B.head); V.box(-1, 0, 27, 27, -1, 0, HAIR, B.head);
  V.box(-1, 0, 21, 22, -8, -7, BAND, B.extra); V.box(-1, 0, 18, 20, -8, -8, (x, y) => y === 18 ? shade(BAND, .8) : BAND, B.extra);
  // torch (prop): handle forward from the fist, rag head at the far end
  V.box(-6, -6, 4, 4, -1, 7, (x, y, z) => V.has(x, y, z) ? undefined : (z === 3 ? GOLD : WOOD), B.prop);
  V.box(-7, -5, 3, 5, 8, 10, (x, y, z) => (x + y + z) & 1 ? RAG : RAGd, B.prop); V.box(-6, -6, 4, 4, 11, 11, 0xffd27a, B.prop, E3);
  return { pal: [VR, VC, PANT, T, SK, 0xffa63a] };
}
const BR_TIP = [-6, 4, 11.5];
VOX.define('fire_breather', {
  name: 'Fire Breather', cls: 'caster', element: 'fire', height: 27,
  pivots: piv({ armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 4.5, .5], extra: [-.5, 21, -7.5] }),
  build: (V, K, T) => buildBreather(V, T),
  eyes: { boxes: [[-4, -3, 15, 16, 5, 5], [2, 3, 15, 16, 5, 5]], lid: 0xd99a6e },
  // torch held up and forward, angled out (it used to stand straight up against the side of the head)
  idle: { pose: { armA: { rx: -.75, rz: -.55 }, prop: { rx: -.25, ry: -.7 }, armB: { rx: -.1, rz: .25 } }, bob: { extra: { rx: .15, rate: .9 } }, fidget: false },
  attack: { style: 'breath', colors: 'fire', from: { bone: 'head', at: [-.5, 13, 7] } },
  super: { style: 'spin', sparks: 'fire' },
  glows: [{ bone: 'prop', at: BR_TIP, r: .2, color: [1, .55, .15], a: .6, flicker: .3 }],
  hooks: {
    idle(J, t, A) {
      // twirls the torch like a baton every few seconds, sometimes tosses it
      // (the arm tips in and the torch moves out to the side while it spins, so it never sweeps through the head;
      // no spins while attacking or hopping)
      const c = frac(t / 4.6 + .25), busy = A.actor && (A.actor.act || A.actor.hop);
      if (busy) return;
      if (c < .24) { const k = seg(c, 0, .24), b = Math.sin(k * Math.PI), q = Math.min(1, b * 2); J.prop.rx -= TAU * 2 * eInOut(k); J.armA.rx -= .25 * b; J.armA.rz += .75 * q; J.prop.tx -= 5 * q; }
      else if (c > .6 && c < .75) { const k = seg(c, .6, .75), b = Math.sin(k * Math.PI), q = Math.min(1, b * 2); J.prop.ty += 9 * b; J.prop.rx -= TAU * k; J.head.rx -= .25 * b; J.armA.rz += .75 * q; J.prop.tx -= 7 * q; }
    },
    attack(J, p, A) { track(A, p, 'attack'); const k = bump(p, .25, .9); J.armA.rx -= .25 * k; },   // offers the torch to the flame stream
    super(J, p, A) { track(A, p, 'super'); J.prop.rx += .7 * bump(p, .1, .9); },
    impact(k, A, st, action) {
      if (action !== 'super') return;
      for (let i = 0; i < 3; i++) A.burst(A.at('fig', [0, 8, 0]), 14, 'fire', { speed: 2.6, up: .25, gravity: .5, size: .05, life: .65 });
    },
    fx(t, A, part, glow) {
      // the torch flame, rising in world space so it stays upright while the torch spins
      const tip = A.at('prop', BR_TIP);
      for (let i = 0; i < 9; i++) {
        const ph = frac(t * 1.6 + i / 9), h = hash3(i, 3, 1) - .5, h2 = hash3(i, 5, 1) - .5;
        const C = [[1, .96, .7], [1, .78, .3], [1, .52, .16], [.9, .28, .1]][Math.min(3, Math.floor(ph * 4))];
        part([tip[0] + h * .07 + Math.sin(ph * 7 + i) * .025, tip[1] + ph * .32, tip[2] + h2 * .07], 2 * (1 - ph * .75), C, 1);
      }
      if (Math.random() < .3) A.burst(tip, 1, [0xffd27a, 0xffa63a, 0xffffff], { speed: .5, up: .8, gravity: 1.5, size: .018, life: .6 });
      const c = frac(t / 4.6 + .25);
      if ((c < .24 || (c > .6 && c < .75)) && Math.random() < .85) A.burst(tip, 1, [0xffe27a, 0xffa63a, 0xff6a2a], { speed: .25, size: .025, life: .55, gravity: 1.2 });
      const s = cur(A);
      if (s && s.name === 'super' && s.p > .15 && s.p < .8) for (let i = 0; i < 2; i++) A.burst(tip, 1, 'fire', { speed: .4, up: .4, size: .045, life: .6, gravity: -.3 });
      // a little puff of flame from the lips now and then
      const q = frac(t / 7.3 + .6);
      if (q < .06) { const m = A.at('head', [-.5, 13, 7]), f = A.at('head', [-.5, 13, 12]); for (let i = 0; i < 5; i++) { const k = q / .06 * .8 + i * .05; part([lerp(m[0], f[0], k), lerp(m[1], f[1], k) + k * .05, lerp(m[2], f[2], k)], 1.3 * (1 - k * .6), i < 2 ? [1, .9, .5] : [1, .5, .15], 1); } }
    },
  },
});

// ================================================================ 23 Ice Fisher (ranger, frost)
function buildFisher(V, T) {
  const SK = 0xf5cfb4, CH = 0xf59a8c, HAT = 0x2f8fa0, HATd = 0x236f7d, HATw = 0xf2f6f8, PK = 0x3a6ec8, PKd = 0x2c56a0, PKl = 0x5a8ae0, FUR = 0xf2ece0,
    MIT = 0xe0402e, BOOT = 0x5a3a2a, ROD = 0x8a5a35, RODd = 0x6a4226, REEL = 0xc0c8d4, K = 0x24160f, W = 0xffffff, M = 0x7a2e22;
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA, 0); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB); V.box(-4, -2, 1, 1, -1, 2, (x, y, z) => z === -1 || z === 2 ? FUR : undefined, B.legA); V.box(1, 3, 1, 1, -1, 2, (x, y, z) => z === -1 || z === 2 ? FUR : undefined, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, PKd, B.legA); V.box(1, 2, 2, 3, -1, 0, PKd, B.legB);
  // puffy parka with quilted rows, fur hem, team scarf
  V.box(-5, 4, 3, 9, -4, 3, (x, y, z) => y === 3 ? FUR : (y === 5 || y === 7) ? PKd : (hash3(x, y, z) < .1 ? PKl : PK), B.body);
  V.box(-1, 0, 4, 8, 4, 4, REEL, B.body);
  V.box(-5, 4, 9, 10, -4, 3, (x, y, z) => ((x + y) & 1) ? T : shade(T, .8), B.body); V.box(1, 2, 5, 9, 4, 4, (x, y) => (y & 1) ? T : shade(T, .8), B.body);
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -7, -5);
    V.box(a0, a1, 6, 9, -1, 1, (x, y) => y === 7 ? PKd : PK, arm);
    V.box(a0, a1, 3, 5, -1, 1, (x, y) => y === 5 ? FUR : MIT, arm);
  });
  // head with a knit hat, pompom and ear flaps
  V.box(-6, 5, 10, 19, -6, 5, SK, B.head);
  V.paint('z', 5, -6, 17, [
    'ssssssssssss',
    'ssskwsskwsss',
    'ssskksskksss',
    'srrssssssrrs',
    'sssssmmsssss',
    'ssssssssssss',
  ], { s: SK, k: K, w: W, r: CH, m: M }, B.head);
  V.box(-1, 0, 13, 14, 6, 6, CH, B.head);
  const knit = (x, y, z) => y === 17 || y === 18 ? FUR : (y === 20 || y === 22) ? HATw : (((x + z) & 1) && y === 21 ? HATd : HAT);
  V.box(-7, 6, 17, 22, -7, 6, knit, B.head); V.box(-6, 5, 23, 23, -6, 5, HAT, B.head); V.box(-4, 3, 24, 24, -4, 3, HATd, B.head);
  for (let x = -3; x <= 2; x++) for (let y = 25; y <= 28; y++) for (let z = -3; z <= 2; z++) if (Math.hypot(x + .5, y - 26.5, z + .5) < 2.4) V.set(x, y, z, hash3(x, y, z) < .3 ? 0xdde6ee : W, B.extra);
  V.box(-8, -7, 11, 16, -2, 1, (x, y) => y === 11 ? HATd : HAT, B.head); V.box(6, 7, 11, 16, -2, 1, (x, y) => y === 11 ? HATd : HAT, B.head);
  V.box(-8, -8, 8, 10, -1, -1, HATw, B.head); V.box(7, 7, 8, 10, -1, -1, HATw, B.head);
  // fishing rod: handle + reel (prop), bendy tip (d1)
  V.box(-6, -6, 4, 4, -2, 8, (x, y, z) => V.has(x, y, z) ? undefined : (z <= 0 ? 0x2a2a30 : ROD), B.prop);
  V.box(-5, -5, 3, 4, 1, 2, REEL, B.prop, GL);
  V.box(-6, -6, 4, 4, 9, 16, (x, y, z) => z % 3 === 0 ? REEL : RODd, B.d1);
  return { pal: [PK, HAT, MIT, T, ROD, 0x9fe8ff] };
}
const FISH_TIP = [-5.5, 4.5, 16.5];
function fishLine(A, part, glow, t, from, to, k, power) {
  line(part, from, to, 14, .35, [.88, .96, 1], 1, .05 * (1 - k));
  hookAt(part, glow, to, t, power);
}
function hookAt(part, glow, p, t, power) {
  const s = power ? 1.4 : 1;
  part(p, 1.1 * s, [.75, .95, 1], 1); part([p[0], p[1] - .045 * s, p[2]], .9 * s, [.6, .88, 1], 1); part([p[0] + .035 * s, p[1] - .07 * s, p[2]], .8 * s, [.9, 1, 1], 1); part([p[0] + .06 * s, p[1] - .035 * s, p[2]], .7 * s, [1, 1, 1], 1);
  glow(p, .1 * s, [.55, .9, 1], .5);
}
VOX.define('ice_fisher', {
  name: 'Ice Fisher', cls: 'ranger', element: 'frost', height: 28,
  pivots: piv({ armA: [-6, 9.5, 0], armB: [6, 9.5, 0], prop: [-6, 4.5, .5], extra: [-.5, 25, -.5], d1: [-5.5, 4.5, 9] }),
  parents: { d1: 'prop' },
  build: (V, K, T) => buildFisher(V, T),
  eyes: { boxes: [[-3, -2, 15, 16, 5, 5], [1, 2, 15, 16, 5, 5]], lid: 0xf5cfb4 },
  idle: { pose: { armA: { rx: -.35, rz: -.35 }, prop: { rx: -.6, ry: -.75 }, armB: { rx: -.45, rz: .35 } }, bob: { extra: { rz: .15, rate: .8 }, d1: { rx: .06, rate: .5 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'custom', time: 1.0, impacts: [.45] },
  super: { style: 'custom', time: 1.3, impacts: [.42] },
  glows: [],
  hooks: {
    idle(J, t, A) {
      J.d1.rx += .12;
      const c = frac(t / 5.4 + .1);   // a nibble: the rod tip dips twice and the kid leans in
      if (c < .2) { const k = bump(c, 0, .2), n = Math.max(0, Math.sin(seg(c, 0, .2) * Math.PI * 4)); J.d1.rx += .45 * n; J.armA.rx += .15 * n; J.body.rx += .08 * k; J.head.rx += .15 * k; }
    },
    attack(J, p, A) {
      track(A, p, 'attack');
      const w = eOut(seg(p, 0, .25)), c = eIn(seg(p, .25, .38)), pull = bump(p, .5, 1), r = eInOut(seg(p, .85, 1));
      J.armA.rx += (-.75 * w + 1.15 * c) * (1 - r) - .35 * pull; J.armA.rz -= .2 * w * (1 - r); J.d1.rx += (-.5 * w + .3 * c) * (1 - r) - .3 * pull; J.body.ry += (.35 * w - .3 * c) * (1 - r);
      J.body.rx -= .18 * pull; J.fig.tz -= 1.2 * pull;
    },
    super(J, p, A) {
      track(A, p, 'super');
      const w = eOut(seg(p, 0, .22)), c = eIn(seg(p, .22, .34)), pull = bump(p, .45, 1), r = eInOut(seg(p, .88, 1));
      J.armA.rx += (-.85 * w + 1.25 * c) * (1 - r) - .5 * pull; J.armA.rz -= .2 * w * (1 - r); J.armB.rx -= .55 * pull; J.armB.rz -= .1 * pull; J.d1.rx += (-.6 * w + .3 * c) * (1 - r) - .5 * pull;
      J.body.rx -= .3 * pull; J.fig.tz -= 2.2 * pull; J.fig.sy *= 1 + .05 * Math.sin(p * 50) * pull;
    },
    impact(k, A, st, action) {
      const pw = action === 'super', reach = pw ? 1.25 : 1.1;
      const offs = pw ? [-.45, 0, .45] : [0];
      for (const o of offs) { const f = A.forward(reach, .05), b = A.forward(0, .05), d = [f[0] - b[0], f[2] - b[2]], co = Math.cos(o), so = Math.sin(o); const q = [b[0] + d[0] * co + d[1] * so, .05, b[2] - d[0] * so + d[1] * co]; A.burst(q, pw ? 16 : 9, 'frost', { speed: pw ? 1.8 : 1.2, up: .8, size: .035, life: .55 }); if (pw) A.burst(q, 8, [0xbff4ff, 0xffffff], { speed: .4, up: 2, gravity: 1, size: .05, life: .8 }); }
    },
    fx(t, A, part, glow) {
      const tip = A.at('d1', FISH_TIP), s = cur(A);
      if (s && s.p > .28 && s.p < .92) {
        const pw = s.name === 'super', reach = pw ? 1.25 : 1.1, out = eOut(seg(s.p, .28, .45)), back = eIn(seg(s.p, .55, .92)), k = out * (1 - back);
        const offs = pw ? [-.45, 0, .45] : [0];
        for (const o of offs) {
          const f = A.forward(reach, .05), b = A.forward(0, .05), d = [f[0] - b[0], f[2] - b[2]], co = Math.cos(o), so = Math.sin(o);
          const far = [b[0] + d[0] * co + d[1] * so, .05, b[2] - d[0] * so + d[1] * co];
          const hp = [lerp(tip[0], far[0], k), lerp(tip[1], far[1], k) + .25 * Math.sin(Math.PI * k) * (1 - back), lerp(tip[2], far[2], k)];
          fishLine(A, part, glow, t, tip, hp, k, pw);
          if (back > 0 && Math.random() < .5) A.burst(hp, 1, 'frost', { speed: .3, size: .025, life: .4 });
        }
        return;
      }
      // idle: the line dangles from the rod tip with the icy hook swinging like a pendulum
      const sw = Math.sin(t * 2.1) * .5, len = .2 + .02 * Math.sin(t * 1.3);
      const hp = [tip[0] + Math.sin(sw) * len * .35, tip[1] - len, tip[2] + Math.sin(sw) * len * .25];
      line(part, tip, hp, 8, .3, [.88, .96, 1], 1);
      hookAt(part, glow, hp, t, false);
      const dq = frac(t * .7);
      part([hp[0] + .04, hp[1] - .09 - dq * .3, hp[2]], .5 * (1 - dq), [.7, .9, 1], 1);
    },
  },
});

// ================================================================ 24 Yeti Cub (tank, frost)
function buildYeti(V, T) {
  const FW = 0xf4f6fa, FWd = 0xd6dde8, FWs = 0xbcc8d8, FACE = 0x8fc6ee, FACEd = 0x6aa8de, K = 0x1c2440, W = 0xffffff, NOSE = 0x3a4a78, CH = 0xf3a6c0, M = 0x2a3460,
    SOLE = 0x5a6a90, BARK = 0x7a5232, BARKd = 0x5a3a22, RING = 0xd8b07a, RINGd = 0xb08850, ICE = 0xbff4ff, SNOW = 0xffffff;
  const fluff = (x, y, z) => { const h = hash3(x, y, z); return h < .18 ? FWd : h < .24 ? FWs : FW; };
  V.box(-5, -1, 0, 1, -2, 2, (x, y, z) => y === 0 ? SOLE : fluff(x, y, z), B.legA); V.box(0, 4, 0, 1, -2, 2, (x, y, z) => y === 0 ? SOLE : fluff(x, y, z), B.legB);
  V.box(-4, -2, 2, 3, -1, 1, fluff, B.legA); V.box(1, 3, 2, 3, -1, 1, fluff, B.legB);
  // round fluffy body with a pale blue belly and a team bow
  V.box(-5, 4, 4, 10, -3, 3, fluff, B.body); V.box(-6, 5, 5, 9, -2, 2, fluff, B.body);
  V.box(-3, 2, 5, 8, 4, 4, (x, y) => (y === 5 || y === 8) && (x === -3 || x === 2) ? undefined : 0xd8ecfa, B.body);
  V.box(-2, 1, 10, 10, 4, 4, T, B.body); V.set(-3, 10, 4, shade(T, .8), B.body); V.set(2, 10, 4, shade(T, .8), B.body);
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -9, -6);
    V.box(a0, a1, 5, 9, -2, 1, fluff, arm);
    V.box(a0, a1, 2, 4, -2, 2, (x, y, z) => y === 2 && z === 2 ? FACEd : fluff(x, y, z), arm);
  });
  // big fluffy head: ragged fur shell, blue face, huge eyes
  V.box(-7, 6, 10, 21, -6, 6, (x, y, z) => {
    const edge = (x === -7 || x === 6) + (z === -6 || z === 6) + (y === 21) >= 2;
    if (edge && hash3(x, y, z) < .55) return undefined;
    return fluff(x, y, z);
  }, B.head);
  V.box(-5, 4, 11, 18, 6, 6, null, B.head);
  V.paint('z', 6, -6, 19, [
    '.FFFFFFFFFF.',
    'FFFFFFFFFFFF',
    'FKKKFFFFKKKF',
    'FKWKFFFFKWKF',
    'FKKKFFFFKKKF',
    'FcFFFnnFFFcF',
    'FFFFmmmmFFFF',
    'FFFFwFFwFFFF',
    '.FFFFFFFFFF.',
  ], { F: FACE, K: K, W: W, c: CH, n: NOSE, m: M, w: W }, B.head);
  V.box(-5, 4, 11, 19, 5, 5, FACE, B.head);
  V.paint('z', 7, -6, 21, ['.f.ff..ff.f.', 'ffffffffffff'], { f: FW }, B.head);
  // tuft of fur on top, round ears (d1/d2 twitch)
  for (const [x, y, z] of [[-1, 22, 0], [0, 22, 0], [-1, 23, 0], [0, 22, 1], [-2, 22, -1], [1, 22, -1], [0, 23, 1], [-1, 24, 1], [0, 24, 1], [0, 25, 2], [1, 23, 0], [-2, 23, 0]]) V.set(x, y, z, FW, B.head);
  V.box(-9, -7, 18, 21, -2, 0, (x, y, z) => x === -8 && z === 0 && y >= 19 && y <= 20 ? FACEd : fluff(x, y, z), B.d1);
  V.box(6, 8, 18, 21, -2, 0, (x, y, z) => x === 7 && z === 0 && y >= 19 && y <= 20 ? FACEd : fluff(x, y, z), B.d2);
  // log club (prop): bark, end rings, snow cap, icicles
  V.box(-8, -7, 3, 3, -1, 3, (x, y, z) => V.has(x, y, z) ? undefined : BARKd, B.prop);
  for (let x = -10; x <= -5; x++) for (let y = 0; y <= 5; y++) for (let z = 4; z <= 10; z++) {
    const r = Math.hypot(x + 7, y - 2.5); if (r > 3.1) continue;
    const end = z === 10, top = y === 5 || (y === 4 && r > 2.4);
    V.set(x, y, z, end ? (Math.floor(r) & 1 ? RINGd : RING) : top && z > 5 ? SNOW : (hash3(x, y, z) < .35 ? BARKd : BARK), B.prop);
  }
  V.set(-9, -1, 8, ICE, B.prop, GL | E1); V.set(-6, -1, 9, ICE, B.prop, GL | E1); V.set(-6, -2, 9, ICE, B.prop, GL | E1);
  return { pal: [FW, FACE, BARK, T, ICE, CH] };
}
VOX.define('yeti_cub', {
  name: 'Yeti Cub', cls: 'tank', element: 'frost', height: 26, scale: 1.05,
  pivots: piv({ armA: [-7.5, 9.5, 0], armB: [7.5, 9.5, 0], prop: [-7.5, 3.5, .5], d1: [-7, 18, -1], d2: [6, 18, -1] }),
  parents: { d1: 'head', d2: 'head' },
  build: (V, K, T) => buildYeti(V, T),
  eyes: { boxes: [[-5, -3, 15, 17, 6, 6], [2, 4, 15, 17, 6, 6]], lid: 0x8fc6ee },
  // the log is carried tipped forward and a little out, so it stays clear of the big head
  idle: { breathe: 1.7, sway: 1.4, rate: 1.1, pose: { armA: { rx: -.3, rz: -.15 }, prop: { rx: -.25 }, armB: { rz: .1 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'swing', sparks: 'frost' },
  super: { style: 'leap', sparks: [0xbff4ff, 0xffffff, 0x8fc6ee] },
  particles: [{ kind: 'smoke', bone: 'head', at: [-.5, 13, 8], spread: [2, 0, 1], count: 2, rise: 4, speed: 1.2, colors: [0xf4f8ff, 0xdde8f4], emissive: 0, size: .8 }],
  hooks: {
    idle(J, t, A) {
      J.d1.rz = .12 * Math.sin(t * 1.3); J.d2.rz = -.12 * Math.sin(t * 1.3 + .5);
      const e = frac(t / 3.7); if (e < .06) { const k = Math.sin(e / .06 * Math.PI); J.d1.rz += .5 * k; }
      // shakes the snow off its fur every few seconds
      const c = frac(t / 6.2 + .55);
      if (c < .14) { const k = bump(c, 0, .14); J.fig.ry += .35 * Math.sin(c / .14 * Math.PI * 6) * k; J.head.rz += .08 * Math.sin(c / .14 * Math.PI * 6 + 1) * k; }
    },
    // swing / leap: the club arm opens outward and the log twists out, so the big log never passes through the head
    attack(J, p) { const w = eOut(seg(p, 0, .38)), r = eInOut(seg(p, .5, 1)); J.armA.rz -= .9 * w * (1 - r); J.prop.ry -= .6 * w * (1 - r); },
    super(J, p) { const w = eOut(seg(p, 0, .3)), r = eInOut(seg(p, .8, 1)); J.armA.rz -= 1.0 * w * (1 - r); J.armB.rz += 1.0 * w * (1 - r); J.prop.ry -= .8 * w * (1 - r); },
    fx(t, A, part, glow) {
      motes(t, A, part, 'fig', [0, 30, 0], [18, 2, 16], 5, 4.5, -28, [0xffffff, 0xe6f2ff], .6, 0, 4, 1.6);
      const c = frac(t / 6.2 + .55);
      if (c < .14 && Math.random() < .6) A.burst(A.at('head', [(Math.random() - .5) * 14, 18 + Math.random() * 4, 0]), 1, [0xffffff, 0xe6f2ff], { speed: 1, up: .8, size: .025, life: .5 });
    },
    impact(k, A, st, action) { if (action === 'super') A.burst(A.at('fig', [0, 1, 0]), 20, [0xffffff, 0xbff4ff], { speed: 1.4, up: 1.4, size: .05, life: .9, gravity: 3 }); },
  },
});

// ================================================================ 25 Kite Kid (ranger, storm)
function buildKiteKid(V, T) {
  const SK = 0xe9b48e, HAIR = 0x6a3a22, HAIRl = 0x84502e, COAT = 0xf6c945, COATd = 0xd9a52f, BOOT = 0x5a4ab0, K = 0x24160f, W = 0xffffff, M = 0x7a2e22, FR = 0xc98a62,
    KV = 0x7a5ae0, KVd = 0x5a3ec0, KY = 0xffe14a, SPAR = 0xf6efe0, REEL = 0x8a5a35, BAND = 0xf3e6d0;
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, SK, B.legA); V.box(1, 2, 2, 3, -1, 0, SK, B.legB);
  V.box(-5, 4, 3, 9, -3, 2, (x, y, z) => y === 3 ? COATd : (x === -1 && z === 2 ? COATd : COAT), B.body);
  for (const y of [5, 7]) V.set(0, y, 3, 0x5a4ab0, B.body, GL);
  V.paint('z', 3, -4, 8, ['..b.', '.bb.', 'bbbb', '.b..'], { b: [KV, 0] }, B.body);
  V.box(-5, 4, 9, 10, -4, 3, (x, y, z) => ((x + z) & 1) ? T : shade(T, .82), B.body); V.box(-5, -4, 6, 8, -5, -5, T, B.body);
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 6 ? COATd : COAT, arm);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 3, 5, -1, 1, SK, arm);
  });
  V.box(-7, -5, 4, 4, 2, 3, REEL, B.armA); V.box(-6, -6, 3, 5, 2, 3, SPAR, B.armA);
  // head: messy hair, freckles, gap-tooth grin, plaster on the nose
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (y >= 18 || z <= -4 || ((x === -6 || x === 5) && y >= 15 && z <= 1)) ? (hash3(x, y, z) < .2 ? HAIRl : HAIR) : SK, B.head);
  V.paint('z', 5, -6, 18, [
    'HHHHsHHHHHsH',
    'Hsbbssssbbsh',
    'sskwsssskwss',
    'sskksssskkss',
    'sfsfsppsfsfs',
    'sssmtmmtmsss',
    'ssssmmmmssss',
  ], { H: HAIR, h: HAIR, s: SK, b: HAIR, k: K, w: W, f: FR, p: BAND, m: M, t: W }, B.head);
  for (const [x, y, z] of [[-6, 20, 1], [-4, 20, 3], [-2, 21, 0], [0, 20, 2], [1, 21, -2], [3, 20, 1], [4, 20, -3], [-3, 20, -4], [-1, 22, -1], [2, 20, 4], [-5, 20, -2]]) V.set(x, y, z, hash3(x, y, z) < .4 ? HAIRl : HAIR, B.head);
  V.box(-6, 5, 20, 20, -6, 5, (x, y, z) => hash3(x, 7, z) < .5 ? HAIR : undefined, B.head);
  // the diamond kite (d1) with a fluttering bow tail (d2 -> d3)
  const KC = [-9.5, 24, -5];
  for (let x = -15; x <= -4; x++) for (let y = 18; y <= 29; y++) {
    const dx = Math.abs(x + .5 - KC[0]) / 5, dy = (y + .5 - KC[1]); const lim = dy > 0 ? 1 - dy / 5.5 : 1 + dy / 6.5; if (dx > lim) continue;
    const spar = Math.abs(x + .5 - KC[0]) < .6 || Math.abs(y + .5 - (KC[1] + 1)) < .6, left = x + .5 < KC[0], up = y + .5 > KC[1] + 1;
    V.set(x, y, -5, spar ? SPAR : ((left !== up) ? KV : KY), B.d1, spar ? 0 : E1);
    if (!spar && dx > lim - .25) V.set(x, y, -5, (left !== up) ? KVd : COATd, B.d1, E1);
  }
  V.paint('z', -4, -12, 27, ['...b.', '..bb.', '.bbbb', '..bb.', '..b..'], { b: [W, E2] }, B.d1);
  V.box(-10, -10, 15, 17, -5, -5, SPAR, B.d2); V.box(-11, -9, 15, 15, -5, -5, (x) => x === -10 ? KVd : 0xff5b4f, B.d2);
  V.box(-10, -10, 11, 14, -5, -5, SPAR, B.d3); V.box(-11, -9, 12, 12, -5, -5, (x) => x === -10 ? KVd : KY, B.d3); V.box(-11, -9, 11, 11, -5, -5, (x) => x === -10 ? KVd : KV, B.d3);
  return { pal: [COAT, KV, KY, T, HAIR, BOOT] };
}
const KITE_C = [-9.5, 24, -5], KITE_LO = [-9.5, 18.5, -4.5], KITE_OUT = -2;
VOX.define('kite_kid', {
  name: 'Kite Kid', cls: 'ranger', element: 'storm', height: 28,
  pivots: piv({ armA: [-5, 9.5, 0], armB: [5, 9.5, 0], d1: [-9.5, 22, -5], d2: [-9.5, 17.5, -5], d3: [-9.5, 14.5, -5] }),
  parents: { d2: 'd1', d3: 'd2' },
  build: (V, K, T) => buildKiteKid(V, T),
  eyes: { boxes: [[-4, -3, 15, 16, 5, 5], [2, 3, 15, 16, 5, 5]], lid: 0xe9b48e },
  idle: { pose: { armA: { rx: -1.05, rz: -.25 }, armB: { rz: .15 } }, bob: { d1: { ty: 1.1, rz: .1, rate: .55 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'zap', from: { bone: 'd1', at: KITE_C }, reach: 1.2 },
  super: { style: 'custom', time: 1.3, impacts: [.5] },
  glows: [{ bone: 'd1', at: KITE_C, r: .18, color: [1, .9, .35], a: .4, flicker: .35 }],
  particles: [{ kind: 'spark', bone: 'd1', at: KITE_C, spread: [12, 12, 2], count: 5, chance: .55, colors: 'storm', size: .65, speed: 1.4 }],
  hooks: {
    idle(J, t, A) {
      J.d1.tx = KITE_OUT + 1.2 * Math.sin(t * .9); J.d1.rz += .08 * Math.sin(t * 1.3);   // flies a little further out: clear of the hair
      J.d2.rz = .3 * Math.sin(t * 3.1); J.d3.rz = .45 * Math.sin(t * 3.1 - 1.2);
      const c = frac(t / 4.4); if (c < .12) { const k = bump(c, 0, .12); J.armA.rx += .35 * k; J.d1.ty -= 1.5 * k; }
    },
    super(J, p, A) {
      track(A, p, 'super');
      const yank = eOut(seg(p, 0, .15)) * (1 - seg(p, .15, .3)), dive = eIn(seg(p, .15, .5)), back = eInOut(seg(p, .6, 1));
      J.armA.rx += (.5 * yank - .2 * dive) * (1 - back); J.armA.rz -= .3 * dive * (1 - back);
      // the dive swings out wide first, then in onto the target; the return arcs out again (never through the head)
      J.d1.tz = 30 * dive * (1 - back); J.d1.ty = -16 * dive * (1 - back); J.d1.rx = -1.2 * dive * (1 - back);
      J.d1.tx = KITE_OUT + (9 * dive * dive - 5 * Math.sin(Math.PI * dive) * (1 - dive)) * (1 - back) - 5 * Math.sin(Math.PI * back);
      J.d2.rz = .9 * Math.sin(p * 30); J.d3.rz = 1.1 * Math.sin(p * 30 - 1);
    },
    impact(k, A, st, action) {
      if (action !== 'super') return;
      const q = A.at('d1', KITE_C);
      A.burst(q, 26, 'storm', { speed: 2.2, up: .6, size: .04, life: .55 });
      A.burst([q[0], .03, q[2]], 14, [0xffe14a, 0xc8b4ff], { speed: 2.4, up: .15, gravity: 0, size: .035, life: .45 });
    },
    fx(t, A, part, glow) {
      // the kite string, from the reel in the hand up to the kite
      const h = A.at('armA', [-6, 4, 2.5]), k = A.at('d1', KITE_LO);
      line(part, h, k, 16, .28, [.97, .95, .88], 0, .03);
      const s = cur(A);
      if (s && s.p > .3 && s.p < .62) { const q = A.at('d1', KITE_C); glow(q, .3, [1, .9, .4], .6); for (let i = 0; i < 3; i++) part([q[0] + (Math.random() - .5) * .25, q[1] + (Math.random() - .5) * .25, q[2] + (Math.random() - .5) * .25], .8, [1, .95, .5], 1); }
    },
  },
});

// ================================================================ 26 Mushroom Sage (caster, nature)
function buildSage(V, T) {
  const CAP = 0xd8402e, CAPd = 0xb02e22, CAPl = 0xec6a4a, DOT = 0xfff1dd, GILL = 0xe8d2b0, GILLd = 0xc8ae88, SK = 0xf2c4a4, NOSE = 0xf08a80, BRD = 0xf4f0e8, BRDd = 0xd8d0c4,
    ROBE = 0x4f8a3a, ROBEd = 0x3c6e2c, BOOT = 0x6a4a2c, WOOD = 0x7a5232, WOODd = 0x5a3a22, POD = 0xc8f06a, PODl = 0xf0ffb0, K = 0x24160f;
  V.box(-4, -2, 0, 1, 1, 4, BOOT, B.legA); V.box(1, 3, 0, 1, 1, 4, BOOT, B.legB); V.set(-3, 1, 5, BOOT, B.legA); V.set(2, 1, 5, BOOT, B.legB);
  V.box(-5, 4, 2, 9, -4, 3, (x, y, z) => y === 2 ? ROBEd : (hash3(x, y, z) < .1 ? ROBEd : ROBE), B.body);
  V.box(-6, 5, 0, 1, -5, 4, (x, y) => y === 0 ? ROBEd : ROBE, B.body);
  V.box(-5, 4, 6, 6, -4, 3, (x, y, z) => (z === 3 && (x === -1 || x === 0)) ? T : 0x8a5a35, B.body);
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB; let [a0, a1] = XR(f, -6, -5);
    V.box(a0, a1, 5, 9, -1, 0, (x, y) => y === 5 ? ROBEd : ROBE, arm);
    [a0, a1] = XR(f, -7, -5); V.box(a0, a1, 3, 4, -1, 1, SK, arm);
  });
  // head: shaded face, round nose, long beard down the robe
  V.box(-6, 5, 10, 18, -6, 5, (x, y, z) => SK, B.head);
  V.paint('z', 5, -6, 17, [
    'BBBBBBBBBBBB',
    'sBBBssssBBBs',
    'ssKwssssKwss',
    'ssKKssssKKss',
    'ssssssssssss',
  ], { B: BRD, s: SK, K: K, w: 0xffffff }, B.head);
  V.box(-2, 1, 12, 14, 6, 7, (x, y, z) => (z === 7 && (x === -2 || x === 1) && y === 14) || (z === 7 && y === 12 && (x === -2 || x === 1)) ? undefined : NOSE, B.head, GL);
  V.box(-6, 5, 5, 12, 6, 6, (x, y) => (y >= 12 && x >= -2 && x <= 1) ? undefined : (y < 8 && (x <= -5 || x >= 4)) ? undefined : (y < 6 && (x <= -4 || x >= 3)) ? undefined : (hash3(x, y, 6) < .25 ? BRDd : BRD), B.head);
  V.box(-5, 4, 6, 11, 7, 7, (x, y) => (y >= 11 && x >= -2 && x <= 1) ? undefined : (y < 8 && (x <= -4 || x >= 3)) ? undefined : (hash3(x, y, 7) < .25 ? BRDd : BRD), B.head);
  V.box(-2, 1, 3, 5, 6, 7, (x, y) => (y === 3 && (x === -2 || x === 1)) ? undefined : BRD, B.head);
  V.box(-6, -6, 11, 17, -3, 5, BRD, B.head); V.box(5, 5, 11, 17, -3, 5, BRD, B.head);
  // the huge spotted cap (extra: it puffs)
  for (let x = -10; x <= 9; x++) for (let z = -10; z <= 9; z++) {
    const r = Math.hypot(x + .5, z + .5); if (r > 9.6) continue;
    const top = Math.round(25 - (r / 9.6) * (r / 9.6) * 6.5);
    for (let y = 18; y <= top; y++) {
      const surf = y === top || r > 8.6;
      if (!surf && y > 18) continue;
      let c = y === 18 && r < 8.6 ? ((Math.floor(r * 1.4) & 1) ? GILL : GILLd) : (y <= 19 && r > 8.6 ? CAPd : (hash3(x, 1, z) < .15 ? CAPl : CAP));
      const dot = surf && y > 19 && (hash3(Math.floor((x + 20) / 3), 5, Math.floor((z + 20) / 3)) < .45) && ((x + 20) % 3 !== 2) && ((z + 20) % 3 !== 2);
      if (dot) c = DOT;
      V.set(x, y, z, c, B.extra, dot ? GL : 0);
    }
  }
  V.box(-3, 2, 17, 17, -3, 2, GILLd, B.extra);
  // spore staff (prop): crooked stick, glowing puffball cluster on top
  V.box(-6, -6, 0, 9, 1, 1, (x, y, z) => V.has(x, y, z) ? undefined : (y % 4 === 0 ? WOODd : WOOD), B.prop);
  V.box(-7, -7, 9, 10, 1, 1, WOOD, B.prop); V.set(-6, 11, 1, WOOD, B.prop);
  for (const [cx, cy, cz, r] of [[-6.5, 12.8, 1.5, 1.9], [-8.4, 11.8, 1.5, 1.2], [-4.9, 12, 2.2, 1.1]]) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    if (Math.hypot(x + .5 - cx, y + .5 - cy, z + .5 - cz) > r) continue; V.set(x, y, z, hash3(x, y, z) < .3 ? PODl : POD, B.prop, E2);
  }
  return { pal: [CAP, DOT, ROBE, T, BRD, POD] };
}
const SAGE_POD = [-6.5, 12.8, 1.5];
VOX.define('mushroom_sage', {
  name: 'Mushroom Sage', cls: 'caster', element: 'nature', height: 26,
  pivots: { legA: [-2.5, 1, 4], legB: [2.5, 1, 4], body: [0, 2, 0], head: [0, 10, 0], armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-5.5, 3.5, 1.5], extra: [-.5, 18, -.5] },
  parents: { legA: 'fig', legB: 'fig' },
  build: (V, K, T) => buildSage(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xf2c4a4 },
  // the cap sits level (the kit's default forward tilt of extra would sink its gills into the brow)
  idle: { breathe: .9, rate: .8, extraSwing: 0, pose: { armA: { rx: -.35, rz: -.35 }, prop: { rz: .3 }, armB: { rx: -.3, rz: .15 }, extra: { rx: -.12 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'cast', from: { bone: 'prop', at: SAGE_POD }, projectile: {
    build(V) { for (let x = -2; x <= 1; x++) for (let y = -2; y <= 1; y++) for (let z = -2; z <= 1; z++) if (Math.hypot(x + .5, y + .5, z + .5) < 2.2) V.set(x, y, z, hash3(x, y, z) < .3 ? 0xf0ffb0 : 0xa8e050, 0, 2); },
    spin: 'tumble', size: 1, glow: { r: .14, color: 0xb8f060 }, trail: [0xc8f06a, 0xf0ffb0, 0x8fd45f], burst: [0xc8f06a, 0xf0ffb0, 0x8fd45f] }, flight: .5, arc: .35 },
  super: { style: 'slam', time: 1.4, impacts: [.4] },
  glows: [{ bone: 'prop', at: SAGE_POD, r: .16, color: [.7, 1, .35], a: .55, flicker: .2 }],
  particles: [{ kind: 'rise', bone: 'prop', at: [-7.5, 14, 2.5], spread: [4, 1, 3], count: 4, rise: 7, speed: .9, colors: [0xd8ff8a, 0xf0ffb0, 0x9fe870], size: .5 }],
  hooks: {
    idle(J, t, A) {
      // the cap breathes in, then puffs out a cloud of spores
      const c = frac(t / 4.3 + .3);
      if (c < .3) { const inh = eOut(seg(c, 0, .2)), puff = bump(c, .2, .3); J.extra.sy *= 1 + .1 * inh * (1 - seg(c, .2, .24)) - .16 * puff; J.extra.sx *= 1 - .04 * inh + .08 * puff; J.extra.sz = J.extra.sx; J.head.rx -= .06 * inh; }
      J.extra.rz += .03 * Math.sin(t * 1.1);
    },
    // cast: the staff stays upright while the arm lifts out to the side; slam: staff raised upright, then swung down
    attack(J, p) { J.armA.rz -= .45 * bump(p, 0, .8); upright(J, 'armA', 'prop', -.47, -.41, .85); },
    super(J, p, A) {
      track(A, p, 'super');
      const w = eOut(seg(p, 0, .42)), s = eIn(seg(p, .42, .52)), r = eInOut(seg(p, .6, 1));
      J.armA.rz -= .5 * w * (1 - r); J.armB.rz += .75 * w * (1 - r); upright(J, 'armA', 'prop', -.47, -.41, (1 - s) * (1 - r));
    },
    hop(J) { upright(J, 'armA', 'prop', -.47, -.41, 1); },
    fidget(J, p, A, kind) { if (kind === 'glance') J.head.ry *= .55; },   // smaller glance: the head corner stays off the spore pod
    impact(k, A, st, action) {
      if (action !== 'super') return;
      A.burst(A.forward(1, .05), 22, [0xc8f06a, 0xf0ffb0, 0x8fd45f], { speed: 1.4, up: .7, gravity: -.2, size: .045, life: 1 });
    },
    fx(t, A, part, glow) {
      const c = frac(t / 4.3 + .3), n = c >= .2 && c < .3 ? 1 : 0;
      if (n && !A.__puff) { for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; A.burst(A.at('extra', [Math.cos(an) * 8 - .5, 18, Math.sin(an) * 8 - .5]), 1, [0xd8ff8a, 0xf0ffb0, 0xb8e060], { speed: .35, up: .3, gravity: -.35, size: .03, life: 1.3 }); } }
      A.__puff = n;
      // Super: a fairy ring of little mushrooms pops up around the target and puffs
      const s = cur(A);
      if (s && s.p > .38) {
        const g = A.forward(1.05, 0), grow = eOut(seg(s.p, .38, .55)) * (1 - seg(s.p, .9, 1));
        for (let i = 0; i < 7; i++) {
          const an = i / 7 * TAU + .3, q = [g[0] + Math.cos(an) * .3, 0, g[2] + Math.sin(an) * .3], sc = grow * (i & 1 ? 1 : .8);
          if (sc <= .02) continue;
          part([q[0], .02 * sc, q[2]], 1 * sc, [.96, .93, .85], 0); part([q[0], .05 * sc, q[2]], 1 * sc, [.96, .93, .85], 0);
          for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) part([q[0] + dx * .035 * sc, .085 * sc, q[2] + dz * .035 * sc], 1.05 * sc, dx || dz ? [.85, .25, .18] : [1, .95, .85], .3);
          if (Math.random() < .08) A.burst([q[0], .1, q[2]], 1, [0xd8ff8a, 0xf0ffb0], { speed: .2, up: .6, gravity: -.4, size: .025, life: .8 });
        }
        glow([g[0], .05, g[2]], .3, [.6, 1, .3], .35 * grow);
      }
    },
  },
});

})();
