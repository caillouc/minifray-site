/* Core Blocklings models (converted from the round-3 art page). Format: ../FORMAT.md */
(function () {
'use strict';
if (!window.VOX || !VOX.kit || !VOX.kit.B) return;
const { B, sym, mx, shade, cmix, hash3, clamp, lerp, frac, TAU, E1, E2, E3, GL } = VOX.kit;
function buildScamp(V, T, o = {}) {
  const SK = 0xf7c9a1, HAIR = 0x5a3a28, CAP = 0x8e5b35, CAPd = 0x744629, CAPl = 0xa26b3e, STRAP = 0x4a3326, BR = 0xe0ac46,
    LENS = 0x8ad8ec, LENSl = 0xf2fdff, SC = 0xff8a2a, SCd = 0xe86a1c, PANTS = 0x6e4c35, BOOT = 0x4a3326, K = 0x2b1e1a, W = 0xffffff,
    M = 0x7a2e22, CH = 0xf5a089, WOOD = 0xb07a42, WOODd = 0x8a5a2e, EMB = 0xffa63a;
  // feet + legs
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB);
  V.box(-4, -2, 1, 1, 2, 2, shade(BOOT, 1.25), B.legA); V.box(1, 3, 1, 1, 2, 2, shade(BOOT, 1.25), B.legB);
  V.box(-3, -2, 2, 3, -1, 0, SK, B.legA); V.box(1, 2, 2, 3, -1, 0, SK, B.legB);
  // body: shorts, belt, shirt
  V.box(-4, 3, 4, 9, -3, 2, (x, y, z) => y <= 5 ? PANTS : y === 6 ? STRAP : T, B.body);
  V.box(-1, 0, 6, 6, 3, 3, BR, B.body);
  // scarf + knot + tail
  V.box(-4, 3, 8, 9, -4, 3, (x, y, z) => ((x + z) & 1) && y === 8 ? SCd : SC, B.body);
  V.box(-2, -1, 7, 8, 4, 4, SC, B.body); V.box(-2, -2, 5, 6, 4, 4, SCd, B.body);
  V.box(-3, -2, 5, 8, -5, -5, (x, y) => y === 5 ? SCd : SC, B.extra);
  // satchel on the back
  V.box(0, 3, 4, 6, -5, -4, (x, y) => y === 6 ? CAPd : CAP, B.body); V.set(1, 5, -6, BR, B.body);
  // arms
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB;
    V.box(Math.min(f(-6), f(-5)), Math.max(f(-6), f(-5)), 8, 9, -1, 0, T, arm);
    V.box(Math.min(f(-6), f(-5)), Math.max(f(-6), f(-5)), 6, 7, -1, 0, SK, arm);
    V.box(Math.min(f(-7), f(-5)), Math.max(f(-7), f(-5)), 3, 5, -1, 1, SK, arm);
  });
  // head
  V.box(-6, 5, 10, 19, -6, 5, (x, y, z) => (z <= -2 && (x === -6 || x === 5) && y >= 12) || z === -6 && y >= 11 ? (hash3(x, y, z) < .2 ? 0x6b4632 : HAIR) : SK, B.head);
  V.paint('z', 5, -6, 17, [
    'HssssssssbsH',
    'HsbbssssbssH',
    'sskwsssskwss',
    'sskksssskkss',
    'srssssssssrs',
    'sssmtkttmsss',
    'ssssmmmmssss',
  ], { H: HAIR, s: SK, b: 0x5a3a28, k: K, w: W, r: CH, m: M, t: W }, B.head);
  V.box(-1, 0, 13, 13, 6, 6, shade(SK, .97), B.head); // nose
  if (!o.plain) {
    // aviator cap
    V.box(-7, 6, 18, 20, -7, 6, (x, y, z) => (x === -1 || x === 0) ? CAPd : y === 18 ? CAPd : hash3(x, y, z) < .16 ? CAPl : CAP, B.head);
    V.box(-6, 5, 21, 21, -6, 5, (x, y, z) => (x === -1 || x === 0) ? CAPd : hash3(x, y, z) < .16 ? CAPl : CAP, B.head);
    V.box(-7, -7, 14, 17, -3, 1, (x, y) => y === 14 ? CAPd : CAP, B.head); V.box(6, 6, 14, 17, -3, 1, (x, y) => y === 14 ? CAPd : CAP, B.head);
    // goggle strap
    V.tint(-7, 6, 20, 20, -7, 6, (x, y, z) => (x === -7 || x === 6 || z === -7) ? STRAP : undefined);
    // goggles pushed up on the cap
    for (const x0 of [-5, 1]) {
      for (let x = x0; x < x0 + 4; x++) for (let y = 17; y <= 20; y++) {
        const ex = x === x0 || x === x0 + 3, ey = y === 17 || y === 20;
        if (ex && ey) continue;
        const inner = !ex && !ey;
        V.set(x, y, 7, inner ? ((x === x0 + 2 && y === 19) ? LENSl : LENS) : BR, B.head, GL);
        if (!inner) V.set(x, y, 6, BR, B.head);
      }
    }
    V.box(-1, 0, 19, 19, 7, 7, BR, B.head); V.box(-2, 1, 19, 19, 6, 6, BR, B.head);
  } else {
    V.box(-6, 5, 18, 19, -6, 5, (x, y, z) => (z >= 4 && y === 18) ? SK : HAIR, B.head);
  }
  // ember pellet (prop, right hand) and slingshot (prop2, left hand)
  V.set(-6, 4, 2, EMB, B.prop, E3); V.set(-6, 5, 2, 0xffd27a, B.prop, E3);
  V.box(5, 5, 3, 4, 2, 4, (x, y, z) => V.has(x, y, z) ? undefined : WOOD, B.prop2);
  V.box(2, 8, 4, 4, 5, 5, WOOD, B.prop2); V.box(3, 7, 3, 3, 5, 5, WOODd, B.prop2);
  V.box(2, 2, 4, 4, 6, 9, (x, y, z) => z === 9 ? WOODd : WOOD, B.prop2); V.box(8, 8, 4, 4, 6, 9, (x, y, z) => z === 9 ? WOODd : WOOD, B.prop2);
  V.box(3, 7, 4, 4, 9, 9, (x) => x >= 4 && x <= 6 ? 0x7a4a2a : 0x3a2a24, B.prop2);
  return { pal: [SK, CAP, SC, T, BR, PANTS] };
}


