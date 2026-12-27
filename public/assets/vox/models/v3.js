/* Blocklings models, batch V3: ursa, sabre, talon, pipa, rascal, tilda, bramble_knight,
   stone_mason, gargoyle, lantern_ghost, grave_digger.  Format: ../FORMAT.md */
(function () {
'use strict';
if (!window.VOX || !VOX.kit || !VOX.kit.B) return;
const { B, sym, mx, shade, cmix, hash3, clamp, lerp, frac, TAU, E1, E2, E3, GL, seg, sstep, eOut, eIn, eInOut, eBack } = VOX.kit;
const P_STD = { legA: [-2, 4, 0], legB: [2, 4, 0], body: [0, 4, 0], head: [0, 10, 0] };
const RX = (f, a, b) => [Math.min(f(a), f(b)), Math.max(f(a), f(b))];
const pulse = (c, a, b) => (c > a && c < b) ? Math.sin((c - a) / (b - a) * Math.PI) : 0;
const busy = A => !!(A.actor && (A.actor.act || A.actor.dieT0 != null));
const FIRE = [0xfff4b0, 0xffb43c, 0xff6a2a, 0xe8401f];
// VOXFIX-2: anti-clipping helpers. hopK = how far the kit's hop spreads the arms (p 0..1); steadyHop cancels it on the
// weapon arm (and optionally the off arm) so upright props don't tip into the head mid-jump.
const hopK = p => (p < .2 || p >= .8) ? 0 : Math.sin((p - .2) / .6 * Math.PI);
function steadyHop(J, p, a = 1, b = 0) { const k = hopK(p); J.armA.rz += .5 * k * a; J.armB.rz -= .5 * k * b; }

// ================================================================ URSA the Chieftain (tank, fire, hero)
function buildUrsa(V, T) {
  const SK = 0xf0b48c, CH = 0xe8806a, FUR = 0x7a4a2a, FURd = 0x5c3620, FURl = 0x9a663e, MUZ = 0xc89a6a, MUZd = 0xa87c52, NOSE = 0x24160f,
    BEARD = 0xff7a2a, BEARDd = 0xd9501c, BEARDl = 0xffb24a, GOLD = 0xf2c04a, GOLDd = 0xc8902c,
    TUN = 0x66626e, TUNd = 0x4e4a56, LEA = 0x6b4630, LEAd = 0x4f3222, BOOT = 0x43291b,
    IRON = 0x4a4c58, IRONd = 0x34363f, IRONl = 0x70748a, HOT = 0xff8a2a, HOTl = 0xffd27a, WOOD = 0x8a5a35, WOODd = 0x6b4426,
    K = 0x24160f, W = 0xffffff, TOOTH = 0xf4ecd8;
  const fur = (x, y, z) => { const h = hash3(x, y, z); return h < .2 ? FURd : h > .84 ? FURl : FUR; };
  // fur-cuffed boots, leather legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => z === 2 && y === 0 ? LEAd : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => z === 2 && y === 0 ? LEAd : BOOT, B.legB);
  V.box(-4, -2, 2, 2, -1, 1, fur, B.legA); V.box(1, 3, 2, 2, -1, 1, fur, B.legB);
  V.box(-3, -2, 3, 3, -1, 0, LEA, B.legA); V.box(1, 2, 3, 3, -1, 0, LEA, B.legB);
  // torso: red tunic, team belt with gold buckle, leather strap, fur mantle
  V.box(-5, 4, 4, 9, -3, 2, (x, y, z) => y === 4 ? LEAd : y === 5 ? T : y === 9 ? fur(x, y, z) : (((x + y * 2) & 3) === 0 ? TUNd : TUN), B.body);
  V.tint(-5, 4, 6, 8, 2, 2, (x, y) => (x + y === 10 || x + y === 11) ? LEA : undefined);
  V.box(-1, 0, 4, 6, 3, 3, (x, y) => y === 5 ? GOLD : GOLDd, B.body, GL);
  V.box(-6, 5, 9, 9, -4, 3, fur, B.body);
  // bear pelt cape down the back (ragged hem)
  V.box(-5, 4, 1, 9, -4, -4, (x, y, z) => y === 1 && hash3(x, 1, 7) < .5 ? undefined : fur(x, y, z), B.body);
  V.box(-4, 3, 2, 8, -5, -5, (x, y, z) => y <= 3 && hash3(x, y, 9) < .4 ? undefined : fur(x, y, z), B.body);
  // arms: bear-paw pauldrons with claws, bracers, gloves
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -8, -6); V.box(a0, a1, 8, 10, -2, 2, fur, arm);
    for (const x of [-8, -6]) V.set(f(x), 8, 3, TOOTH, arm, GL);
    [a0, a1] = RX(f, -7, -6); V.box(a0, a1, 5, 7, -1, 0, (x, y) => y === 5 ? LEA : SK, arm);
    [a0, a1] = RX(f, -8, -6); V.box(a0, a1, 2, 4, -1, 1, (x, y) => y === 4 ? LEA : LEAd, arm);
    V.set(f(-7), 5, 1, GOLD, arm, GL);
  });
  // head
  V.box(-6, 5, 10, 19, -6, 5, SK, B.head);
  V.paint('z', 5, -6, 18, [
    'ssssssssssss',
    'sbbbssssbbbs',
    'sssbbssbbsss',
    'sswKsssswKss',
    'sskKssssKkss',
    'srssssssssrs',
    'dddsssssslld',
    'dllllllllllld'.slice(0, 12),
    'dddddddddddd',
  ], { s: SK, b: BEARDd, k: K, K: K, w: W, r: CH, d: BEARD, l: BEARDl }, B.head);
  V.box(-1, 0, 13, 15, 6, 6, (x, y) => y === 13 ? shade(SK, .9) : shade(SK, .97), B.head); // big nose
  // beard volume: front slab, chin, sides, moustache
  V.box(-5, 4, 9, 12, 6, 6, (x, y, z) => hash3(x, y, z) < .25 ? BEARDd : BEARD, B.head);
  V.box(-4, 3, 8, 11, 7, 7, (x, y, z) => hash3(x, y, z) < .25 ? BEARDl : BEARD, B.head);
  V.box(-4, 3, 7, 9, 3, 5, (x, y, z) => hash3(x, y, z) < .3 ? BEARDd : BEARD, B.head);
  V.box(-6, -6, 10, 13, 0, 5, BEARDd, B.head); V.box(5, 5, 10, 13, 0, 5, BEARDd, B.head);
  V.box(-5, 4, 12, 12, 7, 7, (x) => (x === -5 || x === 4) ? BEARDd : BEARDl, B.head);
  V.set(-6, 11, 7, BEARDl, B.head); V.set(5, 11, 7, BEARDl, B.head);
  V.box(-1, 0, 10, 10, 8, 8, 0x7a2e22, B.head); // grin peeking through
  // bear-pelt hood: crown, side flaps, back
  V.box(-7, 6, 19, 21, -7, 6, fur, B.head);
  V.box(-6, 5, 22, 22, -6, 5, fur, B.head);
  V.box(-7, -7, 12, 18, -7, 2, fur, B.head); V.box(6, 6, 12, 18, -7, 2, fur, B.head);
  V.box(-7, 6, 11, 18, -7, -7, fur, B.head);
  V.box(-6, 5, 19, 19, 7, 7, (x) => (x === -3 || x === 2) ? TOOTH : FURd, B.head);
  V.set(-3, 18, 7, TOOTH, B.head, GL); V.set(2, 18, 7, TOOTH, B.head, GL);
  // bear face on the hood: snout, nose, beady eyes, brow
  V.box(-2, 1, 19, 21, 7, 9, (x, y, z) => y === 19 ? MUZd : MUZ, B.head);
  V.box(-1, 0, 21, 21, 9, 10, NOSE, B.head, GL); V.box(-1, 0, 20, 20, 10, 10, NOSE, B.head, GL);
  V.box(-2, 1, 18, 18, 9, 9, (x) => (x === -2 || x === 1) ? TOOTH : undefined, B.head, GL);
  V.box(-5, 4, 22, 22, 6, 7, (x) => (x === -4 || x === 3) ? K : FURd, B.head, GL);
  V.set(-4, 22, 8, W, B.head); V.set(3, 22, 8, W, B.head);
  V.box(-5, 4, 23, 23, 3, 6, fur, B.head);
  sym(V, (s, f) => { const [e0, e1] = RX(f, -6, -4); V.box(e0, e1, 23, 25, -1, 1, (x, y, z) => z === 1 && y < 25 && x === f(-5) ? MUZd : fur(x, y, z), B.head); });
  // fiery braids (extra, swing from the chin)
  for (const bx of [-4, 2]) {
    for (let y = 2; y <= 8; y++) {
      const o = (y & 1) ? 0 : 1;
      V.set(bx + o, y, 7, (y & 1) ? BEARD : BEARDd, B.extra);
      V.set(bx + 1 - o, y, 7, y === 2 ? HOTl : BEARDl, B.extra, y <= 3 ? E2 : 0);
    }
    V.box(bx, bx + 1, 5, 5, 7, 8, GOLD, B.extra, GL);
  }
  // flaming axe (prop): upright haft through the right fist, crescent head facing forward with a glowing edge
  V.box(-10, -9, 0, 18, 0, 1, (x, y, z) => y === 0 ? GOLD : (y === 6 || y === 7) ? LEA : ((x + y) & 3) ? WOOD : WOODd, B.prop);
  V.box(-10, -9, 19, 19, 0, 1, IRONl, B.prop, GL);
  V.box(-11, -8, 12, 16, -1, 2, (x, y, z) => (y === 12 || y === 16) ? IRONl : IRONd, B.prop, GL);
  const hh = { 3: 1, 4: 2, 5: 2, 6: 3, 7: 4, 8: 4, 9: 4 }, CY = 14;
  for (let z = 3; z <= 9; z++) for (let y = CY - hh[z]; y <= CY + hh[z]; y++) {
    const edge = z === 9 || Math.abs(y - CY) > hh[z + 1];
    const near = !edge && (z === 8 || Math.abs(y - CY) > (hh[z + 2] ?? 9));
    for (const x of [-10, -9]) {
      if (edge) V.set(x, y, z, (z === 9 && Math.abs(y - CY) < 3) ? HOTl : HOT, B.prop, E3);
      else if (near) V.set(x, y, z, HOT, B.prop, E2);
      else V.set(x, y, z, hash3(x, y, z) < .15 ? IRONl : IRON, B.prop, GL);
    }
  }
  V.box(-10, -9, 14, 14, -3, -2, IRONd, B.prop, GL); // back spike
  V.set(-11, 14, 3, GOLD, B.prop, GL); V.set(-8, 14, 3, GOLD, B.prop, GL);
  V.box(-9, -8, 3, 4, 0, 1, LEAd, B.prop); // grip wrap meeting the fist // rune studs
  return { pal: [FUR, BEARD, TUN, T, IRON, HOT] };
}

// ================================================================ SABRE the Blademaster (fighter, frost, hero)
function buildSabre(V, T) {
  const SK = 0xf5d0b5, CH = 0xf2a490, HAIR = 0x262a45, HAIRl = 0x3a4170, K = 0x1b1d30, IRIS = 0x5fc8ff, W = 0xffffff, M = 0x9a4040,
    GI = 0xe4edf7, GId = 0xbccbe0, GIl = 0xf6f9fd, COL = 0x2b376c, PANT = 0x252b50, BOOT = 0x1d2036, WRAP = 0xdbe4f2,
    SC = 0x4cc4ec, SCd = 0x2c9fd2, ARM = 0xc4e8ff, ARMd = 0x8ec6ea,
    ICE = 0x9fe2ff, ICEl = 0xeefcff, ICEd = 0x58b8e4, HILT = 0x2a2440, GUARD = 0xd2dbe8;
  // boots with wraps, wide trousers
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? WRAP : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? WRAP : BOOT, B.legB);
  V.box(-4, -1, 2, 3, -2, 1, (x, y, z) => y === 2 && hash3(x, y, z) < .3 ? shade(PANT, .85) : PANT, B.legA); V.box(0, 3, 2, 3, -2, 1, PANT, B.legB);
  // tunic with crossover collar, team sash and knot
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y === 4 ? GId : y === 5 ? T : (hash3(x, y, z) < .07 ? GIl : GI), B.body);
  V.paint('z', 2, -4, 9, ['.CC..CC.', '..CC.C..', '...CC...', '...C....'], { C: COL }, B.body);
  V.box(3, 4, 4, 5, 3, 3, shade(T, .85), B.body); V.box(4, 4, 2, 3, 3, 3, T, B.body);
  // scarf around the neck + front knot
  V.box(-5, 4, 8, 9, -4, 3, (x, y, z) => ((x + z + y) % 3 === 0) ? SCd : SC, B.body);
  V.box(-3, -2, 6, 7, 4, 4, SC, B.body); V.box(-3, -3, 5, 5, 4, 4, SCd, B.body);
  // arms: sleeves, wrapped forearms; ice shoulder plate on the off side
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 6 ? GId : GI, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 5, -1, 1, (x, y) => y === 5 ? WRAP : SK, arm);
  });
  V.box(4, 7, 9, 10, -2, 1, (x, y) => y === 9 ? ARMd : ARM, B.armB, GL); V.box(5, 7, 8, 8, -2, 1, ARMd, B.armB, GL);
  // head: hair, bangs, face
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => (y >= 19 || z <= -3 || ((x === -6 || x === 5) && z <= 2 && y >= 12)) ? (hash3(x, y, z) < .18 ? HAIRl : HAIR) : SK, B.head);
  V.paint('z', 5, -6, 20, [
    'HHHHHHHHHHHH',
    'HHHHHHHHsHHH',
    'HHHHsHHsssHH',
    'HbbbssssbbbH',
    'HsKKssssKKsH',
    'HsWIssssIWsH',
    'HsIIssssIIsH',
    'HrssssssssrH',
    'HssssMMssssH',
    'HssssssssssH',
    'ssssssssssss',
  ], { H: HAIR, s: SK, b: HAIR, K: K, W: W, I: IRIS, r: CH, M: M }, B.head);
  V.box(-6, 3, 20, 20, 6, 6, HAIR, B.head); V.box(-6, 0, 19, 19, 6, 6, (x) => x === -2 ? undefined : HAIRl, B.head); V.box(-6, -5, 15, 18, 6, 6, HAIR, B.head);
  V.box(-1, 0, 13, 13, 6, 6, shade(SK, .93), B.head);
  V.box(-6, 5, 21, 21, -5, 3, (x, y, z) => hash3(x, y, z) < .2 ? HAIRl : HAIR, B.head);
  // high ponytail (extra): ribbon tie, short rise, arc back, long fall
  const hc = (x, y, z) => hash3(x, y, z) < .25 ? HAIRl : HAIR;
  V.box(-1, 0, 22, 22, -3, -2, ICEd, B.extra, GL); V.box(-1, -1, 20, 21, -1, -1, ICEd, B.extra); V.box(0, 0, 19, 21, -1, -1, ICE, B.extra);
  V.box(-1, 0, 23, 26, -3, -2, hc, B.extra);
  V.box(-1, 0, 27, 27, -4, -2, hc, B.extra); V.box(-1, 0, 26, 27, -6, -5, hc, B.extra);
  V.box(-1, 0, 21, 25, -7, -7, hc, B.extra); V.box(0, 1, 17, 21, -8, -8, hc, B.extra); V.box(1, 1, 15, 16, -8, -8, HAIRl, B.extra);
  // curved ice blades, built pointing down in the bind pose (posed forward / reverse grip in idle)
  const bz = (d) => Math.round(Math.pow(d / 9, 2) * 3);
  V.box(-6, -6, 1, 6, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : y === 6 ? GUARD : HILT, B.prop);
  V.box(-7, -5, 1, 1, -1, 1, GUARD, B.prop, GL);
  for (let d = 0; d <= 9; d++) { const y = -d, z0 = bz(d) - 1;
    V.set(-6, y, z0, ICEl, B.prop, E2 | GL); V.set(-6, y, z0 + 1, d > 7 ? ICEl : ICE, B.prop, E1 | GL); if (d < 7) V.set(-6, y, z0 + 2, ICEd, B.prop, E1); }
  V.set(-6, -10, bz(10), ICEl, B.prop, E3);
  V.box(5, 5, 1, 6, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : y === 6 ? GUARD : HILT, B.prop2);
  V.box(4, 6, 1, 1, -1, 1, GUARD, B.prop2, GL);
  for (let d = 0; d <= 8; d++) { const y = -d, z0 = bz(d) - 1;
    V.set(5, y, z0, ICEl, B.prop2, E2 | GL); V.set(5, y, z0 + 1, d > 6 ? ICEl : ICE, B.prop2, E1 | GL); if (d < 6) V.set(5, y, z0 + 2, ICEd, B.prop2, E1); }
  V.set(5, -9, bz(9), ICEl, B.prop2, E3);
  // long scarf tail in two segments (d1 -> d2) streaming behind
  V.box(2, 3, 8, 9, -10, -5, (x, y, z) => (z === -7) ? SCd : SC, B.d1);
  V.box(2, 3, 8, 9, -16, -11, (x, y, z) => z <= -15 ? (y === 8 && (x + z) & 1 ? undefined : T) : z === -13 ? SCd : SC, B.d2);
  return { pal: [GI, SC, HAIR, T, ICE, SK] };
}