function buildBastion(V, T, o = {}) {
  const wood = !!o.wood;
  const ST = wood ? 0xb47c46 : 0xaaa49b, STd = wood ? 0x8e5e33 : 0x8a847b, STl = wood ? 0xc99460 : 0xc6c0b6,
    BR = wood ? 0x5d6168 : 0xd8a64a, BRd = wood ? 0x494c52 : 0xb0832f, BRl = wood ? 0x8a8f97 : 0xf0c56a,
    IV = 0xf2e8cf, IVd = 0xd5c095, IVt = 0xbfa06d, VIS = wood ? 0x7af0c4 : 0xffb54a, VISc = wood ? 0xd8fff0 : 0xffe6a8,
    MAIL = wood ? 0x6e4a2c : 0x77726c, BL = wood ? 0xd6a56a : 0xe6eaf0, BLd = wood ? 0xa77845 : 0xb6bcc6,
    SHF = wood ? 0xbf8a52 : 0xd09a4f, SHFd = wood ? 0x98663a : 0xb98440, MOSS = 0x7db347, MOSSd = 0x5f9636, LEAF = 0x8fd055, BARK = 0x6e4a2c;
  const grain = (x, y, z, base) => { if (!wood) return hash3(x, y, z) < .08 ? STl : base; const g = hash3(x * 3, 7, z * 5); return g < .18 ? STd : g > .9 ? STl : base; };
  // feet + legs
  V.box(-4, -2, 0, 1, -1, 2, (x, y, z) => z === 2 ? STd : ST, B.legA); V.box(1, 3, 0, 1, -1, 2, (x, y, z) => z === 2 ? STd : ST, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, MAIL, B.legA); V.box(1, 2, 2, 3, -1, 0, MAIL, B.legB);
  // torso
  V.box(-5, 4, 4, 9, -3, 2, (x, y, z) => y === 4 ? BRd : y === 9 ? STd : grain(x, y, z, ST), B.body);
  V.box(-2, 1, 2, 8, 3, 3, (x, y) => y === 2 ? shade(T, .82) : T, B.body); // tabard
  V.box(-1, 0, 6, 7, 4, 4, wood ? LEAF : BRl, B.body);
  V.box(-4, 3, 3, 9, -4, -4, (x, y) => y === 3 ? shade(T, .8) : (wood && y === 9 ? LEAF : T), B.extra); // cape
  // arms + pauldrons
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB, X = (a, b) => [Math.min(f(a), f(b)), Math.max(f(a), f(b))];
    let [a0, a1] = X(-8, -6);
    V.box(a0, a1, 8, 10, -2, 2, (x, y, z) => (y === 10 && (x === a0 && s < 0 || x === a1 && s > 0) && Math.abs(z + .0) >= 2) ? undefined : y === 8 ? BR : (wood && y === 10 ? (hash3(x, y, z) < .5 ? MOSS : MOSSd) : ST), arm);
    [a0, a1] = X(-7, -6); V.box(a0, a1, 5, 7, -1, 0, MAIL, arm);
    [a0, a1] = X(-8, -6); V.box(a0, a1, 2, 4, -1, 1, (x, y) => y === 4 ? STd : ST, arm);
  });
  // helm
  V.box(-6, 5, 10, 20, -6, 5, (x, y, z) => (y <= 11 ? (wood ? BR : BR) : grain(x, y, z, ST)), B.head);
  V.box(-5, 4, 21, 21, -5, 4, (x, y, z) => {
    if (!wood) return hash3(x, y, z) < .1 ? STl : ST;
    const r = Math.max(Math.abs(x + .5), Math.abs(z + .5)); return (Math.floor(r) & 1) ? 0x9a6638 : STl;
  }, B.head);
  if (wood) { // tree rings on the helm top need the full top to read
    V.box(-6, 5, 21, 21, -6, 5, (x, y, z) => { const r = Math.max(Math.abs(x + .5), Math.abs(z + .5)); return (x === -6 || x === 5 || z === -6 || z === 5) && hash3(x, 1, z) < .6 ? (hash3(x, 2, z) < .5 ? MOSS : MOSSd) : ((Math.floor(r) & 1) ? 0x9a6638 : STl); }, B.head);
    V.tint(-6, 5, 20, 20, -6, 5, (x, y, z) => (x === -6 || x === 5 || z === -6 || z === 5) && hash3(x, 3, z) < .35 ? MOSS : undefined);
  } else {
    V.box(-1, 0, 22, 22, -4, 4, BR, B.head); // crest ridge
  }
  // face plate: slits, nose guard, breathing holes, rivets
  V.paint('z', 5, -6, 17, [
    'SddddSSddddS',
    'S____SS____S',
    'S____SS____S',
    'SSSSSSSSSSSS',
    'SSdSdSSdSdSS',
    'SSdSdSSdSdSS',
  ], { S: ST, d: STd, _: null }, B.head);
  V.box(-5, -2, 15, 16, 4, 4, (x) => x === -2 ? VISc : VIS, B.head, E3); V.box(1, 4, 15, 16, 4, 4, (x) => x === 1 ? VISc : VIS, B.head, E3);
  V.box(-1, 0, 12, 19, 6, 6, (x, y) => y === 19 ? STd : (wood ? STl : STl), B.head);
  for (const [x, y] of [[-5, 19], [4, 19], [-5, 12], [4, 12]]) V.set(x, y, 6, BRl, B.head);
  V.tint(-6, 5, 19, 19, -6, 5, (x, y, z) => (x === -6 || x === 5) && (z === -3 || z === 2) ? BRl : undefined);
  if (wood) {
    // antlers with leaves
    sym(V, (s, f) => {
      const c = (x, y, z, col) => V.set(f(x), y, z, col, B.head);
      for (let y = 16; y <= 17; y++) for (let z = -1; z <= 0; z++) c(-7, y, z, BARK);
      for (let y = 17; y <= 18; y++) for (let z = -1; z <= 0; z++) c(-8, y, z, BARK);
      for (let y = 18; y <= 25; y++) c(-9, y, 0, BARK), c(-9, y, -1, y > 23 ? undefined : BARK);
      c(-10, 21, 0, BARK); c(-10, 22, 0, BARK); c(-10, 23, 0, BARK);
      c(-9, 23, 1, BARK); c(-9, 23, 2, BARK);
      c(-8, 26, 0, BARK);
      c(-10, 24, 0, LEAF); c(-10, 24, 1, MOSS); c(-8, 27, 0, LEAF); c(-7, 27, 0, MOSS); c(-9, 24, 3, LEAF); c(-9, 24, 2, MOSS);
    });
    // red mushroom on the helm
    V.box(3, 3, 22, 23, 2, 2, 0xfff1dd, B.head);
    V.box(2, 4, 24, 24, 1, 3, (x, y, z) => (x === 2 && z === 3) || (x === 4 && z === 1) ? 0xfff1dd : 0xe5483b, B.head, GL);
    V.set(3, 25, 2, 0xe5483b, B.head, GL);
  } else {
    // curved horns
    // a horn is swept along a curve: out from the helm, up, then curling in; thick at the root, thin at the tip
    const path = [[-6.5, 16.5, 0], [-8.6, 17.4, 0], [-10.2, 19.2, .3], [-10.9, 21.8, .6], [-10.4, 24.2, .9], [-9.2, 25.9, 1.2], [-8.2, 26.8, 1.4]];
    const pts = [];
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, a = path[i], b = path[i + 1]; pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), (i + t) / (path.length - 1)]); }
    sym(V, (s, f) => {
      for (const [px, py, pz, t] of pts) {
        const r = lerp(2.3, .75, Math.pow(t, .9));
        for (let x = Math.floor(px - r); x <= Math.ceil(px + r); x++) for (let y = Math.floor(py - r); y <= Math.ceil(py + r); y++) for (let z = Math.floor(pz - .5 - r); z <= Math.ceil(pz - .5 + r); z++) {
          if (Math.hypot(x + .5 - px, y + .5 - py, z + .5 - (pz - .5)) > r) continue;
          if (x >= -6) continue;
          const col = t > .82 ? IVt : (Math.abs(t - .2) < .05 || Math.abs(t - .5) < .045) ? IVd : IV;
          if (!V.has(f(x), y, z) || col !== IV) V.set(f(x), y, z, col, B.head, GL);
        }
      }
    });
  }
  // shield (prop2, left hand) : tower shield with a notch (bouche) under the chin, so the head stays whole
  // and the shield top never pushes into the face when the arm moves
  const top = x => x <= 5 ? 8 : 12;
  for (let x = 2; x <= 9; x++) for (let y = 0; y <= top(x); y++) {
    const rim = x === 2 || x === 9 || y === 0 || y === top(x) || (x === 6 && y >= 8);
    V.set(x, y, 4, wood ? 0x7a5230 : 0x6b4a33, B.prop2);
    let c;
    if (rim) c = wood ? BR : ST;
    else if (wood) c = ((x & 1) ? SHF : SHFd);
    else c = hash3(x, y, 3) < .12 ? SHFd : SHF;
    V.set(x, y, 5, c, B.prop2, rim ? GL : 0);
  }
  V.box(5, 6, 3, 3, 2, 3, 0x5a3b28, B.prop2);
  if (wood) { for (let x = 2; x <= 9; x++) { V.set(x, 3, 5, BR, B.prop2, GL); if (x >= 6) V.set(x, 9, 5, BR, B.prop2, GL); } }
  V.paint('z', 6, 3, 8, wood ? [
    '..l..',
    '.lLl.',
    '.lLl.',
    '..L..',
  ] : [
    'i....i',
    'i....i',
    '.i..i.',
    '..ii..',
  ], { i: [IV, GL], l: [LEAF, 0], L: [MOSSd, 0] }, B.prop2);
  for (const [x, y] of [[3, 1], [8, 1], [8, 11]]) V.set(x, y, 6, BRl, B.prop2, GL);
  if (!wood) V.box(5, 6, 4, 5, 6, 6, BRl, B.prop2, GL);
  // sword (prop, right hand)
  V.box(-9, -4, 3, 3, 2, 2, wood ? BARK : BR, B.prop, GL);
  V.box(-7, -6, 3, 4, 3, 11, (x, y, z) => y === 4 ? BL : BLd, B.prop, GL);
  V.box(-7, -6, 3, 3, 12, 12, BLd, B.prop, GL);
  V.box(-7, -6, 3, 4, -2, -2, wood ? BARK : BR, B.prop);
  if (wood) { V.set(-8, 4, 3, LEAF, B.prop); V.set(-8, 5, 4, MOSS, B.prop); }
  return { pal: wood ? [ST, STd, MOSS, T, VIS, BARK] : [ST, IV, BR, T, VIS, STd] };
}