// ================================================================ TALON the Ranger (ranger, storm, hero)
function buildTalon(V, T) {
  const SK = 0xe8b48e, CH = 0xe58f78, K = 0x24160f, W = 0xffffff, AMB = 0xf2a73a, M = 0x7a3a2a, BRW = 0x5e432a,
    FE = 0x8a6440, FEd = 0x5e432a, FEl = 0xe8d6b2, TUN = 0x3f6b3a, TUNd = 0x2f5430, TUNl = 0x50804a, LEG = 0x4a5040, BOOT = 0x4a3124, LEA = 0x6e4a30, LEAd = 0x55381f,
    BOLT = 0xffe14a, BOLTl = 0xfff6b0, VIO = 0xb9a4ff, WOOD = 0x9a6a3a, WOODd = 0x744e2a, STR = 0xf4f0e6,
    HK = 0x5d6b8c, HKd = 0x434e6a, HKc = 0xf6f4ee, HKs = 0xffe14a, BEAK = 0xf2c14e, BEAKd = 0x3a2a20;
  const feath = (x, y, z) => { const h = hash3(x, y, z); return h < .18 ? FEd : h > .86 ? FEl : FE; };
  // boots, leggings
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 1 ? LEA : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 1 ? LEA : BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, LEG, B.legA); V.box(1, 2, 2, 3, -1, 0, LEG, B.legB);
  // tunic, team belt, quiver strap, quiver on the back
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y === 4 ? TUNd : y === 5 ? T : (hash3(x, y, z) < .08 ? TUNl : TUN), B.body);
  V.tint(-4, 3, 6, 9, 2, 2, (x, y) => (x - y === -7 || x - y === -8) ? LEA : undefined);
  V.box(-1, 0, 5, 5, 3, 3, BOLT, B.body, GL);
  V.box(0, 3, 3, 9, -5, -4, (x, y) => y === 3 ? LEAd : LEA, B.body);
  for (const [x, c] of [[0, FEl], [1, BOLT], [2, FEl], [3, VIO]]) { V.box(x, x, 10, 11, -5, -5, WOODd, B.body); V.set(x, 12, -5, c, B.body, c === BOLT ? E1 : 0); }
  // falconer pad on the right shoulder (perch)
  V.box(-11, -5, 9, 10, -2, 1, (x, y) => y === 10 ? LEA : LEAd, B.body);
  V.box(-11, -9, 8, 8, -2, 1, LEAd, B.body);
  // arms
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 5, 8, -1, 0, (x, y) => y === 5 ? LEA : TUN, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 4, -1, 1, LEA, arm);
  });
  // head + feathered cowl
  V.box(-6, 5, 10, 19, -6, 5, SK, B.head);
  V.paint('z', 5, -6, 18, [
    'ssssssssssss',
    'sbbbssssbbbs',
    'sssbssssbsss',
    'sswKssssKwss',
    'ssAAssssAAss',
    'srssssssssrs',
    'ssssssssssss',
    'sssssMMMssss',
    'ssssssssssss',
  ], { s: SK, b: BRW, K: K, w: W, A: AMB, r: CH, M: M }, B.head);
  V.box(-1, 0, 13, 14, 6, 6, shade(SK, .94), B.head);
  V.box(-7, 6, 19, 21, -7, 6, feath, B.head);
  V.box(-6, 5, 22, 22, -6, 4, feath, B.head);
  V.box(-7, -7, 11, 18, -7, 3, feath, B.head); V.box(6, 6, 11, 18, -7, 3, feath, B.head);
  V.box(-7, 6, 10, 18, -7, -7, feath, B.head);
  // scalloped feather brim over the brow, feather tips on the cheeks
  for (let x = -7; x <= 6; x++) { V.set(x, 19, 7, (x & 1) ? FEl : FE, B.head); if (x & 1) V.set(x, 18, 7, FEl, B.head); }
  for (const x of [-7, 6]) for (let y = 11; y <= 17; y += 2) V.set(x, y, 4, FEl, B.head);
  V.box(-7, 6, 18, 18, 6, 6, FEd, B.head);
  // feather crest (one storm-yellow feather)
  for (const [x, h, c, fl] of [[-3, 3, FE, 0], [-1, 4, FEl, 0], [0, 5, BOLT, E1], [2, 4, FE, 0], [4, 2, FEd, 0]]) V.box(x, x, 23, 22 + h, -3 + (x & 1), -2 + (x & 1), (xx, y) => y === 22 + h ? (c === BOLT ? BOLTl : FEl) : c, B.head, fl);
  // bow (prop2): limbs along z in the bind pose, string on the +y side
  for (let z = -8; z <= 8; z++) { const a = Math.abs(z), y = 4 + (a > 3 ? Math.round((a - 3) * .5) : 0); for (const x of [6, 7]) { V.set(x, y, z, a <= 1 ? T : (a === 8 ? BOLT : (a & 1 ? WOOD : WOODd)), B.prop2, a === 8 ? E1 : 0); if (a > 2 && a < 7) V.set(x, y - 1, z, WOODd, B.prop2); } }
  V.box(6, 6, 7, 7, -7, 7, (x, y, z) => V.has(x, y, z) ? undefined : STR, B.prop2);
  // lightning arrow (prop): hanging from the right fist in the bind pose
  V.box(-6, -6, -6, 5, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : (y & 1) ? BOLT : BOLTl, B.prop, E2);
  V.box(-7, -5, 4, 5, 0, 0, (x, y) => y === 5 ? VIO : W, B.prop); V.set(-6, 6, 0, VIO, B.prop);
  V.set(-6, -7, 0, BOLTl, B.prop, E3); V.set(-5, -8, 0, BOLT, B.prop, E3); V.set(-6, -9, 0, BOLTl, B.prop, E3); V.set(-7, -8, 0, BOLT, B.prop, E3);
  // hawk: body (extra) on the perch, head d1, wings d2 (outer) + d3 (inner)
  V.box(-12, -9, 11, 14, -2, 1, (x, y, z) => z === 1 && x > -12 && x < -9 ? (hash3(x, y, z) < .3 ? 0xc9ccd6 : HKc) : (hash3(x, y, z) < .2 ? HKd : HK), B.extra);
  V.box(-11, -10, 11, 12, -4, -3, HKd, B.extra); V.box(-11, -10, 10, 10, -5, -5, HKc, B.extra);
  V.box(-12, -12, 11, 11, 0, 1, BEAK, B.extra); V.box(-9, -9, 11, 11, 0, 1, BEAK, B.extra);
  V.set(-12, 10, 1, BEAKd, B.extra); V.set(-9, 10, 1, BEAKd, B.extra);
  V.box(-12, -9, 15, 17, -2, 1, (x, y, z) => y === 17 ? HKd : (z === 1 ? HKc : HK), B.d1);
  V.box(-11, -10, 15, 16, 2, 2, BEAK, B.d1, GL); V.set(-11, 15, 3, BEAKd, B.d1); V.set(-10, 15, 3, BEAK, B.d1, GL);
  for (const x of [-12, -9]) { V.set(x, 16, 0, K, B.d1, GL); V.set(x, 16, 1, BEAK, B.d1); V.set(x, 17, 0, HKc, B.d1); }
  V.box(-13, -13, 11, 14, -3, 1, (x, y, z) => y === 11 ? HKd : (y === 13 && (z & 1) ? HKs : HK), B.d2, 0);
  V.box(-8, -8, 11, 14, -3, 1, (x, y, z) => y === 11 ? HKd : (y === 13 && (z & 1) ? HKs : HK), B.d3);
  return { pal: [TUN, FE, HK, T, BOLT, SK] };
}

// ================================================================ PIPA the Bogsage (caster, nature, hero)
function buildPipa(V, T) {
  const SK = 0xf6d2b4, CH = 0xf3a08e, FRK = 0xd99a72, K = 0x1e2a22, W = 0xffffff, IR = 0x3f8a5a, M = 0x9a3e3a,
    HAIR = 0x8a4a2a, HAIRl = 0xa65e36, ROBE = 0x3e8f7a, ROBEd = 0x2e6f5e, ROBEl = 0x56a88e, BOOT = 0x5a4030, CRM = 0xf0e6c8,
    LP = 0x46a04e, LPd = 0x2f7f3a, LPl = 0x74c062, LPu = 0x236a30, PK = 0xff8fc0, PKl = 0xffd6ea, PKd = 0xe0609a, YEL = 0xffd84a,
    WOOD = 0x7a5232, WOODd = 0x5a3a22, MOSS = 0x7db347,
    FR = 0xb4e64a, FRd = 0x8fcc36, FRs = 0x5f9a2a, FRb = 0xfff4c0, FRy = 0xffe27a;
  // boots, legs hidden by the robe
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, ROBEd, B.legA); V.box(1, 2, 2, 3, -1, 0, ROBEd, B.legB);
  // robe: flared skirt, reed embroidery, team belt with a seed pouch
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y === 6 ? T : (hash3(x, y, z) < .07 ? ROBEl : ROBE), B.body);
  V.box(-5, 4, 2, 5, -4, 3, (x, y, z) => y === 2 ? ROBEd : ((y === 3 || y === 4) && z === 3 && (x & 1) === 0 ? LPl : ROBE), B.body);
  V.box(2, 3, 4, 5, 3, 3, CRM, B.body); V.set(2, 6, 3, LPd, B.body);
  V.box(-2, 1, 9, 9, 3, 3, ROBEl, B.body);
  // arms
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 6 ? ROBEl : ROBE, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 5, -1, 1, SK, arm);
  });
  // head: face, braids
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (z <= -3 || ((x === -6 || x === 5) && z <= 1)) && y >= 12 ? (hash3(x, y, z) < .2 ? HAIRl : HAIR) : SK, B.head);
  V.paint('z', 5, -6, 19, [
    'HHHHHHHHHHHH',
    'HHsHHHHHHsHH',
    'Hssbbssbbs sH'.replace(' ', ''),
    'HsKKssssKKsH',
    'HsKWssssKWsH',
    'HsIIssssIIsH',
    'HrfrssssrfrH',
    'sssssssssss s'.replace(' ', ''),
    'ssssMssMssss',
    'sssssMMsssss',
  ], { H: HAIR, s: SK, b: HAIR, K: K, W: W, I: IR, r: CH, f: FRK, M: M }, B.head);
  V.set(-1, 13, 6, shade(SK, .94), B.head);
  sym(V, (s, f) => { V.box(f(-7), f(-7), 8, 15, -1, 0, (x, y) => y === 9 ? PK : (y & 1 ? HAIR : HAIRl), B.head); V.set(f(-7), 8, 1, PKl, B.head); });
  // lily-pad hat: drooping rim, radial veins, a notch; lotus flower (extra) on top
  for (let x = -8; x <= 7; x++) for (let z = -8; z <= 7; z++) {
    const d = Math.hypot(x + .5, z + .5); if (d > 7.9) continue;
    const an = Math.atan2(z + .5, x + .5), na = Math.abs(((an - .75 + Math.PI) % TAU + TAU) % TAU - Math.PI);
    if (na < .22 && d > 1.5) continue; // notch toward the front-right
    const vein = Math.abs(Math.sin(an * 4)) < .16 && d > 2;
    const y = d > 6.2 ? 20 : 21;
    V.set(x, y, z, vein ? LPd : (hash3(x, 3, z) < .1 ? LPl : LP), B.head);
    if (d > 6.2 && d <= 7.9) V.set(x, 19, z, d > 7.2 ? LPu : undefined, B.head);
    if (d < 3.2) V.set(x, 22, z, d < 1.5 ? LPd : LP, B.head);
  }
  V.box(-2, 1, 23, 23, -2, 1, (x, y, z) => ((x === -2 || x === 1) && (z === -2 || z === 1)) ? undefined : PKd, B.extra);
  V.paint('y', 24, -3, -3, ['..P..', '.PpP.', 'PpYpP', '.PpP.', '..P..'].map(r => '.' + r), { P: PK, p: PKl, Y: [YEL, E1] }, B.extra);
  V.box(-1, 0, 25, 25, -1, 0, (x, y, z) => (x + z) & 1 ? PKl : PK, B.extra); V.set(-1, 26, -1, PKl, B.extra); V.set(0, 25, 0, YEL, B.extra, E2);
  V.box(-2, 1, 24, 24, -2, 1, (x, y, z) => V.has(x, y, z) ? undefined : PK, B.extra);
  // gnarled staff (prop) with a crook that leans outward, mossy
  V.box(-8, -8, 0, 14, 0, 0, (x, y, z) => (hash3(x, y, z) < .2 ? MOSS : ((y & 3) ? WOOD : WOODd)), B.prop);
  for (const [x, y] of [[-8, 15], [-9, 15], [-9, 16], [-10, 16], [-11, 16], [-12, 16], [-13, 16], [-14, 16], [-14, 15], [-14, 14]]) V.set(x, y, 0, (x + y) & 1 ? WOOD : WOODd, B.prop);
  V.box(-13, -11, 17, 17, -1, 1, WOODd, B.prop);
  V.set(-8, 9, 1, MOSS, B.prop); V.set(-8, 4, 1, LPd, B.prop); V.set(-14, 13, 0, LPl, B.prop); V.set(-15, 13, 0, LP, B.prop);
  // frog on the crook: body d1, throat sac d2, eyelids d3
  V.box(-14, -10, 18, 20, -1, 2, (x, y, z) => (z === 2 && y === 18 && x > -14 && x < -10) ? FRb : (hash3(x, y, z) < .2 ? FRs : (y === 20 ? FR : FRd)), B.d1);
  V.box(-15, -14, 18, 18, 1, 3, FRd, B.d1); V.box(-10, -9, 18, 18, 1, 3, FRd, B.d1);
  V.box(-14, -10, 19, 19, 3, 3, (x) => (x === -14 || x === -10) ? FR : K, B.d1);
  for (const x of [-14, -10]) { V.box(x, x, 21, 21, 0, 2, FR, B.d1); V.set(x, 21, 3, K, B.d1, GL); V.set(x, 22, 2, FRy, B.d1); }
  V.box(-13, -11, 17, 18, 3, 3, FRb, B.d2);
  for (const x of [-14, -10]) { V.set(x, 22, 3, FR, B.d3); V.set(x, 21, 4, FR, B.d3); V.set(x, 22, 1, FR, B.d3); }
  return { pal: [ROBE, LP, PK, T, FR, SK] };
}

// ================================================================ RASCAL the Trickster (fighter, shadow, hero)
function buildRascal(V, T) {
  const SK = 0xe9b48f, K = 0x1e1626, W = 0xffffff, IR = 0x8a5be0, BRW = 0x3a2418,
    BD = 0x7b3fb0, BDd = 0x5e2e8c, DOT = 0xf4eaff, CAP = 0x3a2f4a, CAPd = 0x2a2238, CAPl = 0x4c3f60, FE = 0xf3c14e, FEd = 0xc9962e, FEt = 0xb98cff,
    VEST = 0x3b3548, VESTd = 0x2c2738, SH = 0xe8dcc6, SHd = 0xcdbfa6, PANT = 0x4a3a5c, BOOT = 0x4a3124, GOLD = 0xf3c14e, GOLDd = 0xc9962e,
    SACK = 0xb08a5a, SACKd = 0x8a6a42, ROPE = 0x6b4a2a, BL = 0xd6d0ea, BLl = 0xf6f2ff, HILT = 0x3a2a4a;
  // boots with gold buckles, trousers
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB);
  V.set(-3, 1, 3, GOLD, B.legA, GL); V.set(2, 1, 3, GOLD, B.legB, GL);
  V.box(-3, -2, 2, 3, -1, 0, PANT, B.legA); V.box(1, 2, 2, 3, -1, 0, PANT, B.legB);
  // shirt + open vest, team sash, belt
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y === 4 ? VESTd : y === 5 ? T : ((z === 2 && x >= -1 && x <= 0) ? SH : (hash3(x, y, z) < .07 ? VESTd : VEST)), B.body);
  V.box(-1, 0, 6, 9, 2, 2, (x, y) => y === 7 ? SHd : SH, B.body);
  V.set(-2, 8, 3, GOLD, B.body, GL); V.set(-2, 6, 3, GOLD, B.body, GL);
  V.box(-4, -3, 4, 5, 3, 3, shade(T, .8), B.body);
  // coin sack on the left hip
  V.box(4, 6, 3, 6, -2, 0, (x, y, z) => y === 6 ? ROPE : (hash3(x, y, z) < .25 ? SACKd : SACK), B.body);
  V.box(4, 6, 7, 7, -2, 0, (x, y, z) => (x + z) & 1 ? GOLD : GOLDd, B.body, GL); V.set(5, 8, -1, GOLD, B.body, GL);
  // arms: shirt sleeves, dark gloves
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 6 ? SHd : SH, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 5, -1, 1, (x, y) => y === 5 ? CAPl : CAP, arm);
  });
  // head: sly eyes, polka-dot bandana over nose and mouth
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (z <= -3 || ((x === -6 || x === 5) && z <= 0)) && y >= 13 ? BRW : SK, B.head);
  V.paint('z', 5, -6, 18, [
    'BBssssssssBB',
    'BssbbbssssBB',
    'BsbssssbbbsB',
    'ssKWssssKWss',
    'ssKIssssKIss',
  ], { B: BRW, s: SK, b: BRW, K: K, W: W, I: IR }, B.head);
  V.box(-6, 5, 10, 13, -6, 5, (x, y, z) => ((x === -6 || x === 5 || z === 5 || z === -6)) ? (((x * 3 + y * 5 + z * 7) % 5 === 0) ? DOT : BD) : undefined, B.head);
  V.paint('z', 6, -6, 13, [
    'bbbbbbbbbbbb',
    'bdbbbbbbbdbb',
    '.bbbdbbdbbb.',
    '..bbbbbbbb..',
    '....bdbb....',
    '.....bb.....',
  ], { b: BD, d: DOT }, B.head);
  V.box(-1, 0, 13, 13, 7, 7, BDd, B.head); // nose bump under the cloth
  V.box(-7, -6, 11, 12, -7, -7, BD, B.head); V.box(-7, -7, 9, 10, -8, -8, BDd, B.head); V.set(-6, 10, -8, BD, B.head); // knot tails
  // feathered cap: band, sloped crown, front peak
  V.box(-7, 6, 18, 19, -7, 6, (x, y) => y === 18 ? CAPd : CAP, B.head);
  V.box(-6, 5, 20, 20, -6, 5, (x, y, z) => hash3(x, y, z) < .12 ? CAPl : CAP, B.head);
  V.box(-5, 4, 21, 21, -6, 2, CAP, B.head); V.box(-4, 3, 22, 22, -6, -1, CAPl, B.head); V.box(-3, 2, 23, 23, -6, -3, CAP, B.head);
  V.box(-6, 5, 18, 18, 7, 9, (x, y, z) => z === 9 ? CAPd : CAP, B.head);
  V.box(4, 6, 19, 20, 3, 5, T, B.head);
  // long gold feather (extra) sweeping up and back
  V.set(6, 20, 2, FEd, B.extra);
  for (let i = 1; i <= 7; i++) { const x = 5 + Math.round(i * .3), y = 20 + i, z = 2 - Math.round(i * .7);
    V.set(x, y, z, i >= 6 ? FEt : FE, B.extra, i >= 6 ? E1 : 0); V.set(x, y, z - 1, i >= 6 ? FEt : (i & 1 ? FEd : FE), B.extra); if (i > 1 && i < 6) V.set(x + 1, y, z, FEd, B.extra); }
  // twin daggers, built pointing down in the bind pose
  for (const [X, part] of [[-6, B.prop], [5, B.prop2]]) {
    V.box(X, X, 1, 6, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : y === 6 ? GOLD : HILT, part);
    V.box(X, X, 1, 1, -1, 1, GOLD, part, GL);
    V.box(X, X, -5, 0, 0, 1, (x, y, z) => z === 1 ? BLl : BL, part, GL); V.set(X, -6, 0, BLl, part, GL); V.set(X, -3, 1, 0xc8a8ff, part, E2);
  }
  // the lucky coin (d1), far away; the idle hook tosses it from the left hand
  V.box(39, 41, -1, 1, 0, 0, (x, y) => (x === 40 && y === 0) ? GOLDd : 0xffe27a, B.d1, GL | E1);
  V.box(39, 41, 2, 2, 0, 0, GOLD, B.d1, GL); V.box(39, 41, -2, -2, 0, 0, GOLDd, B.d1, GL); V.box(38, 38, -1, 1, 0, 0, GOLD, B.d1, GL); V.box(42, 42, -1, 1, 0, 0, GOLDd, B.d1, GL);
  return { pal: [VEST, BD, CAP, T, GOLD, SK] };
}

// ================================================================ TILDA the Tinker (support, storm, hero)
function buildTilda(V, T) {
  const SK = 0xf7d0b0, CH = 0xf2a08a, FRK = 0xd9956a, K = 0x1e1a2a, W = 0xffffff, M = 0x9a3e3a,
    HAIR = 0xd8642a, HAIRd = 0xb04a1c, HAIRl = 0xf08440, SHIRT = 0xf0e6d0, OVR = 0x4a5a6e, OVRd = 0x3a485a, OVRl = 0x5c6e84, BOOT = 0x5a3a24, LEA = 0x7a5232, LEAd = 0x5a3a20,
    BRS = 0xdaa646, BRSd = 0xb17f2d, BRSl = 0xf2c86a, LENS = 0xbfeaff, LENSl = 0xffffff, STEEL = 0x9aa4b4, STEELd = 0x6e7888, STEELl = 0xc8d0dc,
    BOLT = 0xffe14a, VIO = 0xb9a4ff;
  // boots, legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? LEA : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? LEA : BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, OVR, B.legA); V.box(1, 2, 2, 3, -1, 0, OVR, B.legB);
  // overalls with bib pocket and brass buttons, shirt, tool belt
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y >= 8 && (x < -2 || x > 1) ? SHIRT : (hash3(x, y, z) < .07 ? OVRl : OVR), B.body);
  V.box(-2, 1, 7, 8, 3, 3, (x, y) => y === 8 ? OVRd : OVRl, B.body); V.set(-1, 8, 4, BOLT, B.body, E1);
  V.set(-3, 9, 3, BRS, B.body, GL); V.set(2, 9, 3, BRS, B.body, GL);
  V.box(-4, 3, 5, 5, -3, 2, LEA, B.body); V.box(-4, -3, 4, 6, 3, 3, (x, y) => y === 6 ? STEEL : T, B.body); V.box(2, 3, 4, 5, 3, 3, LEAd, B.body); V.set(3, 6, 3, STEELl, B.body, GL);
  // arms: rolled sleeves, big gloves
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 6, 9, -1, 0, (x, y) => y === 7 ? 0xdcd0b6 : y === 6 ? SK : SHIRT, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 5, -1, 1, (x, y) => y === 5 ? LEA : LEAd, arm);
  });
  // head: freckles, huge brass goggles worn over the eyes (eyes magnified behind the lenses)
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (z <= -3 || ((x === -6 || x === 5) && z <= 1)) && y >= 13 ? (hash3(x, y, z) < .2 ? HAIRl : HAIR) : SK, B.head);
  V.paint('z', 5, -6, 19, [
    'HHHHHHHHHHHH',
    'HHsHHHsHHHHH',
    'Hssssssssss H'.replace(' ', ''),
    'Hssssssssss H'.replace(' ', ''),
    'Hssssssssss H'.replace(' ', ''),
    'Hssssssssss H'.replace(' ', ''),
    'Hfsfssssfsfs',
    'sfrssssssrfs',
    'sssssMMsssss',
    'ssssssssssss',
  ], { H: HAIR, s: SK, f: FRK, r: CH, M: M }, B.head);
  for (const x0 of [-6, 1]) {
    for (let x = x0; x <= x0 + 4; x++) for (let y = 13; y <= 17; y++) {
      const ex = x === x0 || x === x0 + 4, ey = y === 13 || y === 17;
      if (ex && ey) continue;
      if (ex || ey) V.set(x, y, 6, (y === 17) ? BRSl : BRS, B.head, GL);
      else V.set(x, y, 6, (x === x0 + 1 && y === 16) ? LENSl : (x === x0 + 2 && y === 15) || (x === x0 + 2 && y === 14) ? K : LENS, B.head, GL);
    }
    V.box(x0, x0 + 4, 13, 17, 5, 5, BRSd, B.head);
  }
  V.box(-1, 0, 15, 15, 6, 6, BRSd, B.head, GL);
  V.box(-7, -7, 14, 16, -6, 5, LEAd, B.head); V.box(6, 6, 14, 16, -6, 5, LEAd, B.head); V.box(-7, 6, 14, 16, -7, -7, LEAd, B.head);
  V.box(-1, 0, 12, 12, 6, 6, shade(SK, .93), B.head);
  // hair: fringe, two puffy buns, a pencil
  V.box(-6, 5, 20, 20, -6, 5, (x, y, z) => hash3(x, y, z) < .2 ? HAIRl : HAIR, B.head);
  V.box(-6, 5, 19, 19, 6, 6, (x) => (x === -3 || x === 2) ? undefined : HAIRd, B.head);
  sym(V, (s, f) => { const [b0, b1] = RX(f, -7, -4); V.box(b0, b1, 20, 23, -3, 0, (x, y, z) => (y === 20 || y === 23) && (x === b0 || x === b1) ? undefined : (hash3(x, y, z) < .25 ? HAIRl : HAIR), B.head); V.box(Math.min(f(-6), f(-5)), Math.max(f(-6), f(-5)), 21, 21, 1, 1, T, B.head); });
  V.box(-3, 3, 21, 21, -2, -2, 0xf6d04a, B.head); V.set(4, 21, -2, 0xf2b8a0, B.head); V.set(-4, 21, -2, 0x3a2a2a, B.head);
  // big wrench (prop): upright through the right fist, open jaw on top
  V.box(-9, -8, 0, 15, 0, 1, (x, y, z) => (y === 6 || y === 7) ? T : (y < 3 ? STEELd : STEEL), B.prop, GL);
  V.box(-10, -7, 15, 18, -1, 2, (x, y, z) => (x === -7 && y < 17) ? undefined : (y >= 17 && z >= 0 && z <= 1) ? undefined : (y === 15 ? STEELd : STEELl), B.prop, GL);
  V.box(-10, -7, 19, 20, -1, -1, STEELl, B.prop, GL); V.box(-10, -7, 19, 19, 2, 2, STEEL, B.prop, GL);
  V.box(-10, -10, 9, 11, 0, 1, BRS, B.prop, GL);
  // tiny clockwork turret tucked under the left arm: base d1, dome + barrel d3 (pans), wind-up key d2 (turns)
  V.box(7, 10, 3, 3, -2, 1, STEELd, B.d1); V.box(7, 7, 1, 2, -2, -2, STEELd, B.d1); V.box(10, 10, 1, 2, -2, -2, STEELd, B.d1); V.box(8, 9, 1, 2, 1, 1, STEELd, B.d1);
  V.box(7, 10, 4, 7, -2, 1, (x, y, z) => y === 4 ? BRSd : ((x === 7 || x === 10) && (z === -2 || z === 1) ? BRSl : BRS), B.d1, GL);
  V.box(8, 9, 5, 6, 2, 2, T, B.d1);
  V.box(7, 10, 8, 9, -2, 1, (x, y, z) => y === 9 && (x === 7 || x === 10) && (z === -2 || z === 1) ? undefined : (y === 9 ? STEELl : STEEL), B.d3, GL);
  V.box(8, 9, 8, 8, 2, 5, STEELd, B.d3, GL); V.box(8, 9, 8, 8, 6, 6, BOLT, B.d3, E2);
  V.set(9, 9, 2, 0x9fe2ff, B.d3, E3);
  V.box(8, 9, 10, 11, -1, 0, BRSd, B.d3); V.box(8, 9, 12, 12, -1, 0, BOLT, B.d3, E3); V.set(8, 13, -1, BOLT, B.d3, E3);
  V.box(8, 9, 5, 6, -3, -3, BRSd, B.d2, GL); V.box(7, 10, 6, 6, -4, -4, BRSl, B.d2, GL); V.box(7, 10, 5, 5, -4, -4, BRS, B.d2, GL); V.box(8, 9, 4, 4, -4, -4, BRS, B.d2, GL);
  return { pal: [OVR, HAIR, BRS, T, BOLT, SK] };
}