function buildJuggler(V, T, o = {}) {
  const P1 = 0x8a5be0, P2 = 0x6a3fc0, N1 = 0x2f2b47, N2 = 0x232036, G = 0xf3c14e, Gd = 0xc9962e, MK = 0xf6f3fa, MKd = 0xddd6ea,
    SK = 0xf0d4c4, EYE = 0xc89bff, EYEc = 0xf6ecff, MO = 0x4a2a3a, GLV = 0xffffff, BLADE = 0xcfcae6, BLADEl = 0xf4f0ff;
  const split = (x, a, b) => x < 0 ? a : b;
  // pointy shoes + legs
  V.box(-4, -2, 0, 1, -1, 2, N2, B.legA); V.box(1, 3, 0, 1, -1, 2, P2, B.legB);
  V.set(-3, 0, 3, N2, B.legA); V.set(-3, 1, 3, G, B.legA, GL); V.set(2, 0, 3, P2, B.legB); V.set(2, 1, 3, G, B.legB, GL);
  V.box(-3, -2, 2, 3, -1, 0, P1, B.legA); V.box(1, 2, 2, 3, -1, 0, N1, B.legB);
  // tunic with diamond, team sash
  V.box(-4, 3, 4, 8, -3, 2, (x, y, z) => y === 4 ? T : split(x, P1, N1), B.body);
  V.paint('z', 2, -2, 8, ['.GG.', 'GGGG', '.GG.'], { G: [G, GL] }, B.body);
  V.set(-1, 4, 3, G, B.body, GL); V.set(0, 4, 3, G, B.body, GL);
  // ruff collar
  V.box(-5, 4, 9, 9, -4, 3, (x, y, z) => ((x + z) & 1) ? G : split(x, P1, N1), B.body);
  V.box(-6, 5, 10, 10, -5, 4, (x, y, z) => { const edge = x === -6 || x === 5 || z === -5 || z === 4; if (!edge) return split(x, P2, N2); return ((x + z) & 1) ? undefined : split(x, P1, N1); }, B.body);
  // arms: sleeves crossed colours, white gloves
  V.box(-6, -5, 6, 9, -1, 0, N1, B.armA); V.box(-7, -5, 3, 5, -1, 1, GLV, B.armA);
  V.box(4, 5, 6, 9, -1, 0, P1, B.armB); V.box(4, 6, 3, 5, -1, 1, GLV, B.armB);
  // hood (lower than a helmet so the face reads)
  V.box(-7, 6, 11, 19, -7, 6, (x, y, z) => split(x, P1, N1), B.head);
  V.box(-6, 5, 20, 20, -6, 5, (x, y, z) => split(x, P1, N1), B.head);
  V.box(-5, 4, 12, 18, 6, 6, null, B.head);
  V.box(-6, 5, 11, 19, 6, 6, (x, y) => (x === -6 || x === 5 || y === 19 || y === 11) ? split(x, P2, N2) : undefined, B.head);
  V.box(-5, 4, 12, 18, 5, 5, SK, B.head);
  V.set(-1, 19, 7, G, B.head, GL); V.set(0, 19, 7, G, B.head, GL); V.set(-1, 20, 6, G, B.head, GL); V.set(0, 20, 6, G, B.head, GL);
  // porcelain half mask (protruding) with glowing eyes behind it
  V.paint('z', 6, -5, 18, [
    '.MMMMMMMM.',
    'MMMMMMMMMM',
    'MM__MM__MM',
    'MM__MM__MM',
    '.dMMMMMMd.',
    '....MM....',
  ], { M: [MK, GL], d: [MKd, GL], _: null }, B.head);
  V.set(2, 14, 6, P1, B.head); V.set(2, 13, 6, P2, B.head);
  V.box(-3, -2, 15, 16, 5, 5, (x, y) => (x === -2 && y === 16) ? EYEc : EYE, B.head, E3);
  V.box(1, 2, 15, 16, 5, 5, (x, y) => (x === 2 && y === 16) ? EYEc : EYE, B.head, E3);
  V.paint('z', 5, -5, 13, ['......m...', '...mmmm...'], { m: MO }, B.head);
  // two big floppy hood points with gold bells
  sym(V, (s, f) => {
    const col = s < 0 ? P1 : N1, col2 = s < 0 ? P2 : N2;
    const c = (x, y, z, cc, fl) => V.set(f(x), y, z, cc, B.head, fl);
    for (let x = -6; x <= -1; x++) for (let z = -3; z <= 2; z++) c(x, 21, z, col);
    for (let x = -7; x <= -3; x++) for (let z = -3; z <= 1; z++) c(x, 22, z, col);
    for (let x = -8; x <= -5; x++) for (let z = -2; z <= 1; z++) c(x, 23, z, col2);
    for (let x = -9; x <= -7; x++) for (let z = -2; z <= 0; z++) c(x, 24, z, col);
    for (let y = 22; y <= 24; y++) for (let z = -2; z <= 0; z++) c(-10, y, z, y === 22 ? col2 : col);
    for (let y = 20; y <= 21; y++) for (let z = -1; z <= 0; z++) c(-10, y, z, col2);
    for (let x = -11; x <= -9; x++) for (let y = 17; y <= 19; y++) for (let z = -2; z <= 0; z++) c(x, y, z, y === 17 ? Gd : (x === -10 && y === 18 && z === 0 ? 0x6b4a10 : G), GL);
  });
  // three daggers, each built around its own far-away pivot (bones d1..d3 move them)
  for (let k = 0; k < 3; k++) {
    const X = 40 + k * 10, part = B.d1 + k;
    V.box(X, X, 1, 5, 0, 0, (x, y) => y >= 4 ? BLADEl : BLADE, part, GL);
    V.set(X, 6, 0, 0xe9dcff, part, E2);
    V.box(X - 1, X + 1, 0, 0, 0, 0, G, part, GL);
    V.box(X, X, -2, -1, 0, 0, P2, part); V.set(X, -3, 0, G, part, GL);
  }
  return { pal: [P1, N1, G, MK, T, EYE] };
}


function buildLeaper(V, T, o = {}) {
  const SK = 0xc98a5d, HELM = 0x6e5ad8, HELMd = 0x5644b4, HELMl = 0x8a79ec, GOLD = 0xf6c945, GOLDd = 0xcf9f2b, WG = 0xffffff, WGb = 0xdfe7f5, WGc = 0xbccbe6,
    TUN = 0xf6c445, TUNd = 0xd9a52f, PANTS = 0x40366f, BOOT = 0x5b3d2c, K = 0x24160f, W = 0xffffff, M = 0x6b2a20, BRW = 0x3a2418, HAIR = 0x2f1d14,
    HAM = 0x45465e, HAMd = 0x34354a, HAMl = 0x5d5f7c, BOLT = 0xffe14a, WOOD = 0x8a5a35, GLOVE = 0x7a4e33;
  V.box(-4, -2, 0, 1, -1, 2, BOOT, B.legA); V.box(1, 3, 0, 1, -1, 2, BOOT, B.legB);
  V.box(-4, -2, 1, 1, 2, 2, GOLD, B.legA, GL); V.box(1, 3, 1, 1, 2, 2, GOLD, B.legB, GL);
  V.box(-3, -2, 2, 3, -1, 0, PANTS, B.legA); V.box(1, 2, 2, 3, -1, 0, PANTS, B.legB);
  V.box(-4, 3, 4, 9, -3, 2, (x, y) => y === 4 ? PANTS : y === 5 ? T : (y === 6 ? TUNd : TUN), B.body);
  V.paint('z', 2, -2, 9, ['..V.', '.VV.', '.VV.', '.V..'], { V: HELM }, B.body);
  // arms
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB, X = (a, b) => [Math.min(f(a), f(b)), Math.max(f(a), f(b))];
    let [a0, a1] = X(-7, -5); V.box(a0, a1, 8, 10, -1, 1, (x, y) => y === 8 ? GOLDd : HELM, arm, GL);
    [a0, a1] = X(-6, -5); V.box(a0, a1, 6, 7, -1, 0, SK, arm);
    [a0, a1] = X(-7, -5); V.box(a0, a1, 3, 5, -1, 1, GLOVE, arm);
  });
  // head
  V.box(-6, 5, 10, 20, -6, 5, SK, B.head);
  V.paint('z', 5, -6, 17, [
    'sbbbssssbbbs',
    'ssssbssbssss',
    'ssskwsskwsss',
    'ssskksskksss',
    'ssssssssssss',
    'sssmttttmsss',
    'ssssmmmmssss',
  ], { s: SK, b: BRW, k: K, w: W, m: M, t: W }, B.head);
  V.box(-1, 0, 13, 14, 6, 6, shade(SK, .96), B.head);
  // winged helmet
  V.box(-7, 6, 18, 21, -7, 6, (x, y, z) => y === 18 ? GOLDd : (hash3(x, y, z) < .1 ? HELMl : HELM), B.head, GL);
  V.box(-6, 5, 22, 22, -6, 5, (x, y, z) => hash3(x, y, z) < .12 ? HELMl : HELM, B.head, GL);
  V.box(-1, 0, 23, 23, -5, 3, GOLD, B.head, GL);
  V.paint('z', 6, -7, 21, [
    '.......BB.....',
    '......BBB.....',
    '.....BB.......',
  ], { B: [BOLT, E1] }, B.head);
  V.box(-7, -7, 13, 17, -3, 2, (x, y) => y === 13 ? GOLDd : HELMd, B.head, GL); V.box(6, 6, 13, 17, -3, 2, (x, y) => y === 13 ? GOLDd : HELMd, B.head, GL);
  sym(V, (s, f) => {
    const c = (x, y, z) => { const stripe = ((y - z) % 3 + 3) % 3 === 0; V.set(f(x), y, z, x <= -10 && y >= 25 ? WGc : stripe ? WGb : WG, B.head); };
    for (let y = 17; y <= 21; y++) for (let z = -3; z <= 1; z++) c(-8, y, z);
    for (let y = 18; y <= 23; y++) for (let z = -4; z <= 0; z++) if (!(y === 23 && z === 0)) c(-9, y, z);
    for (let y = 21; y <= 26; y++) for (let z = -5; z <= -1; z++) if (!(y >= 25 && z === -1)) c(-10, y, z);
  });
  // braid (d2, hung from the head) hanging at the back
  V.box(-1, 0, 11, 17, -7, -7, (x, y) => y === 13 ? GOLD : HAIR, B.d2);
  V.box(-1, 0, 10, 10, -7, -7, HAIR, B.d2);
  // thunder hammer (extra, child of the empty prop bone), handle forward from the right hand in rest pose.
  // prop = sideways lean around the grip, extra = raise: the hammer can lean away from the head (hooks below)
  V.box(-7, -6, 4, 4, -3, 9, (x, y, z) => V.has(x, y, z) ? undefined : z === 6 || z === -3 ? GOLDd : WOOD, B.extra);
  for (let x = -9; x <= -4; x++) for (let y = 1; y <= 7; y++) for (let z = 10; z <= 13; z++) {
    const cap = y === 1 || y === 7;
    let c = cap ? GOLD : HAM, f = cap ? GL : GL;
    const onSide = x === -9 || x === -4 || z === 10 || z === 13;
    const along = (x === -9 || x === -4) ? z : x; // coordinate along the face
    const zig = [0, 1, 0, -1][((along % 4) + 4) % 4];
    if (!cap && onSide && y === 4 + zig) { c = BOLT; f = E3; }
    else if (!cap && (y === 2 || y === 6)) c = HAMd;
    V.set(x, y, z, c, B.extra, f);
  }
  return { pal: [HELM, WG, TUN, T, HAM, BOLT] };
}