// ================================================================ BRAMBLE the Forest Knight (fighter, nature, hero)
function buildBramble(V, T) {
  const BK = 0x7a5233, BKd = 0x5a3a22, BKl = 0x9a6a42, BKk = 0x3e2716, MOSS = 0x7db347, MOSSd = 0x5f9636, LEAF = 0x8fd055, LEAFd = 0x5aa83a, LEAFk = 0x3f8a32,
    GLW = 0x9fff7a, GLWc = 0xeaffd8, FLW = 0xfff1f6, FLWc = 0xffd84a, PNK = 0xff8fb8, VINE = 0x3f8a32, VINEl = 0x8fd055, THORN = 0xf0e2b8, WOOD = 0x6b4426;
  const bark = (x, y, z) => { const g = hash3(x * 3, 1, z * 5) + hash3(x, y >> 1, z) * .3; return g < .25 ? BKd : g > 1.05 ? BKl : BK; };
  const mossy = (x, y, z, c) => hash3(x, y, z) < .45 ? (hash3(x, y + 9, z) < .5 ? MOSS : MOSSd) : c;
  // root-like boots, legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 0 && z === 2 ? BKk : bark(x, y, z), B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 0 && z === 2 ? BKk : bark(x, y, z), B.legB);
  V.box(-3, -2, 2, 3, -1, 0, BKd, B.legA); V.box(1, 2, 2, 3, -1, 0, BKd, B.legB);
  // bark cuirass: grain, moss collar, leaf emblem, team belt
  V.box(-5, 4, 4, 9, -3, 2, (x, y, z) => y === 4 ? BKk : y === 5 ? T : y === 9 ? mossy(x, y, z, BK) : bark(x, y, z), B.body);
  V.paint('z', 3, -2, 8, ['.LL.', 'LLLL', '.Ld.', '..d.'], { L: LEAF, d: LEAFk }, B.body);
  V.box(-1, 0, 5, 5, 3, 3, FLWc, B.body, GL);
  // arms: mossy pauldrons with a sprout, bark vambraces
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -8, -6); V.box(a0, a1, 8, 10, -2, 2, (x, y, z) => y === 10 ? mossy(x, y, z, BKl) : y === 8 ? BKk : bark(x, y, z), arm);
    V.set(f(-7), 11, 0, LEAF, arm); V.set(f(-7), 12, 0, LEAFd, arm); V.set(f(-8), 12, 0, LEAF, arm);
    [a0, a1] = RX(f, -7, -6); V.box(a0, a1, 5, 7, -1, 0, BKd, arm);
    [a0, a1] = RX(f, -8, -6); V.box(a0, a1, 2, 4, -1, 1, (x, y) => y === 4 ? BKl : BK, arm);
  });
  V.set(-8, 10, 2, FLW, B.armA); V.set(7, 10, -1, PNK, B.armB);
  // bark great helm: visor slit with glowing green eyes, mossy crown
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => y >= 20 ? mossy(x, y, z, BKl) : bark(x, y, z), B.head);
  V.paint('z', 5, -6, 17, [
    'dddddddddddd',
    'd____dd____d',
    'd____dd____d',
    'dBBBBddBBBBd',
  ], { d: BKd, B: BK, _: null }, B.head);
  V.box(-5, -2, 15, 16, 4, 4, (x, y) => (x === -2 && y === 16) ? GLWc : GLW, B.head, E3); V.box(1, 4, 15, 16, 4, 4, (x, y) => (x === 1 && y === 16) ? GLWc : GLW, B.head, E3);
  V.box(-1, 0, 11, 18, 6, 6, (x, y) => y === 18 ? BKk : BKl, B.head);
  for (const [x, y] of [[-4, 12], [3, 12], [-4, 13], [3, 13]]) V.set(x, y, 6, BKk, B.head);
  V.set(-5, 19, 6, MOSS, B.head); V.set(4, 18, 6, MOSSd, B.head); V.set(5, 13, 6, FLW, B.head); V.set(5, 14, 6, FLWc, B.head);
  // leafy plume (extra): a crest of overlapping leaves sweeping back, with a pink bud
  const leaves = [[-1, 21, 4, 3], [-1, 22, 2, 4], [-1, 23, 0, 4], [-1, 23, -2, 4], [-1, 22, -4, 4], [-1, 21, -6, 3], [-1, 20, -8, 2]];
  leaves.forEach(([x, y, z, h], i) => {
    for (let k = 0; k < h; k++) { const c = k === h - 1 ? LEAF : (i & 1 ? LEAFd : LEAFk); V.set(x, y + k, z, c, B.extra); V.set(x + 1, y + k, z, c, B.extra); V.set(x, y + k, z - 1, k === h - 1 ? LEAFd : c, B.extra); V.set(x + 1, y + k, z - 1, c, B.extra); }
  });
  V.box(-2, -2, 23, 24, -1, 0, LEAFd, B.extra); V.box(1, 1, 23, 24, -3, -2, LEAFd, B.extra);
  V.set(-1, 27, -1, PNK, B.extra); V.set(0, 27, -2, 0xffc8dc, B.extra);
  // living-vine sword (prop): bud pommel, curled leaf guard, twisted glowing vine blade with thorns
  V.box(-10, -9, 0, 7, 0, 1, (x, y, z) => y === 0 ? PNK : WOOD, B.prop);
  V.box(-10, -9, -1, -1, 0, 1, PNK, B.prop); V.box(-9, -8, 3, 4, 0, 1, BKd, B.prop);
  V.box(-12, -7, 7, 7, 0, 1, (x) => (x === -12 || x === -7) ? LEAF : LEAFk, B.prop); V.set(-12, 8, 0, LEAF, B.prop); V.set(-7, 8, 1, LEAF, B.prop);
  for (let y = 8; y <= 21; y++) for (const x of [-10, -9]) for (const z of [0, 1]) {
    const tw = ((x + z * 2 + y) & 3) < 2; V.set(x, y, z, tw ? VINEl : VINE, B.prop, tw ? E2 : 0);
  }
  for (const [x, y, z] of [[-11, 10, 0], [-8, 12, 1], [-11, 14, 1], [-8, 16, 0], [-11, 18, 0], [-8, 19, 1], [-9, 13, 2], [-10, 17, -1]]) V.set(x, y, z, THORN, B.prop, GL);
  V.box(-10, -9, 22, 23, 0, 0, VINEl, B.prop, E2); V.set(-9, 24, 0, VINE, B.prop); V.set(-8, 24, 0, VINEl, B.prop, E1); V.set(-8, 23, 0, VINE, B.prop);
  // sprouting leaves on the blade (d1) that flutter
  V.box(-13, -11, 15, 15, 0, 1, LEAF, B.d1); V.set(-14, 16, 0, LEAFd, B.d1); V.set(-12, 16, 1, LEAF, B.d1);
  V.box(-8, -6, 11, 11, 0, 1, LEAF, B.d1); V.set(-5, 12, 0, LEAFd, B.d1); V.set(-7, 12, 1, LEAF, B.d1);
  return { pal: [BK, MOSS, LEAF, T, GLW, BKd] };
}

// ================================================================ STONE MASON (support, stone)
function buildMason(V, T) {
  const SK = 0xf0c09a, CH = 0xe89a80, K = 0x24160f, W = 0xffffff, MU = 0x7a4a2a, MUl = 0x9a6238, M = 0x7a2e22,
    CAP = 0x8a8478, CAPd = 0x6e685e, CAPl = 0xa49e92, OV = 0xc8a878, OVd = 0xa88a5c, OVl = 0xdcc094, APR = 0x7a5232, APRd = 0x5a3a20, BOOT = 0x5d5a58,
    BRK = 0xc8583a, BRKd = 0xa8442c, BRKl = 0xe07a52, MOR = 0xe6ddcc, WOOD = 0xa8743e, WOODd = 0x845626, STL = 0xb8c0cc, STLd = 0x8a929e, AMB = 0xffb54a, AMBl = 0xffe0a0;
  // boots, legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? shade(BOOT, 1.2) : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 1 && z === 2 ? shade(BOOT, 1.2) : BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, OVd, B.legA); V.box(1, 2, 2, 3, -1, 0, OVd, B.legB);
  // dusty overalls, leather tool apron with a chisel, team rag in the pocket
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => hash3(x, y, z) < .12 ? OVl : OV, B.body);
  V.box(-3, 2, 4, 7, 3, 3, (x, y) => y === 7 ? APRd : (y === 5 && x !== -3 && x !== 2 ? APRd : APR), B.body);
  V.box(1, 1, 6, 8, 4, 4, STLd, B.body, GL); V.box(-3, -2, 6, 7, 4, 4, T, B.body);
  V.box(-4, 3, 9, 9, -3, 2, OVd, B.body);
  // arms: rolled sleeves, thick forearms, gloves
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 7, 9, -1, 0, (x, y) => y === 7 ? OVd : OV, arm);
    [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 5, 6, -1, 0, SK, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 3, 4, -1, 1, APRd, arm);
  });
  // head: bushy moustache, stubble, dusty cap with a pencil
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (z <= -3 && y >= 12) ? (hash3(x, y, z) < .3 ? MUl : MU) : (y <= 12 && hash3(x, y, z) < .25 ? shade(SK, .9) : SK), B.head);
  V.paint('z', 5, -6, 18, [
    'ssssssssssss',
    'sbbbssssbbbs',
    'ssssssssssss',
    'sskwssssskws',
    'sskksssskkss',
    'srssssssssrs',
  ], { s: SK, b: MU, k: K, w: W, r: CH }, B.head);
  V.box(-1, 0, 12, 14, 6, 6, (x, y) => y === 12 ? shade(SK, .9) : SK, B.head);
  V.paint('z', 6, -5, 12, ['mmmm..mmmm', 'mMMm..mMMm'.replace(/M/g, 'm'), '.m......m.'], { m: MU }, B.head);
  V.box(-1, 0, 11, 11, 6, 6, M, B.head);
  V.box(-7, 6, 19, 20, -7, 6, (x, y, z) => y === 19 ? CAPd : (hash3(x, y, z) < .15 ? CAPl : CAP), B.head);
  V.box(-6, 5, 21, 21, -6, 5, (x, y, z) => hash3(x, y, z) < .15 ? CAPl : CAP, B.head);
  V.box(-6, 5, 19, 19, 7, 8, (x, y, z) => z === 8 ? CAPd : CAP, B.head);
  V.box(-1, 0, 22, 22, -1, 0, CAPd, B.head);
  V.box(-7, -7, 16, 16, -3, 2, 0xf6d04a, B.head); V.set(-7, 16, 3, 0xf2b8a0, B.head);
  // brick hod over the left shoulder (prop2): pole from the fist, trough riding above the shoulder, bricks stacked over the cap, amber keystone
  V.box(7, 7, 2, 19, -1, -1, (x, y) => (y & 3) ? WOOD : WOODd, B.prop2);
  V.box(6, 7, 3, 4, -1, 0, APRd, B.prop2);
  V.box(7, 11, 19, 19, -4, 1, WOODd, B.prop2); V.box(7, 7, 20, 21, -4, 1, WOOD, B.prop2); V.box(11, 11, 20, 21, -4, 1, WOOD, B.prop2);
  V.box(7, 11, 20, 21, -5, -5, WOODd, B.prop2); V.box(7, 11, 20, 21, 2, 2, WOODd, B.prop2);
  const brick = (x, y, z) => { const off = (y & 1) ? 0 : 1; return ((z + off) % 3 === 0) ? MOR : (hash3(x, y, z) < .2 ? BRKl : hash3(x, y, z) > .85 ? BRKd : BRK); };
  V.box(8, 10, 20, 23, -4, 1, brick, B.prop2);
  V.box(8, 10, 24, 24, -3, 0, brick, B.prop2);
  V.box(8, 10, 25, 25, -2, -1, (x, y, z) => (x === 9) ? AMBl : AMB, B.prop2, E2);
  // trowel (prop): built pointing down from the right fist, a diamond blade
  V.box(-6, -6, 1, 5, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : WOOD, B.prop);
  V.box(-6, -6, 0, 0, 0, 0, STLd, B.prop, GL);
  V.paint('z', 0, -8, -1, ['..S..', '.SSS.', 'SSlSS', 'SSSSS', '.SSm.', '..m..'], { S: [STL, GL], l: [0xe6ecf4, GL], m: MOR }, B.prop);
  return { pal: [OV, BRK, CAP, T, AMB, SK] };
}

// ================================================================ GARGOYLE (fighter, stone)
function buildGargoyle(V, T, stone) {
  const GS = 0x6f9a8c, GSd = 0x557a6e, GSl = 0x8ab4a4, BEL = 0xb4d0bc, HRN = 0xeadfc4, HRNd = 0xc8b890, MEM = 0x8a7aa0, MEMd = 0x6e5e86,
    EY = 0xffb54a, EYc = 0xfff0c0, K = 0x1e1a22, M = 0x3a2028, TEE = 0xffffff, TNG = 0xd86a7a;
  const skin = (x, y, z) => { const h = hash3(x, y, z); return h < .18 ? GSd : h > .88 ? GSl : GS; };
  // squat legs with clawed feet
  V.box(-4, -2, 0, 1, -2, 2, skin, B.legA); V.box(1, 3, 0, 1, -2, 2, skin, B.legB);
  for (const x of [-4, -2, 1, 3]) V.set(x, 0, 3, HRN, x < 0 ? B.legA : B.legB, GL);
  V.box(-3, -2, 2, 2, -1, 1, GSd, B.legA); V.box(1, 2, 2, 2, -1, 1, GSd, B.legB);
  // hunched torso with a pale belly, team-colour collar, tail with a spade tip
  V.box(-4, 3, 3, 8, -3, 2, (x, y, z) => (z === 2 && x > -3 && x < 2 && y < 8) ? (((y & 1) && hash3(x, y, 1) < .5) ? shade(BEL, .92) : BEL) : skin(x, y, z), B.body);
  V.box(-4, 3, 8, 8, -3, 2, (x, y, z) => (z === 2 || x === -4 || x === 3 || z === -3) && ((x + z) & 1) ? T : undefined, B.body);
  V.box(-1, 0, 3, 4, -4, -4, GSd, B.body); V.box(-1, 0, 2, 3, -5, -5, GSd, B.body); V.box(-1, 0, 2, 2, -6, -6, GSd, B.body); V.box(-1, 0, 3, 4, -7, -7, GSd, B.body);
  V.box(-2, 1, 5, 5, -8, -8, GSd, B.body); V.box(-1, 0, 6, 6, -8, -8, GSd, B.body); V.box(-1, 0, 4, 4, -8, -8, GSd, B.body);
  // long arms with claws
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -6, -5); V.box(a0, a1, 4, 8, -1, 0, skin, arm);
    [a0, a1] = RX(f, -7, -5); V.box(a0, a1, 2, 3, -1, 1, GSd, arm);
    for (const x of [-7, -5]) V.set(f(x), 1, 1, HRN, arm, GL);
    V.set(f(-6), 1, 2, HRN, arm, GL);
  });
  // big head: heavy brow, amber eyes, toothy grin, pointed ears, curled horns
  V.box(-6, 5, 9, 18, -5, 5, skin, B.head);
  V.paint('z', 5, -6, 17, [
    'dddddddddddd',
    'ddddsssdddds'.replace(/d/g, 'd'),
    'sseEssssEess',
    'sseesssseess',
    'ssssssssssss',
    'sMTMTMTMTMss',
    'ssMMMMMMMsss',
    'ssssssssssss',
  ], { d: GSd, s: GS, e: [EY, E3], E: [EYc, E3], M: M, T: TEE }, B.head);
  V.box(-6, 5, 17, 17, 6, 6, (x) => (x === -1 || x === 0) ? undefined : GSd, B.head);
  V.box(-1, 0, 13, 14, 6, 7, GSl, B.head); V.set(-1, 13, 8, GSd, B.head); V.set(0, 13, 8, GSd, B.head);
  V.set(-4, 12, 6, TEE, B.head); V.set(3, 12, 6, TEE, B.head); V.set(1, 11, 6, TNG, B.head);
  sym(V, (s, f) => {
    const c = (x, y, z, col, fl) => V.set(f(x), y, z, col, B.head, fl);
    for (let y = 13; y <= 16; y++) for (let z = -1; z <= 1; z++) c(-7, y, z, y === 13 ? GSd : GS);
    for (let y = 15; y <= 18; y++) for (let z = -1; z <= 0; z++) c(-8, y, z, y === 18 ? GSl : GSd);
    c(-9, 18, 0, GSd); c(-9, 19, -1, GSl); c(-7, 15, 1, MEM); c(-7, 14, 1, MEM);
    for (const [x, y, z] of [[-4, 19, 0], [-4, 20, 0], [-5, 21, -1], [-5, 22, -2], [-4, 23, -3], [-4, 19, 1], [-5, 20, -1]]) c(x, y, z, y >= 22 ? HRNd : HRN, GL);
  });
  V.box(-3, 2, 19, 19, -3, 2, (x, y, z) => hash3(x, y, z) < .5 ? GSd : undefined, B.head);
  // bat wings: A on extra, B on d3 (both parented to the body)
  sym(V, (s, f) => {
    const part = s < 0 ? B.extra : B.d3;
    for (let i = 0; i <= 7; i++) {
      const x = -3 - i, top = 9 + Math.round(i * .9);
      V.set(f(x), top, -4, i === 7 ? HRN : GSd, part, i === 7 ? GL : 0);
      const bot = 7 + (i > 1 ? (i & 1 ? 0 : -1) : 1) - (i > 4 ? 0 : 0);
      for (let y = bot; y < top; y++) V.set(f(x), y, -4, (y === bot) ? MEMd : MEM, part);
    }
    V.set(f(-10), 16, -4, HRN, part, GL);
  });
  return { pal: [GS, MEM, HRN, T, EY, BEL] };
}
// voxel recorder: build a model into a map, so it can be re-emitted (the gargoyle's stone double)
function recorder() {
  const m = new Map(), k = (x, y, z) => x + ',' + y + ',' + z;
  const R = {
    m, set(x, y, z, c, p, f) { if (c === undefined) return; if (c === null) { m.delete(k(x, y, z)); return; } m.set(k(x, y, z), [x, y, z, c, p | 0, f | 0]); },
    get: (x, y, z) => m.get(k(x, y, z)), has: (x, y, z) => m.has(k(x, y, z)),
    box(x0, x1, y0, y1, z0, z1, c, p, f) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) R.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c, p, f); },
    tint(x0, x1, y0, y1, z0, z1, fn) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const e = R.get(x, y, z); if (!e) continue; const r = fn(x, y, z, e[3]); if (r === undefined) continue; if (Array.isArray(r)) { e[3] = r[0]; e[5] = r[1]; } else e[3] = r; } },
    paint(axis, plane, c0, r0, rows, pal, part) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.' || ch === ' ') continue; let x, y, z; if (axis === 'z') { x = c0 + i; y = r0 - j; z = plane; } else if (axis === 'x') { z = c0 + i; y = r0 - j; x = plane; } else { x = c0 + i; z = r0 + j; y = plane; } if (ch === '_') { R.set(x, y, z, null); continue; } const e = pal[ch]; R.set(x, y, z, Array.isArray(e) ? e[0] : e, part, Array.isArray(e) ? e[1] : 0); } }); },
  };
  return R;
}
const STONE_X = 60;
function buildGargoyleWithStatue(V, T) {
  const info = buildGargoyle(V, T);
  const R = recorder(); buildGargoyle(R, T);
  const ST = 0xaaa69d, STd = 0x8c887f, STl = 0xc8c4ba, CR = 0x6e6a62;
  for (const [x, y, z, c, p] of R.m.values()) {
    const lum = ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .55 + (c & 255) * .15) / 255;
    const h = hash3(x, y, z), crack = hash3(x >> 1, y, z >> 1) < .07;
    const col = crack ? CR : lum > .72 ? STl : lum < .4 ? STd : (h < .15 ? STl : h > .9 ? STd : ST);
    const lower = p === B.legA || p === B.legB || p === B.body;
    V.set(x + STONE_X, y, z, col, lower ? B.d1 : B.d2, 0);
  }
  return info;
}