function buildLamp(V, T, o = {}) {
  const SK = 0xf3cdb4, NOSE = 0xec8f80, HW = 0xf5f2ea, HWd = 0xd9d3c7, CAP = 0x667361, CAPd = 0x515c4d, CAPl = 0x7b886f, GLS = 0xd8f1ff,
    BRS = 0xdaa646, BRSd = 0xb17f2d, COAT = 0x41407e, COATd = 0x333268, COATl = 0x54539a, GLOVE = 0xf1e8d8, BOOT = 0x3a2c28, POLE = 0x6b4a33, K = 0x2a1d1a,
    BALL = 0xfff4c2, BALLv = 0xc8b4ff;
  // shoes peeking out of the coat
  V.box(-4, -2, 0, 1, 4, 6, BOOT, B.legA); V.box(1, 3, 0, 1, 4, 6, BOOT, B.legB);
  // long coat (body): flared skirt, buttons, team scarf
  V.box(-5, 4, 2, 9, -4, 3, (x, y, z) => (x === -1 || x === 0) && z === 3 ? COATd : (hash3(x, y, z) < .06 ? COATl : COAT), B.body);
  V.box(-6, 5, 0, 1, -5, 4, (x, y, z) => y === 0 ? COATd : COAT, B.body);
  for (const y of [3, 5, 7]) { V.set(-2, y, 4, BRS, B.body, GL); V.set(1, y, 4, BRS, B.body, GL); }
  V.box(-5, 4, 9, 10, -5, 4, (x, y, z) => y === 9 && ((x + z) & 1) ? shade(T, .85) : T, B.body);
  V.box(2, 3, 6, 8, 5, 5, T, B.body);
  // arms (sleeves, white gloves)
  sym(V, (s, f) => {
    const arm = s < 0 ? B.armA : B.armB, X = (a, b) => [Math.min(f(a), f(b)), Math.max(f(a), f(b))];
    let [a0, a1] = X(-7, -6); V.box(a0, a1, 5, 9, -1, 0, (x, y) => y === 5 ? COATl : COAT, arm);
    [a0, a1] = X(-8, -6); V.box(a0, a1, 2, 4, -1, 1, GLOVE, arm);
  });
  // head
  V.box(-6, 5, 11, 20, -6, 5, (x, y, z) => ((x === -6 || x === 5) && z <= 1 && y >= 13 && y <= 18) || (z === -6 && y >= 12 && y <= 18) ? (hash3(x, y, z) < .3 ? HWd : HW) : SK, B.head);
  // face: brows, kind eyes, big nose, walrus moustache
  V.paint('z', 5, -6, 17, [
    'Hs........sH',
    'Hs........sH',
    'Hskk....kksH',
    'Hs........sH',
    'ssssssssssss',
    'ssssssssssss',
    'ssssssssssss',
  ], { H: HW, s: SK, k: K }, B.head);
  V.box(-5, -2, 18, 18, 6, 6, HW, B.head); V.box(1, 4, 18, 18, 6, 6, HW, B.head); // bushy brows
  for (const x0 of [-5, 1]) { // round spectacles
    for (let x = x0; x < x0 + 4; x++) for (let y = 14; y <= 17; y++) {
      const ex = x === x0 || x === x0 + 3, ey = y === 14 || y === 17;
      if (ex && ey) continue;
      if (ex || ey) V.set(x, y, 6, BRS, B.head, GL);
      else if (x === x0 + 2 && y === 16) V.set(x, y, 6, GLS, B.head, GL);
    }
  }
  V.box(-1, 0, 16, 16, 6, 6, BRS, B.head, GL);
  V.box(-1, 0, 13, 14, 6, 7, NOSE, B.head, GL);
  V.paint('z', 6, -6, 13, [
    '...hh..hh...',
    '.hhhhhhhhhh.',
    '.hhh....hhh.',
  ], { h: HW }, B.head);
  V.box(-3, 2, 12, 12, 7, 7, HW, B.head); V.box(-5, -4, 11, 11, 7, 7, HWd, B.head); V.box(3, 4, 11, 11, 7, 7, HWd, B.head);
  // flat cap
  const tweed = (x, y, z) => ((((x - z) % 4) + 4) % 4) < 2 ? CAP : CAPd;
  V.box(-7, 6, 19, 19, -7, 6, tweed, B.head);
  V.box(-6, 5, 19, 19, 7, 9, (x, y, z) => z === 9 ? CAPd : tweed(x, y, z), B.head);
  V.box(-7, 6, 20, 20, -7, 5, tweed, B.head);
  V.box(-6, 5, 21, 21, -6, 3, tweed, B.head);
  V.box(-1, 0, 22, 22, -2, -1, CAPl, B.head);
  // lantern pole (prop, upright in rest pose, through the right fist)
  V.box(-8, -8, 0, 26, 0, 0, (x, y, z) => V.has(x, y, z) ? undefined : y === 0 || y === 10 || y === 26 ? BRS : POLE, B.prop);
  V.box(-11, -9, 26, 26, 0, 0, BRS, B.prop, GL);
  // lantern (extra, child of the pole)
  const LX0 = -13, LX1 = -10;
  for (let x = LX0; x <= LX1; x++) for (let y = 19; y <= 23; y++) for (let z = -2; z <= 1; z++) {
    const ex = x === LX0 || x === LX1, ey = y === 19 || y === 23, ez = z === -2 || z === 1;
    if ((ex + ey + ez) >= 2) V.set(x, y, z, BRS, B.extra, GL);
  }
  V.box(-12, -11, 24, 24, -1, 0, BRSd, B.extra, GL); V.box(-12, -11, 25, 25, -1, 0, BRS, B.extra, GL);
  V.box(-12, -11, 18, 18, -1, 0, BRSd, B.extra, GL);
  V.box(-12, -11, 20, 22, -1, 0, (x, y, z) => (y === 21 && z === 0 && x === -11) ? 0xffffff : (hash3(x, y, z) < .35 ? BALLv : BALL), B.extra, E3);
  return { pal: [COAT, HW, CAP, T, BRS, BALL] };
}


function buildImp(V, T, o = {}) {
  const Y = 0xffd45c, O1 = 0xffa040, O2 = 0xff7d34, R1 = 0xec4e30, R2 = 0xc93a2b, CH = 0x3b2a30, K = 0x2a1416, W = 0xffffff, BL = 0xffe27a,
    FY = 0xfff4b0, FO = 0xffb43c, FR = 0xff6a2a;
  const ramp = [R2, R1, O2, O1, Y];
  const bayer = [[0, .5], [.75, .25]];
  V.box(-4, -2, 0, 1, -1, 1, CH, B.legA); V.box(1, 3, 0, 1, -1, 1, CH, B.legB);
  V.box(-3, -2, 2, 3, -1, 0, R2, B.legA); V.box(1, 2, 2, 3, -1, 0, R2, B.legB);
  // body-head cube with dithered fire gradient
  V.box(-6, 5, 4, 15, -6, 5, (x, y, z) => {
    if ((x === -6 || x === 5) && (z === -6 || z === 5) && (y === 15 || y === 4)) return undefined;
    const t = (y - 4 + bayer[(x + z) & 1][y & 1] * 1.6) / 12.6; return ramp[clamp(Math.floor(t * 5), 0, 4)];
  }, B.body, E1 | GL);
  V.paint('z', 5, -6, 13, [
    '..d......d..',
    '...d....d...',
    '..kw....kw..',
    '..kk....kk..',
    '..kk....kk..',
    '.c........c.',
    '..k......k..',
    '...kwkkwk...',
    '....kkkk....',
  ], { d: [R2, 0], k: [K, 0], w: [W, 0], c: [BL, E1] }, B.body);
  // little horns
  sym(V, (s, f) => {
    const c = (x, y, z) => V.set(f(x), y, z, CH, B.body, GL);
    for (const z of [-1, 0]) { c(-5, 16, z); c(-4, 16, z); c(-6, 17, z); c(-5, 17, z); c(-6, 18, z); }
  });
  // tail
  V.box(-1, 0, 5, 6, -7, -7, R2, B.body); V.box(-1, 0, 6, 7, -8, -8, FO, B.body, E3);
  // flame crest (extra)
  const fl = (x0, x1, y, z0, z1) => V.box(x0, x1, y, y, z0, z1, (x, yy, z) => {
    const core = Math.abs(x + .5) <= 1.2 && Math.abs(z + .5) <= 1.2;
    return yy >= 21 ? FR : core ? FY : (yy >= 19 ? FO : (hash3(x, yy, z) < .5 ? FO : FR));
  }, B.extra, E3);
  fl(-3, 2, 16, -3, 2); fl(-3, 2, 17, -2, 1); fl(-2, 1, 18, -2, 1); fl(-2, 1, 19, -2, 0); fl(-1, 0, 20, -2, 0); fl(-1, 0, 21, -3, -1); V.set(0, 22, -2, FR, B.extra, E3);
  V.set(-3, 18, 0, FO, B.extra, E3); V.set(2, 18, -1, FO, B.extra, E3);
  // stubby arms
  V.box(-8, -7, 6, 8, -1, 1, (x, y) => y === 6 ? O2 : O1, B.armA, E1 | GL); V.box(6, 7, 6, 8, -1, 1, (x, y) => y === 6 ? O2 : O1, B.armB, E1 | GL);
  // fireball (prop) above the right paw
  for (let x = -10; x <= -8; x++) for (let y = 9; y <= 11; y++) for (let z = -1; z <= 1; z++) {
    const c = (x === -9) + (y === 10) + (z === 0);
    if (c === 0) continue;
    V.set(x, y, z, c === 3 ? FY : c === 2 ? FO : FR, B.prop, E3);
  }
  V.set(-9, 12, 0, FO, B.prop, E3); V.set(-9, 8, 0, FR, B.prop, E3); V.set(-11, 10, 0, FR, B.prop, E3);
  return { pal: [O1, R1, Y, T, CH, FY] };
}



// ---------------------------------------------------------------- definitions
const P_STD = { legA: [-2, 4, 0], legB: [2, 4, 0], body: [0, 4, 0], head: [0, 10, 0] };
const BASTION_PIV = Object.assign({}, P_STD, { armA: [-6, 9, 0], armB: [6, 9, 0], prop: [-6.5, 3.5, 0.5], prop2: [6.5, 3.5, 0.5], extra: [0, 9.5, -3.5] });
const BASTION_IDLE = { breathe: .65, pose: { armA: { rx: -.26 }, prop: { rx: -.55 }, armB: { rx: -.06 } } };
// Bastion hooks: the sword arm swings out past the helmet edge, the tower shield stays upright (it no longer
// flips up into the face with the arm during the bash) and the kit's spreads/rolls are undone on the shield.
const BASTION_TUNE = { sp: .45, keep: .9, glance: .4, da: .55, dp: .9 };
const BASTION_HOOKS = {
  idle(J, t, A) { A.b0 = J.armB.rx; },
  fidget(J, p, A, kind) {
    const k = Math.sin(p * Math.PI);
    if (kind === 'twirl') { J.prop2.rz += .25 * Math.sin(p * VOX.kit.TAU * 2) * k; J.armA.rx += .22 * k; } // no shield roll, sword stays low
    if (kind === 'glance') J.head.ry *= BASTION_TUNE.glance;                           // a shorter look past the shield
  },
  hop(J, p) {                               // a smaller arm spread: the wide pauldrons stay under the helm edge, shield upright
    if (p > .2 && p < .8) { const s = Math.sin((p - .2) / .6 * Math.PI); J.armA.rz += .35 * s; J.armB.rz -= .35 * s; J.prop2.rz -= .15 * s; }
  },
  attack(J, p) {                            // swing: the raised arm passes outside the helmet
    const { seg, eOut, eIn, eInOut } = VOX.kit, w = eOut(seg(p, 0, .38)), s = eIn(seg(p, .38, .5)), r = eInOut(seg(p, .5, 1));
    const k = w * (1 - s) * (1 - r);
    J.armA.rz -= BASTION_TUNE.sp * w * (1 - .6 * s) * (1 - r);
    J.armA.rx += BASTION_TUNE.da * k; J.prop.rx += BASTION_TUNE.dp * k;   // sword up in front of the horn, not back through it
  },
  super(J, p, A) { J.prop2.rx -= Math.min(0, J.armB.rx - (A.b0 ?? -.24)) * BASTION_TUNE.keep; },  // bash: shove the shield flat-on, upright
};

// Slingshot Scamp aims at arm's length: the fork sits in front of the face instead of through it, and the
// drawing hand anchors at the cheek from outside rather than inside the jaw.
const SCAMP_TUNE = { push: 3.5, low: .3, draw: .5, out: .35 };
function scampAim(J, p) {
  const { seg, eOut, eInOut } = VOX.kit, C = SCAMP_TUNE, aim = eOut(seg(p, 0, .15)) * (1 - eInOut(seg(p, .9, 1)));
  J.prop2.ty -= C.push * aim; J.armB.rx += C.low * aim;
  J.armA.tz *= C.draw; J.armA.rz -= C.out * aim;
}
VOX.define('slingshot_scamp', {
  name: 'Slingshot Scamp', cls: 'ranger', element: 'fire', height: 23,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 4, 0.5], prop2: [5.5, 4.5, 0.5], extra: [-2.5, 9, -4.5] }),
  parents: { extra: 'body' },
  build: (V, K, T) => buildScamp(V, T),
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xf7c9a1 },
  idle: { pose: { armB: { rx: -.28, rz: .24 }, prop2: { rx: -.7, rz: -.4, ty: -1 }, armA: { rx: -.23 }, extra: { rx: .18 } } },
  attack: { style: 'shoot', projectile: 'pebble', ammo: 'prop' },
  super: { style: 'triple' }, tune: SCAMP_TUNE,
  hooks: { attack: scampAim, super: scampAim },
  glows: [{ bone: 'prop', at: [-5.5, 5, 2.5], r: .09, color: 0xff8c26, a: .7 }],
  particles: [{ kind: 'spark', bone: 'prop', at: [-5.5, 5.5, 2.5], spread: [3, 3, 3], count: 3, chance: .55, colors: [0xffd27a, 0xffa63a], size: .5 }],
});