// ================================================================ LANTERN GHOST (support, shadow)
function buildGhost(V, T) {
  const SH = 0xf2eefa, SHd = 0xd8d0ec, SHl = 0xffffff, SHs = 0xc4bade, K = 0x1e1a2e, GR = 0x7dffb0, GRc = 0xe0fff0, BL = 0xf3b8d8, VIO = 0x9a6ae0,
    IRON = 0x3a3a4a, IRONl = 0x5a5a70, FL1 = 0xeafff2, FL2 = 0x9affc8, FL3 = 0x4ae08a;
  const sheet = (x, y, z) => { const h = hash3(x, y, z); return h < .08 ? SHd : SHl === 0 ? SH : SH; };
  // body: rounded dome on top of a flared sheet
  V.box(-6, 5, 6, 18, -5, 5, (x, y, z) => {
    const ex = x === -6 || x === 5, ez = z === -5 || z === 5;
    if (y >= 17 && (ex || ez)) return undefined;
    if (y === 18 && (x <= -5 || x >= 4 || z <= -4 || z >= 4)) return undefined;
    return sheet(x, y, z);
  }, B.body);
  V.box(-4, 3, 19, 19, -3, 3, SH, B.body);
  V.box(-7, 6, 3, 6, -6, 6, (x, y, z) => { const e = x === -7 || x === 6 || z === -6 || z === 6; if (!e) return y === 6 ? undefined : SH; return y >= 5 && (x + z) & 1 ? undefined : (y === 3 ? SHd : SH); }, B.body);
  // wavy hem tatters (legA = left half, legB = right half) that flutter
  for (let x = -7; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    const e = x === -7 || x === 6 || z === -6 || z === 6; if (!e) continue;
    const tall = ((x + z) & 3) < 2; const part = x < 0 ? B.legA : B.legB;
    V.set(x, 2, z, SHd, part); if (tall) V.set(x, 1, z, SHs, part);
  }
  // face: hollow eyes with green glints, blush, a tiny 'o' mouth
  V.paint('z', 6, -5, 15, [
    '.KK....KK.',
    'KKgK..KgKK'.replace(/g/g, 'g'),
    'KKKK..KKKK',
    '.KK....KK.',
    'b........b',
    '....oo....',
    '....oo....',
  ], { K: K, g: [GR, E3], b: BL, o: K }, B.body);
  V.box(-6, 5, 9, 16, 6, 6, (x, y, z) => V.has(x, y, z) ? undefined : (y === 16 && (x === -6 || x === 5) ? undefined : SH), B.body);
  // team bow tie and a violet ribbon tuft on top (extra)
  V.box(-2, 1, 7, 8, 7, 7, (x) => (x === -1 || x === 0) ? shade(T, .8) : T, B.body);
  V.box(-1, 0, 20, 21, -1, 0, SH, B.extra); V.box(0, 1, 22, 22, -1, 0, SH, B.extra); V.set(2, 22, -1, SHd, B.extra); V.set(2, 23, -1, SH, B.extra);
  V.box(-2, 1, 20, 20, -1, 0, VIO, B.extra);
  // stubby sheet arms
  V.box(-8, -7, 9, 11, -1, 1, (x, y) => y === 9 ? SHd : SH, B.armA); V.box(-9, -9, 9, 10, -1, 1, SH, B.armA);
  V.box(6, 7, 9, 11, -1, 1, (x, y) => y === 9 ? SHd : SH, B.armB); V.box(8, 8, 9, 10, -1, 1, SH, B.armB);
  // green lantern (prop) hanging from the right flap
  V.box(-10, -9, 8, 8, 0, 0, IRON, B.prop); V.box(-10, -9, 7, 7, 0, 0, IRONl, B.prop);
  V.box(-11, -8, 6, 6, -1, 1, IRON, B.prop, GL);
  for (let x = -11; x <= -8; x++) for (let y = 1; y <= 5; y++) for (let z = -1; z <= 1; z++) {
    const cx = x === -11 || x === -8, cz = z === -1 || z === 1;
    if (cx && cz) V.set(x, y, z, IRONl, B.prop, GL);
    else if (cx || cz) V.set(x, y, z, (y === 3 && !cx) || (y === 3 && !cz) ? GRc : GR, B.prop, E3);
    else V.set(x, y, z, FL1, B.prop, E3);
  }
  V.box(-11, -8, 0, 0, -1, 1, IRON, B.prop, GL); V.box(-10, -9, -1, -1, 0, 0, IRONl, B.prop);
  return { pal: [SH, GR, VIO, T, IRON, K] };
}

// ================================================================ GRAVE DIGGER (tank, shadow)
function buildDigger(V, T) {
  const SK = 0xd8cbb4, SKd = 0xbfae94, NOSE = 0xc89a84, K = 0x1e1a24, W = 0xffffff, EYV = 0xd8b8ff, STB = 0x9a948a, M = 0x4a2a2a,
    COAT = 0x4a4458, COATd = 0x38344a, COATl = 0x5c566c, P1 = 0x7a5a3a, P2 = 0x4e6a4a, ROPE = 0xb09060, BOOT = 0x3a2c26, MUD = 0x6a5240,
    HAT = 0x4a4038, HATd = 0x362e28, HATl = 0x5e544a, WAX = 0xf2ead2, WAXd = 0xd8ccb0, WICK = 0x2a2020,
    FLc = 0xfff4ff, FLm = 0xe0c8ff, FLo = 0xa880ff, WOOD = 0x8a6a48, WOODd = 0x6a4e32, IRON = 0x7a7f8c, IRONd = 0x5a5f6c, DIRT = 0x6a4a30;
  // muddy boots, legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => y === 0 && hash3(x, y, z) < .5 ? MUD : BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => y === 0 && hash3(x, y, z) < .5 ? MUD : BOOT, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, COATd, B.legA); V.box(1, 2, 2, 3, -1, 0, COATd, B.legB);
  // long patched coat, rope belt, team scarf
  V.box(-5, 4, 3, 9, -4, 3, (x, y, z) => hash3(x, y, z) < .08 ? COATl : COAT, B.body);
  V.box(-5, 4, 2, 2, -4, 3, (x, y, z) => (x + z) & 1 ? COATd : undefined, B.body);
  V.box(-4, -2, 6, 7, 4, 4, P1, B.body); V.box(2, 3, 3, 4, 4, 4, P2, B.body); V.set(-3, 7, 5, ROPE, B.body);
  V.box(-5, 4, 5, 5, -4, 3, ROPE, B.body); V.set(0, 5, 4, ROPE, B.body); V.set(0, 4, 4, ROPE, B.body);
  V.box(-5, 4, 9, 9, -5, 4, T, B.body); V.box(-4, -3, 7, 8, 4, 4, shade(T, .8), B.body);
  // hump on the back
  V.box(-3, 2, 7, 9, -5, -5, COAT, B.body);
  // arms: long sleeves, knobbly hands
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    let [a0, a1] = RX(f, -7, -6); V.box(a0, a1, 5, 9, -1, 0, (x, y) => y === 5 ? COATl : COAT, arm);
    [a0, a1] = RX(f, -8, -6); V.box(a0, a1, 2, 4, -1, 1, SKd, arm);
  });
  // head: droopy eyes with a pale violet glint, big nose, grey stubble, snaggle tooth
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (y <= 12 && hash3(x, y, z) < .35) ? STB : SK, B.head);
  V.paint('z', 5, -6, 18, [
    'ssssssssssss',
    'sbbbsssbbbss',
    'sssbsssbssss',
    'ssKessssKess',
    'ssKKssssKKss',
    'ssssssssssss',
    'ssssssssssss',
    'sssMMMMMssss',
    'sssMWMMMssss',
  ], { s: SK, b: STB, K: K, e: [EYV, E3], M: M, W: W }, B.head);
  V.box(-1, 0, 13, 15, 6, 6, NOSE, B.head); V.box(-1, 0, 13, 13, 7, 7, NOSE, B.head); V.set(-2, 13, 6, NOSE, B.head);
  V.box(-6, 5, 16, 16, 6, 6, (x) => (x === -5 || x === 2) ? SKd : undefined, B.head);
  V.box(-6, -6, 12, 17, -5, 0, STB, B.head); V.box(5, 5, 12, 17, -5, 0, STB, B.head);
  // battered wide-brim hat
  V.box(-8, 7, 19, 19, -8, 7, (x, y, z) => { const d = Math.max(Math.abs(x + .5), Math.abs(z + .5)); if (d > 7.5) return undefined; if ((x === -8 || x === 7) && (z === -8 || z === 7)) return undefined; return d > 6.5 ? HATd : (hash3(x, y, z) < .15 ? HATl : HAT); }, B.head);
  V.box(-5, 4, 20, 21, -5, 4, (x, y, z) => y === 20 ? HATd : (hash3(x, y, z) < .15 ? HATl : HAT), B.head);
  V.box(-5, 4, 20, 20, 5, 5, T, B.head);
  V.set(-8, 18, 2, HATd, B.head); V.set(7, 18, -3, HATd, B.head);
  // candle on the hat: wax, drips over the crown, wick; the flame is extra (flickers)
  V.box(-1, 0, 22, 23, -1, 0, (x, y, z) => hash3(x, y, z) < .25 ? WAXd : WAX, B.head);
  V.set(-2, 22, -1, WAX, B.head); V.set(1, 22, 0, WAX, B.head); V.set(1, 21, 0, WAX, B.head); V.set(-2, 21, -1, WAXd, B.head); V.set(-1, 21, 1, WAX, B.head); V.set(-1, 20, 1, WAXd, B.head); V.set(1, 20, 1, WAXd, B.head);
  V.set(-1, 24, -1, WICK, B.head);
  V.box(-1, 0, 25, 25, -1, 0, (x, y, z) => (x === -1 && z === -1) ? FLc : FLm, B.extra, E3); V.set(-1, 26, -1, FLc, B.extra, E3); V.set(0, 26, -1, FLo, B.extra, E3); V.set(-1, 27, -1, FLo, B.extra, E3);
  // shovel (prop): handle from the right fist, the spade up top (beside the hat)
  V.box(-10, -9, 0, 12, 0, 0, (x, y) => (y & 3) ? WOOD : WOODd, B.prop);
  V.box(-11, -8, -1, -1, 0, 0, WOODd, B.prop);
  V.box(-9, -8, 3, 4, 0, 1, SKd, B.prop);
  V.box(-11, -8, 13, 18, 0, 0, (x, y) => (y === 18 && (x === -11 || x === -8)) ? undefined : (y === 13 ? IRONd : (hash3(x, y, 0) < .2 ? DIRT : IRON)), B.prop, GL);
  V.box(-10, -9, 13, 14, 1, 1, IRONd, B.prop, GL); V.set(-11, 15, 1, DIRT, B.prop); V.set(-9, 17, 1, DIRT, B.prop);
  return { pal: [COAT, SK, HAT, T, FLm, WAX] };
}

// ================================================================ definitions
const URSA_PIV = Object.assign({}, P_STD, { armA: [-6, 9, 0], armB: [6, 9, 0], prop: [-8, 3.5, 0.5], extra: [0, 9.5, 7] });
VOX.define('ursa', {
  name: 'Ursa the Chieftain', cls: 'tank', element: 'fire', height: 26, scale: 1.08, hero: true,
  pivots: URSA_PIV,
  build: (V, K, T) => buildUrsa(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xf0b48c },
  idle: { breathe: .8, pose: { armA: { rx: -.1, rz: -.08 }, prop: { rx: .16, ry: -1.35, rz: -.02 }, armB: { rz: .1 } }, fidgets: ['glance', 'shift', 'twirl'] },
  attack: { style: 'swing', sparks: FIRE },
  super: { style: 'spin', sparks: FIRE, time: 1.1 },
  glows: [{ bone: 'prop', at: [-9.5, 14, 8.5], r: .2, color: [1, .5, .14], a: .45, flicker: .3 }, { bone: 'extra', at: [-1, 3, 7.5], r: .08, color: [1, .6, .2], a: .4 }],
  particles: [
    { kind: 'flame', bone: 'prop', at: [-9.5, 15.5, 7.5], spread: [1.5, 0, 3], rise: 8, count: 9, colors: [[1, .9, .5], [1, .62, .18], [.95, .32, .1]], size: .9 },
    { kind: 'spark', bone: 'prop', at: [-9.5, 16, 6.5], spread: [5, 12, 8], count: 4, chance: .5, colors: [0xffd27a, 0xff9a3a], size: .55 },
    { kind: 'spark', bone: 'extra', at: [-1, 2.5, 7.5], spread: [7, 2, 2], count: 2, chance: .7, colors: [0xffb24a], size: .4 },
  ],
  hooks: {
    idle(J, t, A) {
      // every few seconds he hefts the axe and the fire flares; braids swing
      const k = pulse(frac(t / 6.3 + .4), 0, .2);
      J.armA.rx -= .45 * k; J.prop.rx += .22 * k; J.body.ry -= .12 * k; J.fig.sy *= 1 + .03 * k; // VOXFIX-2: heft tips the axe out, not into the hood
      if (k > 0 && !busy(A)) A.actor.glowK = 1 + 1.4 * k;
      J.extra.rz = .1 * Math.sin(t * 1.9); J.extra.rx = .1 + .08 * Math.sin(t * 2.3);
    },
    fidget(J, p, A, kind) {
      if (kind === 'twirl') { const k = Math.sin(p * Math.PI), w = Math.sin(p * TAU * 2) * k; J.prop.rz -= .45 * w; J.prop.ry += .5 * w; J.prop.rx += .12 * k; } // spin the haft, don't rock it into the head
      if (kind === 'glance') J.prop.rx += .2 * sstep(0, .25, p) * sstep(1, .75, p); // VOXFIX-2: axe leans out so the turning hood clears the blade
    },
    hop(J, p) { steadyHop(J, p); },
    attack(J, p, A) { J.prop.ry *= 1 - sstep(0, .3, p) * (1 - sstep(.75, 1, p)); J.prop.rz += .22 * sstep(0, .3, p) * (1 - sstep(.75, 1, p)); }, // VOXFIX-2: blade canted out so the downswing passes beside the hood
    super(J, p, A) {
      J.prop.ry *= 1 - sstep(0, .2, p) * (1 - sstep(.85, 1, p));
      J.prop.rz += Math.PI * eOut(seg(p, 0, .18)) * (1 - eInOut(seg(p, .78, 1))); // VOXFIX-2: axe extends out past the fist while spinning (was buried in the head)
      if (p > .15 && p < .85) A.burst(A.at('prop', [-9.5, 14, 9]), 2, FIRE, { speed: .35, size: .04, life: .45, gravity: -1.5 });
    },
    impact(k, A, st, act) {
      const f = A.forward(.42, .2);
      A.burst(f, act === 'super' ? 26 : 12, FIRE, { speed: act === 'super' ? 2.2 : 1.3, size: .04, life: .55, gravity: -.5, up: .7 });
    },
  },
});