VOX.define('bastion', {
  name: 'Bastion the Ironhorn', cls: 'tank', element: 'stone', height: 27, scale: 1.08, hero: true,
  pivots: BASTION_PIV, parents: { extra: 'body' },
  build: (V, K, T) => buildBastion(V, T),
  eyes: { boxes: [[-5, -2, 15, 16, 4, 4], [1, 4, 15, 16, 4, 4]], lid: 0x2c2a30 },
  idle: BASTION_IDLE, hooks: BASTION_HOOKS, tune: BASTION_TUNE,
  attack: { style: 'swing' }, super: { style: 'bash' },
  glows: [{ bone: 'head', at: [-3, 15.5, 5], r: .16, color: [1, .62, .2], a: .55 }, { bone: 'head', at: [3, 15.5, 5], r: .16, color: [1, .62, .2], a: .55 }],
});

VOX.define('timberhorn_bastion', {
  name: 'Timberhorn Bastion', cls: 'tank', element: 'stone', height: 27, scale: 1.08, skinOf: 'bastion', rarity: 'epic',
  pivots: BASTION_PIV, parents: { extra: 'body' },
  build: (V, K, T) => buildBastion(V, T, { wood: true }),
  eyes: { boxes: [[-5, -2, 15, 16, 4, 4], [1, 4, 15, 16, 4, 4]], lid: 0x3a2a1c },
  idle: Object.assign({}, BASTION_IDLE, { fidgets: ['glance', 'shift'] }), hooks: BASTION_HOOKS, tune: BASTION_TUNE,
  attack: { style: 'swing' }, super: { style: 'bash', sparks: [0x9fe870, 0xd8ffb0, 0xffffff] },
  glows: [{ bone: 'head', at: [-3, 15.5, 5], r: .16, color: [.3, 1, .7], a: .5 }, { bone: 'head', at: [3, 15.5, 5], r: .16, color: [.3, 1, .7], a: .5 }],
  particles: [{ kind: 'rise', bone: 'head', at: [0, 24, 0], spread: [12, 2, 10], count: 3, rise: 8, speed: .6, colors: [0x8fd45a, 0x6fbf47], emissive: 0, size: .7 }],
});

const JUG = { za: 10, zb: 8, arm: -.55, sp: .6 };     // the juggling arc runs in front of the mask (z 9), the low pass in front of the ruff
function juggle(J, t, A) {
  for (let k = 0; k < 3; k++) {
    const ph = frac(t * .8 + k / 3); let x, y, z, rz;
    if (ph < .7) { const s = ph / .7; x = lerp(-6, 5, s); y = 6 + 21 * 4 * s * (1 - s); z = lerp(JUG.zb, JUG.za, Math.sin(Math.PI * s)); rz = -s * TAU * 1.5; }
    else { const s = (ph - .7) / .3; x = lerp(5, -6, s); y = 5 + 2 * Math.sin(Math.PI * s); z = JUG.zb; rz = 0; }
    const n = 'd' + (k + 1), b = J[n], pv = A.piv(n);
    b.tx = x - pv[0]; b.ty = y - pv[1]; b.tz = z - pv[2]; b.rz = rz;
    if (A.hide[k]) b.sx = b.sy = b.sz = 0;
  }
  const w = t * .8 * TAU * 3;
  J.armA.rx = JUG.arm + .22 * Math.sin(w); J.armB.rx = JUG.arm + .22 * Math.sin(w + Math.PI); J.armA.rz = -.12; J.armB.rz = .12;
}
function jugThrow(J, p, both) {            // throws swing out past the wide hood and ruff
  const { seg, eOut, eInOut } = VOX.kit, k = eOut(seg(p, 0, .2)) * (1 - eInOut(seg(p, .45, 1)));
  J.armA.rz -= JUG.sp * k; if (both) J.armB.rz += JUG.sp * k;
}
VOX.define('shadow_juggler', {
  name: 'Shadow Juggler', cls: 'ranger', element: 'shadow', height: 26, tune: JUG,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], d1: [40.5, 1.5, .5], d2: [50.5, 1.5, .5], d3: [60.5, 1.5, .5] }),
  build: (V, K, T) => buildJuggler(V, T),
  eyes: { boxes: [[-3, -2, 15, 16, 5, 5], [1, 2, 15, 16, 5, 5]], lid: 0x2a2440 },
  idle: { fidgets: ['glance', 'shift'] },
  attack: { style: 'throw', projectile: 'dagger', hides: true, flight: .32, arc: .12 },
  super: { style: 'volley' },
  glows: [{ bone: 'head', at: [-2, 16, 5.8], r: .09, color: [.7, .45, 1], a: .7 }, { bone: 'head', at: [2, 16, 5.8], r: .09, color: [.7, .45, 1], a: .7 }],
  hooks: {
    idle: juggle,
    attack(J, p) { jugThrow(J, p, false); },
    super(J, p) { jugThrow(J, p, true); },
    fx(t, A, part, glow) { for (let k = 0; k < 3; k++) if (!A.hide[k]) glow(A.at('d' + (k + 1), [40.5 + k * 10, 5.5, .5]), .05, [.6, .4, 1], .5); },
  },
});

// Storm Leaper's hammer lives on `extra` (parent: the empty `prop` bone at the same grip). prop.rz leans the
// raised hammer outward so its 6-wide head never sinks into the face; extra.rx is the raise, extra.rz a twirl.
const LEAP_RAISE = -1.1, LEAP_LEAN = .45;
function leaperHammer(J, raise) {           // move the kit's prop.rx (swing delta) onto the hammer, keep the lean
  J.extra.rx = raise + J.prop.rx; J.extra.ry = 0; J.extra.rz = 0; J.prop.rx = 0; J.prop.ry = 0; J.prop.rz = LEAP_LEAN;
}
const LEAP_SW = { a1: .6, r1: -3.4, wa: 3.33, wr: .8, sr: 1.15, k: .7, sp: .8, spB: .7, bLag: 0, s0: .47, s1: .53, sl0: .67, sl1: .73, keep: 0 };
// slam / leap: the hammer first drops back behind the head while the arm swings backwards, rides up as an
// extension of the arm and over the top (outside the helmet and wings), then chops down in front. Keyframes
// are [p, arm rx, hammer raise]; angles are unwrapped by 2 pi through the wind-up (same rotation, no jump).
// The sideways lean follows the raise (k * -sin raise) so the hammer head always tips away from the face.
function leaperSwing(J, p, lp, a0) {
  const { eInOut, lerp, TAU } = VOX.kit, C = LEAP_SW, R0 = LEAP_RAISE;
  const K = lp
    ? [[0, a0, R0], [.1, a0, R0], [.26, C.a1, C.r1], [.5, C.wa, C.wr - TAU], [.55, C.wa, C.wr - TAU], [.72, TAU - .65, C.sr - TAU], [.8, TAU - .65, C.sr - TAU], [1, a0 + TAU, R0 - TAU]]
    : [[0, a0, R0], [.18, C.a1, C.r1], [.42, C.wa, C.wr - TAU], [.52, TAU - .65, C.sr - TAU], [.6, TAU - .65, C.sr - TAU], [1, a0 + TAU, R0 - TAU]];
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const k0 = K[i], k1 = K[i + 1], u = eInOut(Math.min(1, Math.max(0, (p - k0[0]) / (k1[0] - k0[0]))));
  const ax = lerp(k0[1], k1[1], u), rr = lerp(k0[2], k1[2], u);
  J.armA.rx = ax; J.extra.rx = rr; J.extra.ry = J.extra.rz = 0;
  J.prop.rx = 0; J.prop.ry = 0; J.prop.rz = C.k * -Math.sin(rr);
  const st = lp ? [.1, .26, C.sl0, C.sl1] : [0, .14, C.s0, C.s1], ramp = (x, e0, e1) => Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  const out = eInOut(ramp(p, st[0], st[1])) * (1 - eInOut(ramp(p, st[2], st[3])) * (1 - C.keep)) * (1 - ramp(p, st[3], 1));
  J.armA.rz -= C.sp * out;                  // the raised fists pass outside the helmet and its wings
  J.armB.rz += C.spB * out * (C.bLag ? eInOut(ramp(p, st[0], st[1] + C.bLag)) : 1);
}
VOX.define('storm_leaper', {
  name: 'Storm Leaper', cls: 'fighter', element: 'storm', height: 27,
  pivots: Object.assign({}, P_STD, { armA: [-5, 9.5, 0], armB: [5, 9.5, 0], prop: [-6, 4.5, 0.5], extra: [-6, 4.5, 0.5], d2: [0, 17.5, -6.5] }),
  parents: { extra: 'prop', d2: 'head' },
  build: (V, K, T) => buildLeaper(V, T), tune: LEAP_SW,
  eyes: { boxes: [[-3, -2, 14, 15, 5, 5], [1, 2, 14, 15, 5, 5]], lid: 0xc98a5d },
  idle: { pose: { armA: { rx: -.18 }, d2: { rx: -.07 } }, bob: { d2: { rz: .12, rate: .95 } } },
  attack: { style: 'slam' }, super: { style: 'leap' },
  glows: [{ bone: 'extra', at: [-6, 4.5, 11.5], r: .2, color: [1, .85, .25], a: .35 }],
  particles: [{ kind: 'spark', bone: 'extra', at: [-6.5, 4, 11.5], spread: [9, 9, 6], count: 3, chance: .55, colors: [0xffe14a], size: .6 }],
  hooks: {
    idle(J, t, A) { leaperHammer(J, LEAP_RAISE); A.leapA0 = J.armA.rx; },
    fidget(J, p, A, kind) {
      if (kind === 'twirl') { const tw = .45 * Math.sin(p * Math.PI * 4) * Math.sin(p * Math.PI); J.prop.rz = LEAP_LEAN; J.extra.rx += tw * .8; } // rocks the hammer
    },
    attack(J, p, A) { leaperSwing(J, p, false, A.leapA0 ?? -.3); },
    super(J, p, A) { leaperSwing(J, p, true, A.leapA0 ?? -.3); },
    hop(J, p) { if (p > .2 && p < .8) J.prop.rz += .5 * Math.sin((p - .2) / .6 * Math.PI); }, // undo the kit's arm spread on the hammer
  },
});

VOX.define('lamplighter', {
  name: 'Lamplighter', cls: 'support', element: 'storm', height: 27,
  pivots: { legA: [-2.5, 1, 5], legB: [2.5, 1, 5], body: [0, 2, 0], head: [0, 11, 0], armA: [-6, 9.5, 0], armB: [6, 9.5, 0], prop: [-7, 3.5, 0.5], extra: [-11.5, 26, 0.5] },
  parents: { extra: 'prop', legA: 'fig', legB: 'fig' },
  build: (V, K, T) => buildLamp(V, T),
  eyes: { boxes: [[-4, -3, 15, 15, 5, 5], [2, 3, 15, 15, 5, 5]], lid: 0xf3cdb4 },
  idle: { pose: { armA: { rx: .06, rz: .04 }, head: { rx: .05 } }, bob: { extra: { rz: .1, rate: .84 } } },
  attack: { style: 'zap', from: { bone: 'extra', at: [-11, 21.5, 0] } },
  super: { style: 'heal' },
  glows: [{ bone: 'extra', at: [-11, 21.5, 0], r: .32, color: [1, .9, .55], a: .6, flicker: .24 }],
  particles: [{ kind: 'spark', bone: 'extra', at: [-11, 21.5, 0], spread: [6, 6, 5], count: 6, chance: .4, colors: [[.8, .72, 1], [1, .97, .8]], size: .75 }],
  hooks: {
    // the pole is 27 tall: rolling it (kit twirl) or letting the hop spread tip it would swing the lantern into the cap.
    // Twirl turns the pole about its own axis instead (the lantern swings round a little); hop keeps it upright.
    fidget(J, p, A, kind) {
      if (kind !== 'twirl') return;
      const k = Math.sin(p * Math.PI), w = Math.sin(p * VOX.kit.TAU * 2) * k;
      J.prop.rz -= .45 * w; J.prop.ry += .55 * w; J.armA.rx += .2 * k;
    },
    hop(J, p) { if (p > .2 && p < .8) J.prop.rz += .5 * Math.sin((p - .2) / .6 * Math.PI); },
  },
});

VOX.define('ember_imp', {
  name: 'Ember Imp', cls: 'caster', element: 'fire', height: 22,
  pivots: Object.assign({}, P_STD, { armA: [-6, 7.5, 0], armB: [6, 7.5, 0], prop: [-8.5, 10.5, 0.5], extra: [0, 16, 0] }),
  parents: { extra: 'body' },
  build: (V, K, T) => buildImp(V, T),
  eyes: { part: 'body', boxes: [[-4, -3, 9, 11, 5, 5], [2, 3, 9, 11, 5, 5]], lid: 0xff9a3c },
  idle: { breathe: 1.8, fidgets: ['glance', 'shift'] },
  attack: { style: 'cast', projectile: 'fire', ammo: 'prop' },
  super: { style: 'bigcast' },
  glows: [{ bone: 'prop', at: [-8.5, 10.5, .5], r: .26, color: [1, .5, .12], a: .6 }, { bone: 'extra', at: [0, 18, 0], r: .3, color: [1, .45, .1], a: .45 }],
  particles: [{ kind: 'flame', bone: 'extra', at: [0, 19, 0], spread: [5, 0, 4], rise: 10, count: 7, colors: [[1, .85, .35], [1, .55, .15], [.95, .3, .12]], size: 1 }],
  hooks: {
    idle(J, t, A) {
      const s = A.s;
      J.armA.rz = -.15 + .08 * s; J.armA.rx = -.15; J.armB.rz = .25 - .1 * s;
      J.prop.ry = t * 3; const k = 1 + .08 * Math.sin(t * 9); J.prop.sx = J.prop.sy = J.prop.sz = k;
      J.extra.sy = 1 + .13 * Math.sin(t * 9.3) + .06 * Math.sin(t * 17); J.extra.sx = J.extra.sz = 1 - .05 * Math.sin(t * 9.3); J.extra.rz = .05 * Math.sin(t * 5);
      J.extra.rx = .04 * Math.sin(t * 4);   // the crest sits on the cube: no forward tip into it
    },
    hop(J, p) {                             // stubby arms: a smaller spread keeps paws and fireball off the cube
      if (p > .2 && p < .8) { const s = Math.sin((p - .2) / .6 * Math.PI); J.armA.rz += .4 * s; J.armB.rz -= .4 * s; J.prop.tx -= 1.2 * s; }
    },
  },
});
})();