VOX.define('sabre', {
  name: 'Sabre the Blademaster', cls: 'fighter', element: 'frost', height: 28, scale: 1.05, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 3.5, 0.5], prop2: [5, 3.5, 0.5], extra: [-.5, 22, -2.5], d1: [2.5, 8.5, -4.5], d2: [2.5, 8.5, -10.5] }),
  parents: { d1: 'body', d2: 'd1' },
  build: (V, K, T) => buildSabre(V, T),
  eyes: { boxes: [[-4, -3, 14, 16, 5, 5], [2, 3, 14, 16, 5, 5]], lid: 0xf5d0b5 },
  idle: { rate: 1.15, pose: { armA: { rx: -.3, rz: -.22 }, prop: { rx: -1.05, ry: -.75 }, armB: { rx: -.05, rz: .16 }, prop2: { rx: -.55, rz: .45 } }, fidgets: ['glance', 'twirl', 'shift'] },
  attack: { style: 'swing', sparks: 'frost', time: .7 },
  super: { style: 'spin', sparks: 'frost', time: 1.05 },
  glows: [{ bone: 'prop', at: [-6, -5, 1], r: .14, color: [.55, .85, 1], a: .45 }, { bone: 'prop2', at: [5, -4, 1], r: .12, color: [.55, .85, 1], a: .4 }],
  particles: [
    { kind: 'rise', bone: 'prop', at: [-6, -5, 1], spread: [1, 8, 2], count: 3, rise: 5, speed: .8, colors: 'frost', size: .5 },
    { kind: 'rise', bone: 'prop2', at: [5, -4, 1], spread: [1, 7, 2], count: 2, rise: 5, speed: .8, colors: 'frost', size: .5 },
    { kind: 'smoke', bone: 'head', at: [-.5, 12, 7], spread: [1, 0, 1], count: 2, rise: 3, speed: .9, colors: [0xeef8ff, 0xd4ecff], emissive: .2, size: .55 },
  ],
  hooks: {
    idle(J, t, A) {
      // scarf flutters in two segments; ponytail swings
      const w = t * 3.1;
      J.d1.ry = .75 + .25 * Math.sin(w); J.d1.rx = -.12 + .1 * Math.sin(w * 1.3 + 1);
      J.d2.ry = .3 * Math.sin(w - 1.1); J.d2.rx = .16 * Math.sin(w * 1.3 - .4); J.d2.rz = .15 * Math.sin(w * .7);
      J.extra.rx = .08 * Math.sin(t * 2.4); J.extra.rz = .1 * Math.sin(t * 1.6 + .5);
    },
    attack(J, p, A) { const k = Math.sin(seg(p, .4, .85) * Math.PI); J.armB.rx -= 1.5 * k; J.armB.rz -= .3 * k; J.prop2.rx -= .6 * k; },
    super(J, p, A) {
      J.d1.ry -= .9 * Math.sin(p * Math.PI); J.d2.ry -= .6 * Math.sin(p * Math.PI);
      if (p > .18 && p < .8) { A.burst(A.at('prop', [-6, -9, 2]), 1, 'frost', { speed: .2, size: .035, life: .5, gravity: 0 }); A.burst(A.at('prop2', [5, -8, 2]), 1, 'frost', { speed: .2, size: .035, life: .5, gravity: 0 }); }
    },
    impact(k, A, st, act) {
      if (act === 'super') { const c = A.at('fig', [0, 2, 0]); A.burst(c, 24, 'frost', { speed: 2.4, size: .04, life: .6, gravity: 1, up: .35 }); }
      else A.burst(A.forward(.42, .4), 10, 'frost', { speed: 1.3, size: .035, life: .45 });
    },
  },
});
const BOLT_ARROW = { build(V) { V.box(0, 0, -4, 3, 0, 0, (x, y) => (y & 1) ? 0xffe14a : 0xfff6b0, 0, E2); V.set(0, 4, 0, 0xfff6b0, 0, E3); V.set(1, 5, 0, 0xffe14a, 0, E3); V.set(0, 6, 0, 0xffffff, 0, E3); V.set(-1, 5, 0, 0xffe14a, 0, E3); V.box(-1, 1, -5, -4, 0, 0, 0xb9a4ff, 0); },
  spin: 'arrow', size: 1.25, glow: { r: .13, color: 0xffe14a }, trail: [0xffe14a, 0xffffff, 0xb9a4ff], burst: 'storm' };
VOX.define('talon', {
  name: 'Talon the Ranger', cls: 'ranger', element: 'storm', height: 27, scale: 1.05, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 3.5, 0.5], prop2: [6, 4, 0.5],
    extra: [-10.5, 10.5, -.5], d1: [-10.5, 14.5, -.5], d2: [-13, 14.5, -1], d3: [-8, 14.5, -1] }),
  parents: { extra: 'body', d1: 'extra', d2: 'extra', d3: 'extra' },
  build: (V, K, T) => buildTalon(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xe8b48e },
  idle: { pose: { armA: { rx: -.45 }, prop: { rx: -1.45 }, armB: { rx: -.75, rz: .1 }, prop2: { rx: -.8, rz: -.12, tx: 1.2 } }, fidgets: ['glance', 'shift'] }, // VOXFIX-2: bow upright at her side (it lay across her chin)
  attack: { style: 'shoot', projectile: BOLT_ARROW, ammo: 'prop', flight: .3, arc: .08 },
  super: { style: 'shoot', projSize: 1.6, time: 1.5, impacts: [.62], reach: 1.4 },
  glows: [{ bone: 'prop', at: [-5.5, -8, .5], r: .1, color: [1, .9, .3], a: .6, flicker: .3 }],
  particles: [
    { kind: 'spark', bone: 'prop', at: [-5.5, -7.5, .5], spread: [4, 4, 4], count: 3, chance: .5, colors: [0xffe14a, 0xffffff, 0xb9a4ff], size: .5 },
    { kind: 'spark', bone: 'prop2', at: [6, 6, 0], spread: [1, 2, 16], count: 2, chance: .75, colors: [0xffe14a], size: .4 },
  ],
  hooks: {
    idle(J, t, A) {
      // the hawk snaps its head between looks and flaps now and then
      const u = t / 1.25 + .5, i = Math.floor(u), b = sstep(0, .1, frac(u));
      const look = n => (hash3(n, 7, 3) - .5) * 2.4;
      J.d1.ry = lerp(look(i - 1), look(i), b); J.d1.rx = .12 * Math.sin(t * 1.3);
      const c = frac(t / 5.3 + .1), k = pulse(c, 0, .24), w = Math.sin(t * 30);
      J.extra.rx = 0; J.extra.rz = 0; J.d2.rz = -(1.1 * k + .6 * k * w); J.d3.rz = -.2 - .25 * k - .15 * k * w; // VOXFIX-2: inner wing folds and flaps away from the hood (it brushed through it)
      J.extra.ty = 1.2 * k; J.extra.sy = 1 + .04 * Math.sin(t * 2.7);
    },
    fidget(J, p, A, kind) { if (kind === 'glance') J.head.ry *= .5; }, // VOXFIX-2: a small glance, the hawk sits right beside her hood
    attack(J, p, A) { const k = sstep(0, .15, p) * (1 - sstep(.9, 1, p)); J.prop.rx = lerp(J.prop.rx, 0, k); J.prop2.ry = lerp(J.prop2.ry, 0, k); J.prop2.tx += .6 * k; },
    super(J, p, A) {
      const ka = sstep(0, .1, p) * (1 - sstep(.92, 1, p)); J.prop.rx = lerp(J.prop.rx, 0, ka); J.prop2.ry = lerp(J.prop2.ry, 0, ka); J.prop2.tx += .6 * ka;
      // the hawk launches, circles up (outward, clear of the hood), dives at the target, comes back
      const up = sstep(.05, .3, p), dive = sstep(.3, .5, p), back = sstep(.6, .9, p);
      J.extra.ty = (9 * up - 17 * dive) * (1 - back); J.extra.tz = (5 * up + 18 * dive) * (1 - back); J.extra.tx = -6 * Math.sin(Math.PI * .5 * up) * (1 - dive) - 5 * Math.sin(Math.PI * back); // VOXFIX-2: wide of the hood going up and coming back
      J.extra.rx = (.7 * dive - .3 * up) * (1 - back);
      const fl = (p > .05 && p < .95) ? 1 : 0, w = Math.sin(p * 90);
      const lift = sstep(.1, .22, p) * (1 - sstep(.72, .85, p)); J.d2.rz = -fl * (1.3 + .8 * w); J.d3.rz = fl * (1.3 + .8 * w) * lift - .2 * (1 - lift); // VOXFIX-2: inner wing only opens while the hawk is off her shoulder
      if (p < .1) A._hk = 0;
      if (!A._hk && p > .5) { A._hk = 1; A.burst(A.at('extra', [-10.5, 11, 1]), 16, 'storm', { speed: 1.6, size: .04, life: .45 }); }
    },
  },
});

const SLIME = { build(V) { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= 2) V.set(x, y, z, (x === 0 && y === 1 && z === 0) ? 0xe8ffc8 : (x + y + z) & 1 ? 0x8ed64a : 0x6cc04a, 0, E1); V.set(0, 2, 0, 0xc8f0a0, 0, E2); },
  spin: 'tumble', size: 1.1, glow: { r: .12, color: 0x9fe870 }, trail: [0x9fe870, 0x6cc04a], burst: 'heal' };
const FROG = { build(V) {
    V.box(-2, 2, 0, 2, -1, 2, (x, y, z) => (z === 2 && y <= 1 && x > -2 && x < 2) ? 0xf0f0b0 : (hash3(x, y, z) < .2 ? 0x3f7f2c : y === 2 ? 0x6cc04a : 0x4e9a36), 0);
    for (const x of [-2, 2]) { V.box(x, x, 3, 3, 0, 2, 0x6cc04a, 0); V.set(x, 3, 3, 0x1e2a22, 0); }
    V.box(-3, -3, 0, 0, -2, 2, 0x4e9a36, 0); V.box(3, 3, 0, 0, -2, 2, 0x4e9a36, 0); V.box(-1, 1, 1, 1, 3, 3, 0x1e2a22, 0); },
  spin: 'none', size: 1.15, glow: { r: .1, color: 0x9fe870 }, trail: [0x9fe870, 0xffd6ea], burst: [0x9fe870, 0x6cc04a, 0xffd6ea, 0xffffff] };
VOX.define('pipa', {
  name: 'Pipa the Bogsage', cls: 'caster', element: 'nature', height: 26, scale: 1.05, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-7.5, 3.5, 0.5], extra: [-.5, 23, -.5],
    d1: [-12, 18, .5], d2: [-12, 18, 3.5], d3: [-12, 22.5, 2.5] }),
  parents: { d1: 'prop', d2: 'd1', d3: 'd1' },
  build: (V, K, T) => buildPipa(V, T),
  eyes: { boxes: [[-4, -3, 14, 16, 5, 5], [2, 3, 14, 16, 5, 5]], lid: 0xf6d2b4 },
  idle: { pose: { armA: { rx: -.1, rz: -.08 }, armB: { rx: -.3, rz: .1 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'cast', projectile: SLIME, from: { bone: 'd1', at: [-12, 19, 3.5] }, arc: .3 },
  super: { style: 'bigcast', projectile: FROG, from: { bone: 'd1', at: [-12, 19, .5] }, arc: .9, flight: .55, time: 2.0, projSize: .62 },
  glows: [{ bone: 'extra', at: [-.5, 25, -.5], r: .1, color: [1, .7, .85], a: .4 }],
  particles: [
    { kind: 'orbit', bone: 'head', at: [0, 17, 0], spread: [11, 5, 0], count: 3, speed: .5, colors: [0xd8ff7a, 0xfff6a0], size: .55 },
    { kind: 'rise', bone: 'fig', at: [0, 0, 2], spread: [12, 2, 10], count: 2, rise: 6, speed: .6, colors: [0xc8f0e0, 0xffffff], emissive: .3, size: .45 },
  ],
  hooks: {
    hop(J, p) { steadyHop(J, p); }, // VOXFIX-2: staff arm stays steady mid-hop
    idle(J, t, A) {
      // frog: its own blinks, a double croak with the throat sac, now and then a little hop
      const n = Math.floor(t / 2.9 + .2), bc = frac(t / 2.9 + .2);
      const shut = bc < .045 || (hash3(n, 1, 1) < .45 && bc > .09 && bc < .13);
      J.d3.sx = J.d3.sy = J.d3.sz = shut ? 1 : 0;
      const cc = frac(t / 3.7 + .55), ck = pulse(cc, .02, .12) + pulse(cc, .16, .3);
      J.d2.sx = J.d2.sy = 1 + .9 * ck; J.d2.sz = 1 + 1.6 * ck;
      J.d1.sy = 1 + .05 * ck; J.d1.rx = -.08 * ck;
      const hc = frac(t / 8.3 + .7), hk = pulse(hc, 0, .1);
      J.d1.ty = 2.2 * hk; J.d1.ry = .5 * Math.sin(Math.PI * sstep(0, .1, hc)) * 0 + (hc < .1 ? hc * 10 * TAU : 0);
      const ci = Math.floor(t / 3.7 + .55);
      if (A._cr !== ci && cc > .03 && cc < .3 && !busy(A) && A.actor.W) { A._cr = ci; A.burst(A.at('d2', [-12, 17.5, 4]), 3, [0xc8f0a0, 0xffffff], { speed: .3, size: .025, life: .7, gravity: -.6 }); }
      J.extra.rx = .06 * Math.sin(t * 1.7); J.extra.rz = .1 * Math.sin(t * 1.3);
      J.prop.rz = .1 + .03 * Math.sin(t * 1.1); // VOXFIX-2: staff leans out so the frog clears the lily-pad brim
    },
    super(J, p, A) {
      if (p < .1) A._fr = 0;
      if (p > .7 && p < .97) J.d1.sx = J.d1.sy = J.d1.sz = 0;
      if (!A._fr && p > .97) { A._fr = 1; A.burst(A.at('d1', [-12, 19, .5]), 8, 'heal', { speed: .6, size: .03, life: .4 }); }
    },
  },
});

VOX.define('rascal', {
  name: 'Rascal the Trickster', cls: 'fighter', element: 'shadow', height: 28, scale: 1.05, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 3.5, 0.5], prop2: [5, 3.5, 0.5], extra: [5.5, 20.5, 1.5], d1: [40.5, .5, .5] }),
  build: (V, K, T) => buildRascal(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xe9b48f },
  idle: { pose: { armA: { rx: -.35, rz: -.14 }, prop: { rx: -1.25 }, armB: { rx: -.12, rz: .1 }, prop2: { rx: .35, rz: .3 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'thrust', sparks: 'violet' },
  super: { style: 'spin', sparks: 'gold', time: 1.35 },
  glows: [{ bone: 'prop', at: [-6, -3, 1], r: .07, color: [.75, .55, 1], a: .5 }],
  particles: [{ kind: 'spark', bone: 'body', at: [5, 8, -1], spread: [3, 2, 3], count: 2, chance: .8, colors: [0xfff0a0, 0xf3c14e], size: .4 }],
  hooks: {
    idle(J, t, A) {
      // coin toss from the left fist: flick, spin up, catch; the eyes follow it
      const c = frac(t / 3.6 + .3), pv = A.piv('d1');
      let y = 8, rx = 0; const fly = c > .06 && c < .5, s = seg(c, .06, .5);
      if (fly) { y = 8 + 19 * 4 * s * (1 - s); rx = s * TAU * 5; }
      J.armB.rx -= .55 * pulse(c, 0, .1) + .3 * pulse(c, .46, .6);
      if (fly) { J.head.rx -= .28 * Math.sin(Math.PI * s); J.head.ry += .12 * Math.sin(Math.PI * s); }
      const out = fly ? sstep(0, .12, s) * sstep(1, .88, s) : 0; // VOXFIX-2: the coin arcs out beside the head instead of rising through it
      J.d1.tx = 6.2 + 2.3 * out - pv[0]; J.d1.ty = y - pv[1]; J.d1.tz = 2.5 + 2 * out - pv[2]; J.d1.rx = rx; J.d1.ry = .5;
      if (busy(A)) J.d1.sx = J.d1.sy = J.d1.sz = 0;
      J.extra.rz = .12 * Math.sin(t * 2.1); J.extra.rx = .1 * Math.sin(t * 1.4);
    },
    attack(J, p, A) { const k = Math.sin(seg(p, .45, .9) * Math.PI); J.armB.rx -= 1.4 * k; J.prop2.rx -= 1.4 * k; },
    super(J, p, A) {
      // vanish in smoke, blink forward, reappear mid-spin
      if (p < .1) A._sm = 0;
      if (p > .2 && p < .42) J.fig.sx = J.fig.sy = J.fig.sz = .001;
      J.fig.tz += 4 * sstep(.2, .42, p) * (1 - sstep(.82, 1, p));
      const smoke = [0x5a4a70, 0x3e3450, 0x8f7fb0];
      if (A._sm === 0 && p > .2) { A._sm = 1; A.burst(A.at('fig', [0, 9, 0]), 20, smoke, { speed: .7, size: .07, life: .7, gravity: -.6 }); }
      if (A._sm === 1 && p > .42) { A._sm = 2; A.burst(A.at('fig', [0, 9, 0]), 14, smoke, { speed: .9, size: .06, life: .5, gravity: -.4 }); }
    },
    impact(k, A, st, act) {
      if (act === 'super') A.burst(A.forward(.45, .4), 14, 'gold', { speed: 1.6, size: .035, life: .7, gravity: 4 });
      else A.burst(A.forward(.45, .4), 6, 'violet', { speed: 1.2, size: .03, life: .35 });
    },
    fx(t, A, part, glow) { const c = frac(t / 3.6 + .3); if (c > .06 && c < .5 && !busy(A)) glow(A.at('d1', [40.5, .5, .5]), .06, [1, .85, .3], .5); },
    hop(J, p) { steadyHop(J, p, 0, 1); },
  },
});
const NUT = { build(V) { for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) { if (Math.abs(x) === 2 && Math.abs(y) === 2) continue; if (Math.abs(x) <= .5 && Math.abs(y) <= .5) continue; V.set(x, y, 0, (x + y) & 1 ? 0xc8d0dc : 0x9aa4b4, 0, GL); V.set(x, y, 1, 0x6e7888, 0); } V.set(0, 2, 0, 0xffe14a, 0, E3); },
  spin: 'tumble', size: .9, glow: { r: .1, color: 0xffe14a }, trail: [0xffe14a, 0xffffff], burst: 'storm' };
const ZAPBOLT = { build(V) { V.box(0, 0, -2, 2, 0, 0, 0xffe14a, 0, E3); V.set(1, 1, 0, 0xffffff, 0, E3); V.set(-1, -1, 0, 0xffffff, 0, E3); V.set(0, 3, 0, 0xfff6b0, 0, E3); },
  spin: 'arrow', size: 1, glow: { r: .12, color: 0xffe14a }, trail: [0xffe14a, 0xb9a4ff], burst: 'storm' };
const TURRET_HOME = [0, 0, 0];
VOX.define('tilda', {
  name: 'Tilda the Tinker', cls: 'support', element: 'storm', height: 24, scale: 1.05, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-8, 3.5, 0.5], d1: [8.5, 3, -.5], d2: [8.5, 5.5, -3.5], d3: [8.5, 8, -.5] }),
  parents: { d1: 'armB', d2: 'd1', d3: 'd1' },
  build: (V, K, T) => buildTilda(V, T),
  eyes: { boxes: [[-4, -4, 14, 15, 6, 6], [3, 3, 14, 15, 6, 6]], lid: 0xbfeaff },
  idle: { pose: { armA: { rx: -.12, rz: -.14 }, prop: { rz: .2 }, armB: { rx: -.05, rz: .1 } }, fidgets: ['glance', 'shift', 'twirl'] }, // VOXFIX-2: wrench stands clear of the head
  attack: { style: 'throw', projectile: NUT, from: { bone: 'armA', at: [-6, 3, 1] }, arc: .35 },
  super: { style: 'custom', time: 2.4, impacts: [.3, .44, .54, .64, .74], projectile: ZAPBOLT, from: { bone: 'd1', at: [8.5, 8.5, 7] }, flight: .22, arc: .04, reach: 1.4 },
  glows: [{ bone: 'd3', at: [8.5, 12.5, -.5], r: .1, color: [1, .9, .3], a: .55, flicker: .4 }, { bone: 'd3', at: [9, 9, 2.5], r: .05, color: [.6, .9, 1], a: .5 }],
  particles: [
    { kind: 'spark', bone: 'd3', at: [8.5, 13, -.5], spread: [4, 3, 4], count: 3, chance: .55, colors: [0xffe14a, 0xffffff, 0xb9a4ff], size: .45 },
    { kind: 'smoke', bone: 'd1', at: [8.5, 7, -3], spread: [1, 0, 1], count: 2, rise: 5, speed: .8, colors: [0xd8d4cc, 0xbab4aa], emissive: 0, size: .5 },
  ],
  hooks: {
    idle(J, t, A) {
      // wind-up key turns, the turret's dome scans left and right; she taps the wrench now and then
      J.d2.rz = -t * 2.4;
      const u = t / 2.2, i = Math.floor(u), b = sstep(0, .25, frac(u)), look = n => (hash3(n, 4, 4) - .5) * 1.6;
      J.d3.ry = lerp(look(i - 1), look(i), b);
      J.d1.ty = .25 * Math.abs(Math.sin(t * 9)) * (frac(t / 3.1) < .15 ? 1 : 0);
      const c = frac(t / 4.8 + .2), k = pulse(c, 0, .08) + pulse(c, .1, .18);
      J.armA.rx -= .35 * k; J.prop.rx += .3 * k; // VOXFIX-2: the wrench stays upright on the tap (it tipped into her head)
    },
    fidget(J, p, A, kind) { if (kind === 'twirl') { const k = Math.sin(p * Math.PI), w = Math.sin(p * TAU * 2) * k; J.prop.rz -= .45 * w; J.prop.ry += 1.1 * w; } }, // spin the wrench on its haft
    hop(J, p) { steadyHop(J, p); },
    super(J, p, A) {
      // the turret hops off her arm, lands in front, fires four zaps, hops back
      // VOXFIX-2: it hops forward first, then across (and back the same way), so it never passes through her face
      const fz = sstep(.05, .16, p) * (1 - sstep(.88, .98, p)), fx = sstep(.13, .28, p) * (1 - sstep(.82, .92, p));
      const arc = Math.sin(Math.PI * seg(p, .06, .28)) + Math.sin(Math.PI * seg(p, .82, .98)), k = Math.min(fz, fx);
      J.d1.tx = -8.5 * fx; J.d1.tz = 11 * fz; J.d1.ty = -3 * k + 5 * arc; J.d1.rx = .4 * arc;
      J.armB.rx -= .55 * Math.sin(Math.PI * seg(p, 0, .3)); J.body.rx -= .1 * Math.sin(Math.PI * seg(p, 0, .3));
      J.armA.rx -= 1.6 * Math.sin(Math.PI * seg(p, .3, .8)); J.armA.rz -= .5 * Math.sin(Math.PI * seg(p, .3, .8)); J.prop.rx += 1.45 * Math.sin(Math.PI * seg(p, .3, .8));
      J.d3.ry = .25 * Math.sin(p * 40) * (p > .35 && p < .78 ? 1 : 0); J.d2.rz = -p * 30;
      J.fig.sy *= 1 + .04 * Math.sin(Math.PI * seg(p, .3, .8));
    },
    impact(k, A, st, act) {
      if (act !== 'super') return;
      if (k === 0) A.burst(A.at('d1', [8.5, 1, -.5]), 10, 'dust', { speed: .7, size: .04, life: .5 });
      else { A.shoot(); A.burst(A.at('d3', [8.5, 8.5, 6.5]), 5, 'storm', { speed: .8, size: .03, life: .25 }); }
    },
  },
});

VOX.define('bramble_knight', {
  name: 'Bramble the Forest Knight', cls: 'fighter', element: 'nature', height: 28, scale: 1.06, hero: true,
  pivots: Object.assign({}, P_STD, { armA: [-6, 9, 0], armB: [6, 9, 0], prop: [-8, 3.5, 0.5], extra: [-.5, 20.5, -1], d1: [-9.5, 13, .5] }),
  parents: { d1: 'prop' },
  build: (V, K, T) => buildBramble(V, T),
  eyes: { boxes: [[-5, -2, 15, 16, 4, 4], [1, 4, 15, 16, 4, 4]], lid: 0x2a1c10 },
  idle: { pose: { armA: { rx: -.3, rz: -.05 }, prop: { rx: -.3 }, armB: { rx: -.2, rz: .12 } }, bob: { extra: { rz: .08, rate: .7 } }, fidgets: ['glance', 'shift', 'twirl'] },
  attack: { style: 'swing', sparks: [0x9fe870, 0xd8ffb0, 0xffffff] },
  super: { style: 'slam', sparks: [0x9fe870, 0x5aa83a, 0xd8ffb0], time: 1.1 },
  glows: [{ bone: 'head', at: [-3, 15.5, 5], r: .12, color: [.5, 1, .4], a: .5 }, { bone: 'head', at: [3, 15.5, 5], r: .12, color: [.5, 1, .4], a: .5 }, { bone: 'prop', at: [-9.5, 15, .5], r: .14, color: [.5, 1, .4], a: .35 }],
  particles: [
    { kind: 'drip', bone: 'extra', at: [-.5, 22, -3], spread: [6, 0, 8], count: 2, rise: 22, speed: .35, colors: [0x8fd055, 0x5aa83a, 0xc8e070], emissive: 0, size: .7 },
    { kind: 'spark', bone: 'prop', at: [-9.5, 15, .5], spread: [4, 14, 4], count: 3, chance: .6, colors: [0xd8ffb0, 0x9fe870], size: .45 },
  ],
  hooks: {
    idle(J, t, A) {
      J.d1.rz = .25 * Math.sin(t * 2.6); J.d1.rx = .15 * Math.sin(t * 1.9 + 1);
      J.extra.rx = .1 * Math.sin(t * 1.5);
    },
    hop(J, p) { steadyHop(J, p); }, // VOXFIX-2: sword arm stays steady mid-hop (the blade tipped into the helm)
    fidget(J, p, A, kind) { if (kind === 'twirl') { const k = Math.sin(p * Math.PI), w = Math.sin(p * TAU * 2) * k; J.prop.rz -= .45 * w; J.prop.ry += .9 * w; } }, // VOXFIX-2: spin the sword on its grip instead of rocking it into the helm
    impact(k, A, st, act) {
      if (act !== 'super') { A.burst(A.forward(.45, .4), 8, [0x8fd055, 0x5aa83a, 0xd8ffb0], { speed: 1.2, size: .04, life: .5, gravity: 2 }); return; }
      // thorny vines burst out of the ground in a line ahead
      for (let i = 1; i <= 4; i++) {
        const f = A.forward(.22 * i, .02);
        A.burst(f, 9, [0x3f8a32, 0x5aa83a, 0x8fd055, 0xf0e2b8], { speed: .25, size: .05, life: .7, gravity: 5, up: 3.2 });
      }
      A.burst(A.forward(.5, .05), 14, [0x8fd055, 0xffc8dc, 0xfff1f6], { speed: 1.4, size: .035, life: .8, gravity: 1.5 });
    },
  },
});
const BRICK = { build(V) { V.box(-2, 1, -1, 0, -1, 1, (x, y, z) => (x === -1 && y === 0) ? 0xe6ddcc : (hash3(x, y, z) < .25 ? 0xe07a52 : 0xc8583a), 0); },
  spin: 'tumble', size: 1.05, trail: null, burst: [0xc8583a, 0xe6ddcc, 0xa8442c, 0xffb54a] };
VOX.define('stone_mason', {
  name: 'Stone Mason', cls: 'support', element: 'stone', height: 26,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 3.5, 0.5], prop2: [6.5, 3.5, 0.5], d1: [0, 0, 10] }),
  parents: { d1: 'base' },
  build(V, K, T) {
    const info = buildMason(V, T);
    // the little wall raised by the Super (d1), hidden until then
    const brick = (x, y, z) => { const off = (y & 1) ? 0 : 1; return ((x + off) % 3 === 0) ? 0xe6ddcc : (hash3(x, y, z) < .2 ? 0xe07a52 : hash3(x, y, z) > .85 ? 0xa8442c : 0xc8583a); };
    V.box(-6, 5, 0, 6, 9, 10, brick, B.d1);
    V.box(-6, 5, 7, 7, 9, 10, (x) => (x & 1) ? 0x9a948a : 0xb8b2a6, B.d1);
    V.box(-1, 0, 3, 4, 11, 11, (x, y) => (x === 0 && y === 4) ? 0xffe0a0 : 0xffb54a, B.d1, E3);
    return info;
  },
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xf0c09a },
  idle: { pose: { armA: { rx: -.55 }, prop: { rx: -1.0 }, armB: { rx: -.1, rz: .08 }, prop2: { rz: -.16 } }, fidgets: ['glance', 'shift'] }, // VOXFIX-2: hod leans out, clear of the cap
  attack: { style: 'throw', projectile: BRICK, arc: .4 },
  super: { style: 'slam', time: 1.7, sparks: [0xffb54a, 0xffe0a0, 0xe6ddcc] },
  glows: [{ bone: 'prop2', at: [9.5, 25.5, -1], r: .1, color: [1, .7, .3], a: .5 }],
  particles: [
    { kind: 'rise', bone: 'fig', at: [0, 1, 0], spread: [12, 2, 10], count: 3, rise: 6, speed: .5, colors: 'dust', emissive: 0, size: .5 },
    { kind: 'drip', bone: 'prop', at: [-6, -5, .5], spread: [1, 0, 1], count: 1, rise: 6, speed: .7, colors: [0xe6ddcc], emissive: 0, size: .5 },
    { kind: 'spark', bone: 'prop2', at: [9.5, 26, -1], spread: [3, 2, 3], count: 2, chance: .6, colors: [0xffd27a, 0xffb54a], size: .4 },
  ],
  hooks: {
    hop(J, p) { steadyHop(J, p, 1, 1); }, // VOXFIX-2: trowel and hod stay clear of the head mid-hop
    idle(J, t, A) {
      // taps mortar off the trowel against the hod, tap-tap, every few seconds
      const c = frac(t / 4.1 + .35), k = pulse(c, 0, .1) + pulse(c, .12, .22);
      J.armA.rx -= .55 * k; J.armA.rz += .25 * k; J.prop.rz += .4 * k; J.armB.rx -= .1 * k;
      J.d1.sx = J.d1.sy = J.d1.sz = 0;
    },
    super(J, p, A) {
      const sp = eOut(seg(p, 0, .42)) * (1 - eIn(seg(p, .42, .52))); J.armA.rz -= .45 * sp; J.armB.rz += .45 * sp; // VOXFIX-2: arms rise beside the head, not through it
      J.prop.rx += .9 * sp;
      const up = eBack(seg(p, .3, .42)), down = sstep(.86, 1, p), k = p < .3 ? 0 : up * (1 - down);
      J.d1.sx = J.d1.sz = k > 0 ? 1 : 0; J.d1.sy = Math.max(0, k);
    },
    impact(k, A, st, act) {
      if (act !== 'super') return;
      A.burst(A.forward(.42, .05), 14, 'dust', { speed: 1, size: .05, life: .7, gravity: 2 });
      A.burst(A.forward(.44, .2), 10, [0xffb54a, 0xffe0a0], { speed: 1.2, size: .03, life: .5 });
    },
  },
});

VOX.define('gargoyle', {
  name: 'Gargoyle', cls: 'fighter', element: 'stone', height: 23,
  pivots: { legA: [-2, 3, 0], legB: [2, 3, 0], body: [0, 3, 0], head: [0, 9, 0], armA: [-5, 8, 0], armB: [5, 8, 0], extra: [-2.5, 8.5, -3.5], d3: [2.5, 8.5, -3.5],
    d1: [STONE_X, 0, 0], d2: [STONE_X, 8, 0] },
  parents: { d3: 'body', d1: 'base', d2: 'base' },
  build: (V, K, T) => buildGargoyleWithStatue(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0x3e5a50 },
  idle: { breathe: 1.2, rate: 1.2, pose: { armA: { rx: -.25, rz: -.1 }, armB: { rx: -.25, rz: .1 }, head: { rx: .05 } }, fidgets: ['glance', 'shift'] },
  attack: { style: 'swing', sparks: [0xffb54a, 0xe6ddcc, 0xffffff] },
  super: { style: 'custom', time: 2.3, impacts: [.42, .9] },
  glows: [{ bone: 'head', at: [-3, 14.5, 5.5], r: .08, color: [1, .65, .2], a: .55 }, { bone: 'head', at: [3, 14.5, 5.5], r: .08, color: [1, .65, .2], a: .55 }],
  particles: [{ kind: 'rise', bone: 'fig', at: [0, 1, 0], spread: [10, 1, 8], count: 2, rise: 4, speed: .5, colors: 'dust', emissive: 0, size: .45 }],
  hooks: {
    idle(J, t, A) {
      // wings twitch and fold; every ~9 s it freezes into a statue for a moment, then cracks free
      const w = Math.sin(t * 2.2), fl = pulse(frac(t / 3.7 + .2), 0, .15), fw = Math.sin(t * 34) * fl;
      J.extra.rx = 0; J.extra.ry = .15 * w - .5 * fl; J.extra.rz = -.15 - .6 * fl - .35 * fw;
      J.d3.ry = -.15 * w + .5 * fl; J.d3.rz = .15 + .6 * fl + .35 * fw;
      if (busy(A)) { if (!(A.actor.act && A.actor.act.name === 'super')) stoneState(J, A, -1, t); return; }
      const c = frac(t / 9.2 + .62), n = Math.floor(t / 9.2 + .62);
      stoneState(J, A, c < .19 ? c / .19 : -1, t, n);
    },
    super(J, p, A) {
      // crouch, leap, turn to stone in the air, crash down as a statue, hold, crack free
      const crouch = Math.sin(Math.PI * seg(p, 0, .14)), rise = sstep(.12, .3, p), fall = eIn(seg(p, .32, .42)), lift = 9 * rise * (1 - fall);
      J.fig.sy *= 1 - .18 * crouch; J.fig.ty += lift; J.d1.ty = J.d2.ty = lift;
      J.extra.rz -= 1.1 * Math.sin(Math.PI * seg(p, .1, .35)); J.d3.rz += 1.1 * Math.sin(Math.PI * seg(p, .1, .35));
      const q = p < .22 ? -1 : (p < .9 ? lerp(0, .6, seg(p, .22, .34)) : .95);
      stoneState(J, A, q, A.t, 'S');
      if (p > .42 && p < .9) { const sh = Math.max(0, 1 - (p - .42) / .08); J.d1.tx += .4 * sh * Math.sin(p * 200); J.d2.tx += .4 * sh * Math.sin(p * 200); }
    },
    impact(k, A, st, act) {
      if (act !== 'super') return;
      if (k === 0) { A.burst(A.at('fig', [0, 0, 0]), 18, 'dust', { speed: 1.6, size: .05, life: .7, gravity: 3, up: .4 }); A.burst(A.at('fig', [0, 1, 0]), 12, [0xffb54a, 0xffe0a0], { speed: 1.8, size: .03, life: .5 }); }
    },
  },
});
// q: -1 = flesh; 0..0.5 the stone creeps up (feet+body, then head/arms/wings); 0.5..0.88 hold; 0.88..1 crack free
function stoneState(J, A, q, t, n) {
  const OFF = -STONE_X;
  if (q < 0) { J.d1.sx = J.d1.sy = J.d1.sz = 0; J.d2.sx = J.d2.sy = J.d2.sz = 0; A._stoneN = A._stoneN === n ? n : A._stoneN; return; }
  const lo = eBack(clamp(q / .25, 0, 1)), hi = eBack(clamp((q - .25) / .25, 0, 1));
  const crack = q >= .88;
  J.d1.tx += OFF; J.d2.tx += OFF;
  const s1 = crack ? 0 : (q > 0 ? Math.max(.001, lo) * 1.06 : 0), s2 = crack ? 0 : (q > .25 ? Math.max(.001, hi) * 1.06 : 0);
  J.d1.sx = J.d1.sz = s1 ? 1.06 : 0; J.d1.sy = s1;
  J.d2.sx = J.d2.sz = s2 ? 1.06 : 0; J.d2.sy = s2;
  if (q >= .5 && !crack) J.fig.sx = J.fig.sy = J.fig.sz = .001;
  if (A.actor.W) {
    if (A._stoneA !== n && q > .02) { A._stoneA = n; A.burst(A.at('fig', [0, 2, 0]), 8, 'dust', { speed: .6, size: .04, life: .5, gravity: 1 }); }
    if (A._stoneB !== n && crack) { A._stoneB = n; A.burst(A.at('fig', [0, 9, 0]), 26, [0xaaa69d, 0x8c887f, 0xc8c4ba, 0x6e6a62], { speed: 1.5, size: .05, life: .8, gravity: 5 }); }
  }
}

const CURSE = { build(V) {
    V.box(-1, 1, -1, 1, -1, 1, (x, y, z) => (z === 1 && y === 0 && x !== 0) ? 0x1e1a2e : (z === 1 && y === -1 && x === 0) ? 0x1e1a2e : 0x9affc8, 0, E3);
    V.box(-1, 1, 2, 2, -1, 0, 0x7dffb0, 0, E2); V.box(-1, 1, -2, -2, 0, 0, 0xb98cff, 0, E3); },
  spin: 'none', size: 1.1, glow: { r: .14, color: 0x7dffb0 }, trail: [0x7dffb0, 0xb98cff, 0x4ae08a], burst: [0x7dffb0, 0xb98cff, 0xffffff] };
VOX.define('lantern_ghost', {
  name: 'Lantern Ghost', cls: 'support', element: 'shadow', height: 26,
  pivots: { legA: [-3, 3, 0], legB: [3, 3, 0], body: [0, 3, 0], head: [0, 12, 0], armA: [-7, 10, 0], armB: [7, 10, 0], prop: [-9.5, 8.5, .5], extra: [-.5, 20, -.5] },
  parents: { extra: 'body' },
  build: (V, K, T) => buildGhost(V, T),
  eyes: { part: 'body', boxes: [[-5, 4, 12, 15, 6, 6]], lid: 0xf2eefa },
  idle: { breathe: 1.3, sway: .4, fidget: false, pose: { armA: { rz: -1.05, rx: -.2 }, prop: { rz: .9, rx: .15 }, armB: { rz: .5 } } },
  attack: { style: 'cast', projectile: CURSE, from: { bone: 'prop', at: [-9.5, 3.5, .5] }, arc: .35 },
  super: { style: 'bigcast', projSize: .65, time: 1.5, sparks: 'violet' },
  glows: [{ bone: 'prop', at: [-9.5, 3.5, .5], r: .26, color: [.4, 1, .6], a: .6, flicker: .3 }],
  particles: [
    { kind: 'flame', bone: 'prop', at: [-9.5, 2, .5], spread: [1, 0, 1], rise: 3.5, count: 4, colors: [0xeafff2, 0x9affc8, 0x4ae08a], size: .7 },
    { kind: 'orbit', bone: 'body', at: [0, 12, 0], spread: [10, 6, 0], count: 3, speed: .45, colors: [0xb98cff, 0x9a6ae0, 0xe0d0ff], size: .5 },
  ],
  hooks: {
    idle(J, t, A) {
      // floats and bobs; the hem ripples; the lantern swings; now and then a little 'boo' stretch
      const bob = Math.sin(t * 2.1);
      J.fig.ty += 3 + 1.3 * bob; J.fig.rz += .04 * Math.sin(t * 1.05);
      J.legA.rx = .2 * Math.sin(t * 4.2); J.legB.rx = .2 * Math.sin(t * 4.2 + 1.6); J.legA.rz = -.08 * Math.sin(t * 3.1); J.legB.rz = .08 * Math.sin(t * 3.1 + 1);
      J.prop.rz += .22 * Math.sin(t * 2.1 - .8); J.prop.rx += .12 * Math.sin(t * 1.7);
      J.extra.rz = .25 * Math.sin(t * 2.6); J.extra.rx = .1 * Math.sin(t * 1.9);
      const c = frac(t / 7.1 + .4), k = pulse(c, 0, .16);
      J.body.sy *= 1 + .14 * k; J.body.sx *= 1 - .05 * k; J.armB.rz += 1.2 * k; J.armA.rz -= .3 * k; J.body.ry += .5 * Math.sin(Math.PI * 2 * seg(c, 0, .16)) * k;
    },
    attack(J, p) { J.prop.rz -= .9 * eOut(seg(p, 0, .48)) * (1 - eInOut(seg(p, .61, 1))); }, // VOXFIX-2: lantern keeps hanging outside the sheet
    super(J, p, A) { const k = Math.sin(Math.PI * p); J.body.sy *= 1 + .2 * k; J.body.sx *= 1 + .1 * k; J.body.sz *= 1 + .1 * k; J.fig.ry += p * TAU;
      J.prop.rz -= .9 * eOut(seg(p, 0, .62)) * (1 - eInOut(seg(p, .75, 1))); },
    impact(k, A, st, act) {
      if (act === 'super') { const c = A.at('fig', [0, 10, 0]); A.burst(c, 22, [0xb98cff, 0x7dffb0, 0xe0d0ff], { speed: 1.8, size: .04, life: .7, gravity: -.3, up: .4 }); }
    },
  },
});

VOX.define('grave_digger', {
  name: 'Grave Digger', cls: 'tank', element: 'shadow', height: 28,
  pivots: Object.assign({}, P_STD, { armA: [-6, 9.5, 0], armB: [6, 9.5, 0], prop: [-8, 3.5, 0.5], extra: [-.5, 24.5, -.5], d1: [0, 0, 11] }),
  parents: { d1: 'base' },
  build(V, K, T) {
    const info = buildDigger(V, T);
    // tombstone raised by the Super (d1)
    V.box(-4, 3, 0, 8, 10, 11, (x, y, z) => ((x === -4 || x === 3) && y === 8) ? undefined : (hash3(x, y, z) < .18 ? 0x8a8494 : hash3(x, y, z) > .9 ? 0x5e5a68 : 0x76717f), B.d1);
    V.box(-3, 2, 9, 9, 10, 11, 0x76717f, B.d1); V.box(-2, 1, 10, 10, 10, 11, 0x8a8494, B.d1);
    V.box(-1, 0, 4, 7, 12, 12, 0xc8a0ff, B.d1, E3); V.box(-2, 1, 6, 6, 12, 12, 0xc8a0ff, B.d1, E3);
    V.box(-5, 4, 0, 0, 9, 12, 0x6a4a30, B.d1); V.set(-4, 1, 12, 0x7db347, B.d1); V.set(3, 1, 12, 0x5f9636, B.d1);
    return info;
  },
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xbfae94 },
  idle: { breathe: .8, rate: .85, pose: { body: { rx: .16 }, head: { rx: -.14, tz: .6 }, armA: { rx: -.25, rz: -.06 }, prop: { rx: .1, rz: .1 }, armB: { rx: .1 } }, fidgets: ['glance', 'shift'] }, // VOXFIX-2: shovel leans out from the hat brim
  attack: { style: 'swing', sparks: [0x6a4a30, 0x8a6a48, 0xc8a0ff] },
  super: { style: 'slam', time: 1.8, sparks: [0xc8a0ff, 0xe0c8ff, 0x6a4a30] },
  glows: [{ bone: 'extra', at: [-.5, 25.5, -.5], r: .2, color: [.85, .7, 1], a: .55, flicker: .45 }],
  particles: [
    { kind: 'flame', bone: 'extra', at: [-.5, 26, -.5], spread: [.5, 0, .5], rise: 3, count: 3, colors: [0xfff4ff, 0xe0c8ff, 0xa880ff], size: .55 },
    { kind: 'orbit', bone: 'head', at: [-.5, 25.5, -.5], spread: [4, 2, 0], count: 1, speed: .8, colors: [0xf0e8d8], emissive: .2, size: .5 },
    { kind: 'drip', bone: 'head', at: [1, 20, 1.5], spread: [1, 0, 0], count: 1, rise: 3, speed: .3, colors: [0xf2ead2], emissive: 0, size: .45 },
  ],
  hooks: {
    hop(J, p) { steadyHop(J, p); }, // VOXFIX-2: shovel arm stays steady mid-hop
    idle(J, t, A) {
      // the candle flickers; every few seconds he leans on the shovel and squints at it
      J.extra.sy = 1 + .22 * Math.sin(t * 11.3) + .1 * Math.sin(t * 23.7); J.extra.sx = J.extra.sz = 1 - .08 * Math.sin(t * 11.3); J.extra.rz = .12 * Math.sin(t * 6.1); J.extra.rx = 0;
      const c = frac(t / 6.2 + .5), k = pulse(c, 0, .3);
      J.head.ry -= .35 * k; J.head.rz += .12 * k; J.prop.ty += .8 * Math.abs(Math.sin(t * 12)) * (c > .05 && c < .14 ? 1 : 0);
      J.d1.sx = J.d1.sy = J.d1.sz = 0;
    },
    super(J, p, A) {
      const up = eBack(seg(p, .3, .42)), down = sstep(.86, 1, p), k = p < .3 ? 0 : up * (1 - down);
      J.d1.sx = J.d1.sz = k > 0 ? 1 : 0; J.d1.sy = Math.max(0, k);
    },
    impact(k, A, st, act) {
      if (act === 'super') {
        A.burst(A.forward(.48, .05), 14, [0x6a4a30, 0x8a6a48, 0x4a3420], { speed: 1.1, size: .05, life: .8, gravity: 4 });
        A.burst(A.forward(.48, .3), 18, [0xc8a0ff, 0xe0c8ff, 0xffffff], { speed: 1.5, size: .035, life: .9, gravity: -.6, up: .5 });
      } else A.burst(A.forward(.42, .1), 9, [0x6a4a30, 0x8a6a48, 0x4a3420], { speed: 1.1, size: .045, life: .6, gravity: 4 });
    },
  },
});

// VOXFIX-2: overhead swings and slams raise the arm straight up under a head that is wider than the shoulders, so the
// raised arm and weapon went through the side of the head. clearSwing spreads a raised arm outward (only while raised,
// same rule as v1.js clearArm) after the model's own hook, for the listed actions.
function clearSwing(id, acts, amt = .5) {
  const m = VOX.model(id); if (!m) return; m.hooks = m.hooks || {};
  const spread = (J, bone) => { const up = clamp((-J[bone].rx - .3) / 1.2, 0, 1); J[bone].rz += (bone === 'armB' ? amt : -amt) * up; };
  for (const a of acts) { const h = m.hooks[a]; m.hooks[a] = function (J, p, A) { const r = h ? h.apply(this, arguments) : undefined; spread(J, 'armA'); spread(J, 'armB'); return r; }; }
}
clearSwing('ursa', ['attack']); clearSwing('sabre', ['attack']); clearSwing('pipa', ['attack', 'super']); clearSwing('stone_mason', ['attack', 'super']);
clearSwing('gargoyle', ['attack']); clearSwing('grave_digger', ['super']);
})();
