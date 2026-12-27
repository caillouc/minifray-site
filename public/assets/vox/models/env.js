/* Minifray hero environments ("dioramas"): one small voxel block per hero, drawn under the hero instead of
   the team ring (home screen, collection). Format: FORMAT.md §14. Original art.
   Units are character voxels (23 = one board tile). The hero stands at the origin facing +z; ground is
   below y = 0 (the kit makes it part 0), props stand on y >= 0 (part 1). Keep the block inside
   x -24..23, z -14..13; tall props go to the corners (|x| >= 15): anything behind the hero is hidden by
   him, and he must keep a clean silhouette. */
(function () {
'use strict';
if (!window.VOX || typeof VOX.defineEnv !== 'function' || !VOX.kit || !VOX.kit.B) return;
const { shade, cmix, hash3, lerp, clamp, TAU, E1, E2, E3, GL } = VOX.kit;
const WATER = VOX.kit.WATER || 8;

// ---------------------------------------------------------------- helpers
const fnc = (c, x, y, z) => typeof c === 'function' ? c(x, y, z) : c;
// a box whose colour and flags may both be functions of (x, y, z) (V.box takes constant flags)
const boxf = (V, x0, x1, y0, y1, z0, z1, c, f) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) V.set(x, y, z, fnc(c, x, y, z), 0, fnc(f, x, y, z)); };
// smooth value noise in 0..1 on a grid of `s` cells
function vnoise(x, z, s, seed) {
  const X = x / s, Z = z / s, gx = Math.floor(X), gz = Math.floor(Z), fx = X - gx, fz = Z - gz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), h = (i, j) => hash3(gx + i, seed, gz + j);
  return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v);
}
// patchy pixel colour: cols = [dark, base, light, (speck)]
function patchy(x, z, seed, cols, speck = .035) {
  if (cols[3] != null && hash3(x, seed + 3, z) < speck) return cols[3];
  const n = vnoise(x, z, 5, seed) * .72 + hash3(x, seed + 9, z) * .28;
  return n < .34 ? cols[0] : n < .7 ? cols[1] : cols[2];
}
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1);
  return Math.hypot(x - ax - vx * t, z - az - vz * t);
};
// the ground block: top layer at y = -1 (`top`), a draped lip on the edges, then `side` down to -depth;
// corners chipped, a few edge cells stepped down, a ragged bottom
function ground(V, o) {
  const x0 = o.x0 ?? -24, x1 = o.x1 ?? 23, z0 = o.z0 ?? -14, z1 = o.z1 ?? 13, depth = o.depth ?? 6, seed = o.seed ?? 1;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z);
    if (dx + dz < 2 || (dx + dz < 3 && hash3(x, seed, z) < .5)) continue;
    const edge = dx === 0 || dz === 0;
    const ty = edge && hash3(x, seed + 1, z) < .16 ? -2 : -1;
    const lip = edge ? (hash3(x, seed + 2, z) < .55 ? 1 : 0) + (hash3(x, seed + 4, z) < .18 ? 1 : 0) : 0;
    const bottom = -depth - (hash3(x, seed + 5, z) < .3 ? 1 : 0) - (dx > 1 && dz > 1 ? 1 : 0);
    V.set(x, ty, z, o.top(x, z), 0, o.topFlags ? o.topFlags(x, z) : 0);
    for (let y = ty - 1; y >= bottom; y--) V.set(x, y, z, y >= ty - lip && o.lip ? o.lip(x, y, z) : o.side(x, y, z), 0);
  }
}
// earth side: topsoil band, earth with stones, darker base
function earthSide(c, seed = 1) {
  return (x, y, z) => {
    if (y === -2) return hash3(x, y + seed, z) < .3 ? c.soilD : c.soil;
    if (y <= -6) return hash3(x, y + seed, z) < .4 ? c.deepD : c.deep;
    const st = hash3(Math.floor(x / 2), Math.floor(y / 2) + seed, Math.floor(z / 2));
    if (st < .14) return hash3(x, y, z) < .5 ? c.stone : c.stoneL;
    return hash3(x, y + seed * 7, z) < .2 ? c.earthD : c.earth;
  };
}
function cyl(V, cx, cz, r, y0, y1, col, f = 0) {
  for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r - 1); z <= Math.ceil(cz + r); z++) {
    const d = Math.hypot(x + .5 - cx, z + .5 - cz); if (d > r) continue;
    for (let y = y0; y <= y1; y++) V.set(x, y, z, fnc(col, x, y, z), 0, typeof f === 'function' ? f(x, y, z) : f);
  }
}
function blob(V, cx, cy, cz, rx, ry, rz, col, f = 0, rough = .18, seed = 3) {
  for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz - 1); z <= Math.ceil(cz + rz); z++) {
    const d = Math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry, (z + .5 - cz) / rz);
    if (d > 1 - rough * hash3(x, y + seed, z)) continue;
    V.set(x, y, z, fnc(col, x, y, z), 0, typeof f === 'function' ? f(x, y, z) : f);
  }
}
// a half-buried rock: ellipsoid dome on y >= 0; `moss` greens its top
function rock(V, cx, cz, rx, rz, h, c, moss) {
  blob(V, cx, 0, cz, rx, h, rz, (x, y, z) => {
    const topish = !V.has(x, y + 1, z) && y >= h * .5;
    if (moss && topish && hash3(x, y, z) < .7) return hash3(x, y + 1, z) < .5 ? moss[0] : moss[1];
    return y >= h * .6 ? c[2] : hash3(x, y, z) < .3 ? c[0] : c[1];
  }, 0, .15, 11);
  // fill holes at the bottom layer
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
    if (Math.hypot((x + .5 - cx) / rx, (z + .5 - cz) / rz) <= .92 && !V.has(x, 0, z)) V.set(x, 0, z, c[0], 0);
  }
}
// a layered conifer on the 2×2 trunk cell (x, z); o: trunk, trunkD, leaf[dark, base, light], snow
function pine(V, x, z, h, o) {
  const cx = x + 1, cz = z + 1, base = 4, tiers = 4;
  V.box(x, x + 1, 0, base + 1, z, z + 1, (X, Y, Z) => hash3(X, Y, Z) < .3 ? o.trunkD : o.trunk, 0);
  for (let y = base; y <= h; y++) {
    const k = (y - base) / (h - base), tier = Math.min(tiers - 1, Math.floor(k * tiers)), kt = k * tiers - tier;
    const r = (o.r || 6.2) * (1 - k * .8) * (1 - kt * .42) + .6;
    for (let X = Math.floor(cx - r - 1); X <= Math.ceil(cx + r); X++) for (let Z = Math.floor(cz - r - 1); Z <= Math.ceil(cz + r); Z++) {
      const d = Math.hypot(X + .5 - cx, Z + .5 - cz); if (d > r - .4 * hash3(X, y, Z)) continue;
      const rim = d > r - 1.3, under = kt < .2;
      let c = under ? o.leaf[0] : rim && hash3(X, y, Z) < .5 ? o.leaf[2] : hash3(X, y + 3, Z) < .25 ? o.leaf[0] : o.leaf[1];
      V.set(X, y, Z, c, 0);
    }
  }
  if (o.snow) for (const e of [...V.m.values()]) { // snow on the open tops of the crown
    if (e[1] < base || e[1] > h || Math.abs(e[0] + .5 - cx) > 7.5 || Math.abs(e[2] + .5 - cz) > 7.5) continue;
    if (!V.has(e[0], e[1] + 1, e[2]) && (o.leaf.includes(e[3])) && hash3(e[0], e[1], e[2]) < .8) e[3] = hash3(e[0], 5, e[2]) < .3 ? o.snow[1] : o.snow[0];
  }
  V.box(x, x + 1, h + 1, h + 1, z, z + 1, o.snow ? o.snow[0] : o.leaf[2], 0);
}
function tuft(V, x, z, h, c) { for (let y = 0; y < h; y++) V.set(x, y, z, y === h - 1 ? c[1] : c[0], 0); if (h > 1 && hash3(x, 3, z) < .6) V.set(x + (hash3(x, 4, z) < .5 ? 1 : -1), 0, z, c[0], 0); }
function tufts(V, n, seed, c, ok, maxH = 2) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(-23 + hash3(i, seed, 1) * 46), z = Math.floor(-13 + hash3(i, seed, 2) * 26);
    if (!ok(x, z) || V.has(x, 0, z) || !V.has(x, -1, z)) continue;
    tuft(V, x, z, 1 + Math.floor(hash3(i, seed, 3) * maxH), c);
  }
}
// clear of the hero's spot (and a margin around his weapon)
const free = (x, z, r = 10) => Math.hypot(x * .75, (z - 1) * 1.1) > r;
// a hanging cloth banner on a pole: rows are painted top-down on the front (z) face; '.' leaves a gap
function banner(V, px, pz, top, rows, pal, o) {
  V.box(px, px + 1, 0, top, pz, pz + 1, (x, y, z) => hash3(x, y, z) < .25 ? o.poleD : o.pole, 0);
  const w = rows[0].length, cx0 = px + 2, cz = pz;
  V.box(px - 1, cx0 + w, top - 2, top - 2, cz, cz, o.poleD, 0);
  V.set(px - 2, top - 2, cz, o.knob, 0, GL); V.set(cx0 + w + 1, top - 2, cz, o.knob, 0, GL);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]; if (ch === '.' || ch === ' ') continue;
      const e = pal[ch]; const wave = (Math.floor((i + 1) / 3) % 2) ? 0 : 0;
      V.set(cx0 + i, top - 3 - j, cz + wave, Array.isArray(e) ? e[0] : e, 0, Array.isArray(e) ? e[1] : 0);
    }
  });
  if (o.finial) o.finial(px, top, pz);
}
function paintZ(V, z, x0, yTop, rows, pal) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.' || ch === ' ') continue; const e = pal[ch]; V.set(x0 + i, yTop - j, z, Array.isArray(e) ? e[0] : e, 0, Array.isArray(e) ? e[1] : 0); } });
}
// a flame cone of glowing voxels at (cx, cz) from y0, height h, radius r; colours hot→cool
function flames(V, cx, cz, y0, h, r, cols, seed = 1) {
  for (let y = y0; y < y0 + h; y++) {
    const k = (y - y0) / h, rr = r * (1 - k * .85);
    for (let x = Math.floor(cx - rr - 1); x <= Math.ceil(cx + rr); x++) for (let z = Math.floor(cz - rr - 1); z <= Math.ceil(cz + rr); z++) {
      const d = Math.hypot(x + .5 - cx, z + .5 - cz); if (d > rr) continue;
      if (d > rr - 1 && hash3(x, y + seed, z) < .35 + k * .3) continue;
      const hot = d < rr * .45 && k < .6;
      V.set(x, y, z, hot ? cols[0] : k < .35 ? cols[1] : k < .7 ? cols[2] : cols[3], 0, E3);
    }
  }
}
// a lying log along x (or z) with ring ends
function logX(V, x0, x1, cy, cz, r, bark, ring) {
  for (let x = x0; x <= x1; x++) for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let z = Math.floor(cz - r - 1); z <= Math.ceil(cz + r); z++) {
    const d = Math.hypot(y + .5 - cy, z + .5 - cz); if (d > r || y < 0) continue;
    const end = x === x0 || x === x1;
    V.set(x, y, z, end ? (d < r - .9 ? (d < r * .45 ? ring[1] : ring[0]) : bark[0]) : hash3(x, y, z) < .3 ? bark[0] : bark[1], 0);
  }
}
function logZ(V, z0, z1, cx, cy, r, bark, ring) {
  for (let z = z0; z <= z1; z++) for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
    const d = Math.hypot(y + .5 - cy, x + .5 - cx); if (d > r || y < 0) continue;
    const end = z === z0 || z === z1;
    V.set(x, y, z, end ? (d < r - .9 ? (d < r * .45 ? ring[1] : ring[0]) : bark[0]) : hash3(x, y, z) < .3 ? bark[0] : bark[1], 0);
  }
}
// a wooden crate: frame on the edges, planks between
function crate(V, x0, y0, z0, s, c) {
  const x1 = x0 + s - 1, y1 = y0 + s - 1, z1 = z0 + s - 1;
  V.box(x0, x1, y0, y1, z0, z1, (x, y, z) => {
    const ex = x === x0 || x === x1, ey = y === y0 || y === y1, ez = z === z0 || z === z1;
    if ((ex && ey) || (ex && ez) || (ey && ez)) return c.frame;
    return (y - y0) % 2 ? c.plank : c.plankD;
  }, 0);
  for (const [x, y, z] of [[x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]]) V.set(x, y, z, c.nail, 0, GL);
}
function barrel(V, cx, cz, r, h, c) {
  cyl(V, cx, cz, r, 0, h, (x, y, z) => {
    const d = Math.hypot(x + .5 - cx, z + .5 - cz);
    if (y === h) return d < r - 1 ? c.top : c.hoop;
    if (y === 1 || y === h - 1) return c.hoop;
    const an = Math.atan2(z + .5 - cz, x + .5 - cx); return Math.floor((an + Math.PI) / TAU * 10) % 2 ? c.stave : c.staveD;
  });
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) { // bulge
    const d = Math.hypot(x + .5 - cx, z + .5 - cz); if (d > r && d <= r + .6) for (let y = 3; y <= h - 3; y++) V.set(x, y, z, y % 2 ? c.stave : c.staveD, 0);
  }
}

// ================================================================ URSA: Ember Camp (fire)
VOX.defineEnv('ember_camp', {
  name: 'Ember Camp', hero: 'ursa', element: 'fire',
  build(V) {
    const G = [0x5f7c34, 0x6e8e3d, 0x7f9f46, 0xa49a55], TUFT = [0x6a8a3a, 0x9ab656];
    const DIRT = [0x7a5a3a, 0x8a6a44, 0x9c7c52, 0x6a4a30];
    const EARTH = { soil: 0x5e4a2e, soilD: 0x4e3c26, earth: 0x7a5636, earthD: 0x6a482c, stone: 0x8f8a80, stoneL: 0xa8a296, deep: 0x4e3a28, deepD: 0x403020 };
    const FX = -16, FZ = 6; // the campfire
    const bare = (x, z) => { const n = vnoise(x, z, 3, 7) * 2.4; return Math.hypot(x - FX, z - FZ) < 4.8 + n || Math.hypot(x * .8, z - 1) < 4 + n || segDist(x, z, 0, 1, 4, 13) < 1.1 + n * .55 || segDist(x, z, FX, FZ, -4, 3) < .8 + n * .5; };
    ground(V, {
      seed: 3, top: (x, z) => bare(x, z) ? patchy(x, z, 21, DIRT) : patchy(x, z, 5, G),
      lip: (x, y, z) => hash3(x, y, z) < .5 ? G[0] : 0x56702f, side: earthSide(EARTH, 2),
    });
    // campfire: stone ring, ash bed with embers, crossed logs, flames
    const ST = [0x77726a, 0x8f8a80, 0xb0aa9e];
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * TAU + .2, sx = Math.round(FX + Math.cos(an) * 3.7 - 1), sz = Math.round(FZ + Math.sin(an) * 3.7 - 1);
      V.box(sx, sx + 1, 0, i % 3 === 1 ? 1 : 0, sz, sz + 1, (x, y, z) => y > 0 || hash3(x, y, z) < .35 ? ST[2] : hash3(x, y + 1, z) < .5 ? ST[1] : ST[0], 0);
    }
    cyl(V, FX, FZ, 2.7, 0, 0, (x, y, z) => hash3(x, y, z) < .25 ? 0xff7a2a : hash3(x, 2, z) < .5 ? 0x4a4440 : 0x5a524c, (x, y, z) => hash3(x, y, z) < .25 ? E2 : 0);
    logX(V, FX - 3, FX + 2, 1.5, FZ - .2, 1, [0x4e3220, 0x6a4428], [0xc89a62, 0x9a6a3a]);
    logZ(V, FZ - 3, FZ + 2, FX - .2, 2.4, 1, [0x4e3220, 0x6a4428], [0xc89a62, 0x9a6a3a]);
    flames(V, FX, FZ, 2, 7, 2.3, [0xfff2a8, 0xffc23e, 0xff8a2a, 0xe8552a], 2);
    logX(V, -21, -17, 1, 10.5, 1.3, [0x4e3220, 0x6a4428], [0xc89a62, 0x9a6a3a]);                    // a seat log by the fire
    // chieftain's banner: hide cloth with a paw, on a pole with horn tips
    const R = 0xa8382a, Rd = 0x7e2a20, Rl = 0xc24a34, C = 0xf2dcb0;
    banner(V, -23, -12, 25, [
      'ddddddddd', 'drrrrrrrd', 'drrlrrrrd', 'drrcrcrrd', 'drcrrrcrd', 'drrcccrrd', 'drcccccrd', 'drrcccrrd',
      'drrrrrrrd', 'drrrrlrrd', 'drrrrrrrd', 'ddrrrrrdd', 'dd.rrr.dd', 'd...r...d',
    ], { d: Rd, r: R, l: Rl, c: C }, { pole: 0x6a4428, poleD: 0x4e3220, knob: 0xe8dcc0, finial: (x, top, z) => {
      V.box(x, x + 1, top + 1, top + 1, z, z + 1, 0x4e3220, 0); V.set(x - 1, top + 2, z, 0xf0e4c8, 0); V.set(x + 2, top + 2, z, 0xf0e4c8, 0); V.set(x - 1, top + 3, z, 0xfff4dc, 0); V.set(x + 2, top + 3, z, 0xfff4dc, 0);
    } });
    // chopping stump with a hatchet, a stack of split logs
    cyl(V, 13, 7, 3, 0, 3, (x, y, z) => {
      const d = Math.hypot(x + .5 - 13, z + .5 - 7);
      if (y === 3 && d < 2.3) return d < .9 ? 0xb88a52 : Math.abs(d - 1.7) < .4 ? 0xc49a62 : 0xd8b27a;
      return hash3(x, y, z) < .35 ? 0x5a3a24 : 0x6e4a2c;
    });
    V.set(14, 4, 7, 0xc0c4cc, 0, GL); V.set(14, 5, 7, 0xc0c4cc, 0, GL); V.set(13, 4, 7, 0xa8acb4, 0); V.set(14, 6, 7, 0x6a4428, 0); V.set(14, 7, 7, 0x6a4428, 0); V.set(14, 8, 7, 0x6a4428, 0);
    for (const [lx, ly] of [[18, 1], [20.5, 1], [19.2, 3]]) logZ(V, -4, 2, lx, ly, 1.2, [0x5a3a24, 0x6e4a2c], [0xd8b27a, 0xb88a52]);
    // a pine at the back right, rocks
    pine(V, 19, -13, 28, { trunk: 0x6a4428, trunkD: 0x4e3220, leaf: [0x24522c, 0x2f6a38, 0x3f8446], r: 5.6 });
    rock(V, 20, 10, 2.6, 2, 3, [0x77726a, 0x8f8a80, 0xa8a296], [0x6e8e3d, 0x7f9f46]);
    rock(V, -21.5, -4, 1.6, 1.4, 2, [0x77726a, 0x8f8a80, 0xa8a296]);
    rock(V, 6, 11.5, 1.3, 1.1, 1, [0x77726a, 0x8f8a80, 0xa8a296]);
    tufts(V, 46, 9, TUFT, (x, z) => free(x, z) && !bare(x, z) && Math.hypot(x - FX, z - FZ) > 5);
  },
  glows: [{ at: [-16, 5, 6], r: .42, color: 0xffa040, a: .6, flicker: .22 }, { at: [-16, 3, 6], r: .22, color: 0xffd070, a: .5, flicker: .3 }],
  particles: [
    { kind: 'flame', at: [-16, 5, 6], spread: [2.6, 1, 2.6], count: 9, rise: 7, size: 1.3, speed: 1.1, colors: 'fire' },
    { kind: 'rise', at: [-16, 9, 6], spread: [3, 3, 3], count: 6, rise: 18, size: .7, speed: .9, colors: [0xffd27a, 0xff9a3a, 0xffb45a] },
  ],
});

// ================================================================ SABRE: Frost Ledge (frost)
VOX.defineEnv('frost_ledge', {
  name: 'Frost Ledge', hero: 'sabre', element: 'frost',
  build(V) {
    const SN = [0xd6e2f0, 0xe6edf7, 0xf6f9fd, 0xc8d8ec], ICE = 0x9fd6f2, ICEl = 0xd4f1ff, ICEd = 0x6aaedc;
    const STN = { soil: 0xe8eef7, soilD: 0xd2deec, earth: 0x8494ac, earthD: 0x74849c, stone: 0x9fc8e6, stoneL: 0xbfe0f4, deep: 0x5f6e86, deepD: 0x55627a };
    const pond = (x, z) => Math.pow((x - 13.5) / 7.4, 2) + Math.pow((z - 6.5) / 4.2, 2) + (vnoise(x, z, 2, 4) - .5) * .5 < 1;
    // icicles: ice streaks down the front and left faces under the snow lip
    const icicle = (x, y, z) => { const k = (z === 13 ? x : z) + 40, len = hash3(k, 9, 2) < .4 ? 1 + Math.floor(hash3(k, 8, 2) * 3) : 0; return (z === 13 || x === -24) && y < -2 && y >= -2 - len; };
    ground(V, {
      seed: 5, top: (x, z) => {
        if (pond(x, z)) { const crack = segDist(x, z, 8, 5, 17, 8) < .5 || segDist(x, z, 12, 9, 14, 4) < .45; return crack ? 0xe8f8ff : hash3(x, 1, z) < .2 ? ICEl : ICE; }
        return patchy(x, z, 8, SN);
      },
      topFlags: (x, z) => pond(x, z) ? GL : 0,
      lip: (x, y, z) => y === -2 || hash3(x, y, z) < .4 ? 0xf2f6fb : 0xdce6f2,
      side: (x, y, z) => icicle(x, y, z) ? (hash3(x, y, z) < .4 ? ICEl : ICE) : earthSide(STN, 4)(x, y, z),
    });
    // training post: wrapped in straw, a crossbar arm, a cap of snow, notches from the blades
    const W = 0x8a6440, Wd = 0x6e4c30, ST = 0xe8cf86, STd = 0xc8ae62, PX = -19, PZ = -5;
    V.box(PX, PX + 1, 0, 13, PZ, PZ + 1, (x, y, z) => (y === 5 || y === 6 || y === 10) ? (hash3(x, y, z) < .4 ? STd : ST) : (hash3(x, y, z) < .3 ? Wd : W), 0);
    V.box(PX - 4, PX + 5, 9, 9, PZ, PZ, (x) => x === PX - 4 || x === PX + 5 ? ST : Wd, 0);
    V.set(PX + 1, 8, PZ + 2, 0xc8a070, 0); V.set(PX, 7, PZ + 2, 0xc8a070, 0); V.set(PX + 1, 3, PZ + 2, 0xc8a070, 0);
    V.box(PX - 1, PX + 2, 14, 14, PZ - 1, PZ + 2, 0xf6f9fd, 0); V.box(PX, PX + 1, 15, 15, PZ, PZ + 1, 0xffffff, 0); V.set(PX - 4, 10, PZ, 0xf6f9fd, 0); V.set(PX + 5, 10, PZ, 0xf6f9fd, 0);
    // a cluster of glowing ice crystals at the back right
    const crystal = (cx, cz, h, r, tilt) => {
      for (let y = 0; y <= h; y++) {
        const rr = y > h - r * 1.6 ? r * (h - y) / (r * 1.6) + .3 : r, ox = tilt * y;
        for (let x = Math.floor(cx - rr - 1); x <= Math.ceil(cx + rr + 1); x++) for (let z = Math.floor(cz - rr - 1); z <= Math.ceil(cz + rr); z++) {
          const d = Math.max(Math.abs(x + .5 - cx - ox), Math.abs(z + .5 - cz)); if (d > rr) continue;
          const core = d < rr - .9;
          V.set(x, y, z, core ? ICEl : (x + y) % 3 === 0 ? ICEd : ICE, 0, core ? E1 | GL : GL);
        }
      }
    };
    crystal(18, -9, 14, 1.7, .06); crystal(21, -7, 9, 1.2, .18); crystal(15.5, -7, 6, 1, -.16); crystal(19.5, -5, 4, .9, .1);
    // snowy pine at the back left, snow-capped rocks
    pine(V, -22, -13, 25, { trunk: 0x6a4c38, trunkD: 0x4e382a, leaf: [0x1f4a3a, 0x2a5e48, 0x3a7458], snow: [0xf6f9fd, 0xdce6f2], r: 5.4 });
    rock(V, 21, 2.5, 2.4, 2, 3, [0x74849c, 0x8494ac, 0x9aa8bc], [0xf6f9fd, 0xe6edf7]);
    rock(V, -20.5, 8.5, 1.8, 1.5, 2, [0x74849c, 0x8494ac, 0x9aa8bc], [0xf6f9fd, 0xe6edf7]);
    // snow drifts
    for (const [x, z, r] of [[-15, 10, 2.6], [-12, -12, 2.2], [4, 11.5, 1.8], [22, -12, 2], [-23, 0, 1.6]]) blob(V, x, 0, z, r, 1.2, r * .7, (X, Y, Z) => hash3(X, Y, Z) < .3 ? 0xe6edf7 : 0xf6f9fd, 0, .2, 5);
  },
  glows: [{ at: [18, 11, -9], r: .34, color: 0x8fdcff, a: .45, flicker: .08 }],
  particles: [
    { kind: 'fall', at: [0, 34, 0], spread: [46, 6, 28], count: 24, rise: 40, size: .8, speed: .55, colors: [0xffffff, 0xe6f4ff, 0xcfe8ff], emissive: .35 },
    { kind: 'spark', at: [18, 8, -8], spread: [8, 12, 5], count: 6, chance: .7, size: .8, colors: [0xffffff, 0xd4f1ff] },
  ],
});

// ================================================================ TALON: Storm Hill (storm)
VOX.defineEnv('storm_hill', {
  name: 'Storm Hill', hero: 'talon', element: 'storm',
  build(V) {
    const G = [0x649a3e, 0x74ac48, 0x86c053, 0xf2d14b], TUFT = [0x7cb24a, 0xb8d860];
    const EARTH = { soil: 0x6e5a3c, soilD: 0x5c4a30, earth: 0xcfc6ae, earthD: 0xb9ae94, stone: 0x9a917e, stoneL: 0xe2dbc8, deep: 0x8a8070, deepD: 0x7a705f };
    ground(V, { seed: 7, top: (x, z) => patchy(x, z, 12, G, .025), lip: (x, y, z) => hash3(x, y, z) < .5 ? G[0] : 0x588a36, side: earthSide(EARTH, 6) });
    // a grassy knoll at the back left
    for (let x = -24; x <= -8; x++) for (let z = -14; z <= -3; z++) {
      const d = Math.hypot((x + 18.5) / 6.5, (z + 9.5) / 4.4) + (vnoise(x, z, 2, 9) - .5) * .3;
      const h = d < .55 ? 2 : d < 1 ? 1 : 0;
      if (!V.has(x, -1, z)) continue;
      for (let y = 0; y < h; y++) V.set(x, y, z, y === h - 1 ? patchy(x, z, 12, G, .02) : 0x6e5a3c, 0);
    }
    // the lightning-struck tree: charred, split, a glowing seam
    const CH = [0x2c2624, 0x3a3230, 0x4a403a], SEAM = 0xfff0a0, SEAMb = 0xd6ecff;
    const tx = -20, tz = -11, base = 2;
    V.box(tx, tx + 1, base, 15, tz, tz + 1, (x, y, z) => hash3(x, y, z) < .35 ? CH[0] : hash3(x, y + 1, z) < .5 ? CH[1] : CH[2], 0);
    V.box(tx - 1, tx + 2, base, base, tz - 1, tz + 2, CH[1], 0);
    for (let i = 0; i <= 7; i++) { V.set(tx - 1 - Math.floor(i * .5), 12 + i, tz, CH[i % 2 ? 1 : 2], 0); V.set(tx - 1 - Math.floor(i * .5), 12 + i, tz + 1, CH[0], 0); }
    for (let i = 0; i <= 5; i++) { V.set(tx + 2 + Math.floor(i * .7), 14 + i, tz + 1, CH[i % 2 ? 1 : 2], 0); }
    V.set(tx + 6, 20, tz + 1, CH[1], 0); V.set(tx + 4, 18, tz + 2, CH[2], 0);
    for (let i = 0, x = tx + 1; i < 11; i++) { const y = 14 - i; if (i % 3 === 2) x += (i % 2 ? -1 : 1); V.set(clamp(x, tx, tx + 1), y, tz + 2, i % 4 === 0 ? SEAMb : SEAM, 0, E3); }
    // archery target on a tripod easel at the front right, two arrows in it
    const LEG = 0x8a6a42, LEGd = 0x6e5032, cx = 16, cy = 9, cz = 6;
    for (let y = 0; y <= 11; y++) { V.set(cx - 3 + Math.floor(y / 4), y, cz + 1, LEG, 0); V.set(cx + 3 - Math.floor(y / 4), y, cz + 1, LEG, 0); V.set(cx, y, cz - 3 + Math.floor(y / 4), LEGd, 0); }
    for (let x = cx - 5; x <= cx + 5; x++) for (let y = cy - 5; y <= cy + 5; y++) {
      const d = Math.hypot(x + .5 - cx - .5, y + .5 - cy - .5); if (d > 5.3) continue;
      const c = d < 1.3 ? 0xf2c53a : d < 2.4 ? 0xf6f2e6 : d < 3.5 ? 0x3c9cb4 : d < 4.4 ? 0xf6f2e6 : d < 4.9 ? 0xd8b86a : 0xa8884a;
      V.set(x, y, cz, c, 0); V.set(x, y, cz - 1, d < 4.9 ? 0xc8a85a : 0xa8884a, 0);
    }
    for (const [ax, ay] of [[cx + 1, cy + 1], [cx - 2, cy - 1]]) { for (let z = cz + 1; z <= cz + 4; z++) V.set(ax, ay, z, 0x7a5a32, 0); V.set(ax, ay + 1, cz + 4, 0xffffff, 0); V.set(ax, ay - 1, cz + 4, 0x3c9cb4, 0); V.set(ax, ay, cz + 5, 0xffffff, 0); }
    // a hawk perch: post with a leather-wrapped bar, a feather dropped below
    V.box(-19, -18, 0, 9, 6, 7, (x, y, z) => hash3(x, y, z) < .3 ? LEGd : LEG, 0);
    V.box(-22, -15, 10, 10, 6, 6, (x) => x >= -19 && x <= -18 ? 0x8a4a2a : LEGd, 0);
    V.set(-22, 11, 6, 0xe8e0d0, 0); V.set(-15, 11, 6, 0xe8e0d0, 0);
    V.box(-16, -14, 0, 0, 10, 10, 0xe8e0d0, 0); V.set(-17, 0, 10, 0x8a6a4a, 0); V.set(-15, 0, 11, 0xa88a6a, 0);
    // a barrel of arrows at the back right
    barrel(V, 19, -9, 2, 5, { top: 0x5a3e26, hoop: 0x4a4a52, stave: 0x8a6440, staveD: 0x74532f });
    for (const [x, z, h] of [[18, -9.5, 9], [19, -8.5, 10], [20, -9.5, 8], [19, -10.5, 9], [18, -8.5, 8]]) { for (let y = 6; y <= h; y++) V.set(x, y, z, 0x8a6a3a, 0); V.set(x, h + 1, z, (x + z) & 1 ? 0xffffff : 0x3c9cb4, 0); }
    rock(V, 6, 11.5, 2.2, 1.8, 2, [0xb9ae94, 0xcfc6ae, 0xe2dbc8], [0x74ac48, 0x86c053]);
    rock(V, -9, -12, 1.6, 1.3, 2, [0xb9ae94, 0xcfc6ae, 0xe2dbc8]);
    tufts(V, 56, 13, TUFT, (x, z) => free(x, z), 3);
  },
  glows: [{ at: [-19, 12, -8], r: .26, color: 0xfff0a0, a: .4, flicker: .35 }],
  particles: [
    { kind: 'spark', at: [-19, 13, -9], spread: [7, 12, 4], count: 6, chance: .62, size: .8, speed: 1.3, colors: 'storm' },
    { kind: 'fall', at: [0, 26, 0], spread: [46, 8, 26], count: 9, rise: 26, size: .9, speed: .5, colors: [0x9ccc5a, 0xd8e070, 0x7cb24a], emissive: 0 },
  ],
});

// ================================================================ PIPA: Bog Pond (nature)
VOX.defineEnv('bog_pond', {
  name: 'Bog Pond', hero: 'pipa', element: 'nature',
  build(V) {
    const M = [0x4a6e30, 0x5a8238, 0x6c9844, 0x8aa84a], MUD = [0x5a4a30, 0x6a583a, 0x7a6644];
    const PEAT = { soil: 0x3e2e20, soilD: 0x342618, earth: 0x5a4430, earthD: 0x4a3826, stone: 0x6a6a5a, stoneL: 0x80806c, deep: 0x342a20, deepD: 0x2a221a };
    const WA = [0x2f7a76, 0x3a8c86, 0x4aa098];
    const pond = (x, z) => Math.pow((x - 13.5) / 8.4, 2) + Math.pow((z - 5) / 5.6, 2) + (vnoise(x, z, 3, 12) - .5) * .45 < 1;
    const rim = (x, z) => !pond(x, z) && (pond(x + 1, z) || pond(x - 1, z) || pond(x, z + 1) || pond(x, z - 1) || pond(x + 1, z + 1) || pond(x - 1, z - 1));
    ground(V, { seed: 9, top: (x, z) => rim(x, z) ? patchy(x, z, 3, MUD) : patchy(x, z, 14, M, .03), lip: (x, y, z) => hash3(x, y, z) < .5 ? M[0] : 0x3e5e28, side: earthSide(PEAT, 8) });
    for (let x = -24; x <= 23; x++) for (let z = -14; z <= 13; z++) {
      if (!pond(x, z) || !V.has(x, -1, z)) continue;
      V.set(x, -1, z, null);
      const deep = pond(x + 2, z) && pond(x - 2, z) && pond(x, z + 2) && pond(x, z - 2);
      V.set(x, -2, z, deep ? (hash3(x, 2, z) < .3 ? WA[1] : WA[0]) : WA[2], 0, WATER | GL);
    }
    // lily pads and a flower
    const LP = 0x46a04e, LPd = 0x2f7f3a, LPl = 0x74c062;
    for (const [px, pz, r] of [[11, 3.5, 2.2], [17, 7, 1.7], [9.5, 8, 1.4], [16, 2, 1.2]]) {
      for (let x = Math.floor(px - r - 1); x <= Math.ceil(px + r); x++) for (let z = Math.floor(pz - r - 1); z <= Math.ceil(pz + r); z++) {
        const d = Math.hypot(x + .5 - px, z + .5 - pz), an = Math.atan2(z + .5 - pz, x + .5 - px);
        if (d > r || (Math.abs(an - .6) < .35 && d > .6)) continue;
        if (V.has(x, -2, z) && !V.has(x, -1, z)) V.set(x, -1, z, d < .8 ? LPd : hash3(x, 1, z) < .2 ? LPl : LP, 0);
      }
    }
    const fx = 11, fz = 3; V.set(fx, 0, fz, 0xff8fc0, 0); V.set(fx - 1, 0, fz, 0xffd6ea, 0); V.set(fx + 1, 0, fz, 0xffd6ea, 0); V.set(fx, 0, fz - 1, 0xffd6ea, 0); V.set(fx, 0, fz + 1, 0xff8fc0, 0); V.set(fx, 1, fz, 0xffd84a, 0, E1);
    // cattails: stalks, brown heads, leaning blades
    const cattails = (list) => {
      for (const [x, z, h] of list) {
        for (let y = 0; y < h; y++) V.set(x, y, z, y < 2 ? 0x4f7a30 : 0x6a9a3a, 0);
        V.box(x, x, h, h + 2, z, z, 0x7a4a2a, 0); V.set(x, h + 3, z, 0x9a8a5a, 0);
        const dx = hash3(x, 1, z) < .5 ? 1 : -1; for (let y = 0; y < Math.floor(h * .6); y++) V.set(x + dx * (1 + Math.floor(y / 3)), y, z, 0x5f8a32, 0);
      }
    };
    cattails([[21, -3, 10], [22, -1, 8], [20, -5, 12], [23, -4, 9], [19, -2, 7]]);
    cattails([[-21, 6, 9], [-20, 8, 11], [-22, 9, 7], [-19, 5, 6]]);
    cattails([[5, 11, 6], [6, 12, 8]]);
    // glowing mushrooms at the back left
    const TL = 0x3fc8b0, TLl = 0xb8fff0, STEM = 0xe8e0c8;
    for (const [mx, mz, h, r] of [[-19, -9, 7, 2.8], [-15.5, -8, 4, 1.8], [-21, -5, 3, 1.4], [-17, -12, 3, 1.3]]) {
      V.box(mx, mx, 0, h - 1, mz, mz, STEM, 0); if (r > 2) V.box(mx - 1, mx, 0, 1, mz, mz, STEM, 0);
      cyl(V, mx + .5, mz + .5, r, h, h, (x, y, z) => hash3(x, y, z) < .2 ? TLl : TL, (x, y, z) => hash3(x, y, z) < .2 ? E2 : E1);
      cyl(V, mx + .5, mz + .5, r * .55, h + 1, h + 1, TL, E1);
    }
    // a fallen mossy log behind the pond
    logX(V, 9, 21, 2, -11.5, 2.3, [0x4e3622, 0x6a4a2e], [0xa8845a, 0x2a1e14]);
    for (let x = 10; x <= 20; x++) for (let z = -13; z <= -10; z++) for (let y = 4; y >= 2; y--) { if (V.has(x, y, z) && !V.has(x, y + 1, z)) { if (hash3(x, y, z) < .75) V.set(x, y + 1, z, hash3(x, 3, z) < .4 ? 0x7db347 : 0x5f9636, 0); break; } }
    tufts(V, 40, 17, [0x4f7a30, 0x7a9a40], (x, z) => free(x, z) && !pond(x, z) && !rim(x, z), 2);
  },
  glows: [{ at: [-18, 8, -8], r: .3, color: 0x5fffd8, a: .4, flicker: .1 }],
  particles: [
    { kind: 'rise', at: [-2, 4, -1], spread: [42, 6, 22], count: 10, rise: 12, size: .8, speed: .35, colors: [0xd8ff6a, 0xf0ff9a, 0xb8f05a], emissive: 1 },
    { kind: 'bubble', at: [13.5, -1, 5], spread: [10, 0, 7], count: 4, rise: 4, size: .7, speed: .7, colors: [0xb8f0e8, 0xe0fff8], emissive: .3 },
  ],
});

// ================================================================ BASTION: Rampart Ruin (stone)
VOX.defineEnv('rampart_ruin', {
  name: 'Rampart Ruin', hero: 'bastion', element: 'stone',
  build(V) {
    const SL = [0x8e8a82, 0x9c978e, 0xaaa59b], GR = 0x6a665f, MOSS = [0x6e9a40, 0x86b04c];
    const slab = (x, z) => { const row = Math.floor((z + 14) / 4), off = row & 1 ? 2 : 0; return [Math.floor((x + 24 + off) / 4), row, (x + 24 + off) % 4 === 0 || (z + 14) % 4 === 0]; };
    const SIDE = (x, y, z) => {
      const row = Math.floor((-y - 2) / 2), off = row & 1 ? 3 : 0, along = Math.abs(x) > 22 ? z : x;
      if ((-y - 2) % 2 === 1 && y > -6) return 0x5e5a54;
      if ((along + 48 + off) % 6 === 0) return 0x5e5a54;
      return hash3(Math.floor((along + off) / 6), row, 3) < .5 ? 0x8c877e : 0x7c776e;
    };
    ground(V, {
      seed: 11, top: (x, z) => { const [sx, sz, g] = slab(x, z); if (g) return hash3(x, 5, z) < .18 ? MOSS[0] : GR; const k = hash3(sx, sz, 4); return hash3(x, 7, z) < .06 ? shade(SL[1], .88) : k < .33 ? SL[0] : k < .66 ? SL[1] : SL[2]; },
      lip: (x, y, z) => y === -2 ? 0x77726a : SIDE(x, y, z), side: (x, y, z) => y <= -6 ? 0x56524c : SIDE(x, y, z),
    });
    // a broken rampart with merlons along the back left, ivy on it
    const WS = (x, y, z) => {
      const row = Math.floor(y / 3), off = row & 1 ? 2 : 0;
      if (y % 3 === 2 || (x + 48 + off) % 5 === 0) return 0x6e6a62;
      return hash3(Math.floor((x + off) / 5), row, z) < .5 ? 0x9a958c : 0x8a857c;
    };
    for (let x = -24; x <= -6; x++) {
      const broken = x > -11 ? Math.max(2, 13 - (x + 11) * 3 + Math.floor(hash3(x, 1, 1) * 2)) : 12;
      const merlon = broken === 12 && ((x + 24) % 5) < 3;
      const h = merlon ? 15 : broken;
      for (let y = 0; y <= h; y++) for (let z = -14; z <= -12; z++) if (V.has(x, -1, z) || V.has(x, -2, z)) V.set(x, y, z, WS(x, y, z), 0);
    }
    for (let x = -21; x <= -17; x++) { const len = 4 + Math.floor(hash3(x, 2, 2) * 6); for (let y = 12; y > 12 - len; y--) if (hash3(x, y, 3) < .8) V.set(x, y, -11, hash3(x, y, 4) < .4 ? MOSS[1] : MOSS[0], 0); }
    V.set(-19, 13, -12, MOSS[1], 0); V.set(-18, 13, -13, MOSS[0], 0);
    // rubble from the breach
    for (const [x, z, h] of [[-7, -10, 1], [-5, -11, 0], [-9, -9, 0], [-19, 7, 1], [-21, 10, 0], [-17, 10, 0], [-22, 4, 0]]) V.box(x, x + 1, 0, h, z, z + 1, (X, Y, Z) => hash3(X, Y, Z) < .5 ? 0x9a958c : 0x8a857c, 0);
    // a broken column on its plinth, one drum fallen
    V.box(15, 21, 0, 1, -12, -6, (x, y, z) => y === 1 && (x === 15 || x === 21 || z === -12 || z === -6) ? 0xc8c2b4 : 0xb4aea0, 0);
    cyl(V, 18.5, -8.5, 2.6, 2, 10, (x, y, z) => { const an = Math.atan2(z + .5 + 8.5, x + .5 - 18.5); return Math.floor((an + Math.PI) / TAU * 12) % 2 ? 0xc0baac : 0xa8a294; });
    for (let x = 16; x <= 21; x++) for (let z = -11; z <= -6; z++) if (V.has(x, 10, z) && hash3(x, 10, z) < .55) { V.set(x, 11, z, 0xb4aea0, 0); if (hash3(x, 11, z) < .4) V.set(x, 12, z, 0xc0baac, 0); }
    logZ(V, -3, 1, 21, 2.2, 2.4, [0xa8a294, 0xc0baac], [0xc8c2b4, 0xb4aea0]);
    // an iron brazier with amber flames on a stone pedestal
    const BX = 17, BZ = 8;
    V.box(BX - 1, BX + 1, 0, 4, BZ - 1, BZ + 1, (x, y, z) => y === 4 ? 0xb4aea0 : hash3(x, y, z) < .4 ? 0x8a857c : 0x9a958c, 0);
    const rimB = (x, z) => x === BX - 2 || x === BX + 2 || z === BZ - 2 || z === BZ + 2;
    boxf(V, BX - 2, BX + 2, 5, 6, BZ - 2, BZ + 2, (x, y, z) => rimB(x, z) ? (y === 6 ? 0x5a5660 : 0x3a3840) : (y === 6 ? 0xff7a2a : 0x2a2830), (x, y, z) => (y === 6 && !rimB(x, z)) ? E2 : 0);
    flames(V, BX + .5, BZ + .5, 7, 6, 1.9, [0xfff0b0, 0xffc04a, 0xff9a2a, 0xe8702a], 4);
    tufts(V, 22, 21, [0x6e9a40, 0x86b04c], (x, z) => free(x, z) && slab(x, z)[2], 1);
  },
  glows: [{ at: [17.5, 9, 8.5], r: .4, color: 0xffb040, a: .55, flicker: .22 }],
  particles: [
    { kind: 'flame', at: [17.5, 8, 8.5], spread: [2.2, 1, 2.2], count: 7, rise: 6, size: 1.2, speed: 1.1, colors: 'fire' },
    { kind: 'rise', at: [17.5, 11, 8.5], spread: [2, 2, 2], count: 4, rise: 14, size: .6, speed: .8, colors: [0xffd27a, 0xffa040] },
    { kind: 'rise', at: [0, 4, 0], spread: [42, 6, 24], count: 7, rise: 10, size: .7, speed: .25, colors: 'dust', emissive: 0 },
  ],
});

// ================================================================ RASCAL: Moonlit Alley (shadow)
VOX.defineEnv('moonlit_alley', {
  name: 'Moonlit Alley', hero: 'rascal', element: 'shadow',
  build(V) {
    const CB = [0x55526a, 0x625f78, 0x706c88], GAP = 0x34323f;
    const cob = (x, z) => { const row = Math.floor((z + 14) / 3), off = row % 3; const col = Math.floor((x + 27 + off) / 3); return [col, row, (z + 14) % 3 === 2 || (x + 27 + off) % 3 === 2]; };
    const puddle = (x, z) => Math.pow((x + 9) / 3.8, 2) + Math.pow((z - 10) / 1.9, 2) < 1;
    const BR = (x, y, z) => { const row = -y - 2, along = Math.abs(x) > 22 ? z : x, off = row & 1 ? 2 : 0; if (row % 2 === 1 || (along + 48 + off) % 4 === 0) return 0x3e3240; return hash3(Math.floor((along + off) / 4), row, 1) < .5 ? 0x6a4a56 : 0x5a3e4a; };
    ground(V, {
      seed: 13, top: (x, z) => { if (puddle(x, z)) return hash3(x, 3, z) < .25 ? 0x4a4a78 : 0x3a3a62; const [cx, cz, g] = cob(x, z); if (g) return GAP; const k = hash3(cx, cz, 2); return hash3(x, 9, z) < .08 ? CB[2] : k < .33 ? CB[0] : k < .66 ? CB[1] : CB[2]; },
      topFlags: (x, z) => puddle(x, z) ? WATER | GL : 0,
      lip: (x, y, z) => y === -2 ? 0x4a4658 : BR(x, y, z), side: (x, y, z) => y <= -6 ? 0x2e2834 : BR(x, y, z),
    });
    // crates stacked at the back left, a barrel beside them
    const CR = { frame: 0x6a4a2e, plank: 0x9a7048, plankD: 0x8a6240, nail: 0xb8b8c4 };
    crate(V, -23, 0, -13, 6, CR); crate(V, -22, 6, -12, 5, CR); crate(V, -17, 0, -13, 5, CR);
    V.box(-21, -20, 7, 9, -7, -7, 0xe8dcc0, 0); V.set(-20, 8, -7, 0xc83a3a, 0); // a torn notice on the crate
    barrel(V, -21, -3.5, 2.2, 7, { top: 0x5a3e2a, hoop: 0x3a3846, stave: 0x7a5434, staveD: 0x6a4a2e });
    // an open treasure chest at the front right: wooden planks, gold corners and rim, a heap of coins
    const CW = 0x8a5a32, CWd = 0x6e4626, CWl = 0xa8743e, GB = 0xe8b84a, GO = [0xffd24a, 0xf0b030, 0xfff0a0];
    const X0 = 12, X1 = 18, Z0 = 4, Z1 = 8;
    const gold = (x, y, z) => ((x === X0 || x === X1) && (z === Z0 || z === Z1)) || y === 4;
    boxf(V, X0, X1, 0, 4, Z0, Z1, (x, y, z) => gold(x, y, z) && y > 0 ? GB : y === 2 ? CWd : hash3(x, y, z) < .3 ? CWl : CW, (x, y, z) => gold(x, y, z) && y > 0 ? GL : 0);
    V.box(X0 + 1, X1 - 1, 4, 4, Z0 + 1, Z1 - 1, null);
    V.box(15, 15, 2, 3, Z1 + 1, Z1 + 1, GB, 0, GL); V.set(15, 2, Z1 + 1, 0x3a3030, 0);                 // the lock
    boxf(V, X0, X1, 5, 9, Z0 - 1, Z0 - 1, (x, y) => x === X0 || x === X1 || y === 9 ? GB : y === 7 ? CWd : CW, (x, y) => x === X0 || x === X1 || y === 9 ? GL : 0); // the lid, open
    blob(V, 15.5, 4, 6, 2.7, 2, 1.7, (x, y, z) => GO[Math.floor(hash3(x, y, z) * 3)], GL, .15, 7);
    for (let i = 0; i < 16; i++) { const x = 10 + Math.floor(hash3(i, 1, 9) * 10), z = 9 + Math.floor(hash3(i, 2, 9) * 4); if (!V.has(x, 0, z)) V.set(x, 0, z, GO[i % 3], 0, GL); }
    V.box(20, 20, 0, 2, 9, 9, GO[1], 0, GL); V.set(20, 3, 9, GO[2], 0, GL);
    // an iron street lamp at the back right
    const IR = 0x34323e, IRl = 0x4a4858;
    V.box(20, 22, 0, 1, -13, -11, IRl, 0); V.box(21, 21, 2, 21, -12, -12, IR, 0);
    V.box(18, 21, 21, 21, -12, -12, IR, 0); V.set(18, 20, -12, IR, 0);
    const frame = (x, y, z) => y === 15 || y === 19 || ((x === 17 || x === 19) && (z === -13 || z === -11));
    boxf(V, 17, 19, 15, 19, -13, -11, (x, y, z) => frame(x, y, z) ? IR : 0xffd890, (x, y, z) => frame(x, y, z) ? 0 : E3);
    V.set(18, 14, -12, IR, 0);
    // a loose cobble and a dropped feather
    V.box(-18, -17, 0, 0, 5, 6, CB[2], 0); V.set(4, 0, 11, 0x8a5be0, 0); V.set(5, 0, 11, 0xb08cf0, 0);
  },
  glows: [{ at: [18.5, 17, -12], r: .42, color: 0xffc870, a: .55, flicker: .06 }, { at: [15.5, 6, 6], r: .22, color: 0xffd24a, a: .35, flicker: .1 }],
  particles: [
    { kind: 'rise', at: [0, 3, 0], spread: [42, 4, 24], count: 9, rise: 14, size: .8, speed: .3, colors: 'violet', emissive: 1 },
    { kind: 'spark', at: [15.5, 5, 6], spread: [6, 3, 4], count: 5, chance: .72, size: .8, colors: [0xffffff, 0xfff0a0] },
    { kind: 'orbit', at: [18, 17, -12], spread: [3, 2, 3], count: 2, speed: .8, size: .5, colors: [0xf0e8d0], emissive: .5 },
  ],
});

// ================================================================ TILDA: Tinker's Workshop (storm)
VOX.defineEnv('tinker_shop', {
  name: "Tinker's Workshop", hero: 'tilda', element: 'storm',
  build(V) {
    const PL = [0xa06c3c, 0xb07a48, 0xc08a56], SEAM = 0x6a4628, NAIL = 0x8a8a96;
    const plank = (x, z) => { const row = Math.floor((z + 14) / 3), off = Math.floor(hash3(row, 1, 1) * 9); return [Math.floor((x + 34 + off) / 10), row, (z + 14) % 3 === 2, (x + 34 + off) % 10]; };
    const STN = (x, y, z) => { const row = Math.floor((-y - 3) / 2), along = Math.abs(x) > 22 ? z : x, off = row & 1 ? 3 : 0; if ((-y - 3) % 2 === 1 || (along + 48 + off) % 6 === 0) return 0x5e5a52; return hash3(Math.floor((along + off) / 6), row, 2) < .5 ? 0x8a8478 : 0x7a7468; };
    const nail = (x, z) => { const [, , seam, u] = plank(x, z); return !seam && (u === 1 || u === 8) && (z + 14) % 3 === 1; };
    ground(V, {
      seed: 15, top: (x, z) => { const [px, pz, seam] = plank(x, z); if (seam) return SEAM; if (nail(x, z)) return NAIL; const k = hash3(px, pz, 5); return hash3(x, 4, z) < .1 ? shade(PL[1], .9) : k < .33 ? PL[0] : k < .66 ? PL[1] : PL[2]; },
      topFlags: (x, z) => nail(x, z) ? GL : 0,
      lip: () => 0x5a3a22, side: (x, y, z) => y === -2 ? 0x5a3a22 : y <= -6 ? 0x4e4a44 : STN(x, y, z),
    });
    // workbench with a vise, tools and a little lamp
    const WB = 0x8a5a32, WBl = 0xa87444, MT = 0x7a7c88, MTd = 0x5a5c66, BX0 = -23, BX1 = -14, BZ0 = -13, BZ1 = -9;
    V.box(BX0, BX1, 7, 7, BZ0, BZ1, (x, y, z) => hash3(x, y, z) < .25 ? WB : WBl, 0);
    for (const [x, z] of [[BX0, BZ0], [BX1, BZ0], [BX0, BZ1], [BX1, BZ1]]) V.box(x, x, 0, 6, z, z, WB, 0);
    V.box(BX0, BX1, 2, 2, BZ0, BZ1, WB, 0);
    crate(V, BX0 + 1, 3, BZ0, 4, { frame: 0x6a4a2e, plank: 0x9a7048, plankD: 0x8a6240, nail: 0xb8b8c4 });
    V.box(BX1 - 2, BX1, 8, 9, BZ1, BZ1 + 1, MT, 0, GL); V.box(BX1 - 1, BX1 - 1, 9, 9, BZ1 + 2, BZ1 + 3, MTd, 0); V.set(BX1 - 1, 10, BZ1, MTd, 0);
    V.box(BX0 + 7, BX0 + 9, 8, 8, BZ1 - 1, BZ1 - 1, 0x6a4428, 0); V.box(BX0 + 6, BX0 + 6, 8, 9, BZ1 - 2, BZ1, MT, 0, GL); // hammer
    V.box(BX0 + 1, BX0 + 1, 8, 8, BZ0 + 1, BZ0 + 1, 0xb88a2a, 0, GL); V.box(BX0 + 1, BX0 + 1, 9, 11, BZ0 + 1, BZ0 + 1, 0x4a4a52, 0); V.box(BX0 + 1, BX0 + 2, 12, 12, BZ0 + 1, BZ0 + 1, 0x4a4a52, 0);
    V.box(BX0 + 2, BX0 + 3, 11, 11, BZ0 + 1, BZ0 + 2, 0xb88a2a, 0, GL); V.box(BX0 + 2, BX0 + 3, 10, 10, BZ0 + 1, BZ0 + 2, 0xfff0b0, 0, E3); // lamp
    // the storm coil: riveted base, copper windings, a polished sphere crackling
    boxf(V, 16, 21, 0, 2, -13, -8, (x, y, z) => (y === 2 && (x === 16 || x === 21) && (z === -13 || z === -8)) ? 0x9a9aa8 : 0x3a3a44, (x, y, z) => (y === 2 && (x === 16 || x === 21)) ? GL : 0);
    V.box(18, 19, 3, 13, -11, -10, (x, y) => y % 2 ? 0xe8a060 : 0xc0703a, GL);
    V.box(17, 20, 4, 4, -12, -9, 0x9a9aa8, 0, GL); V.box(17, 20, 12, 12, -12, -9, 0x9a9aa8, 0, GL);
    blob(V, 19, 16.5, -10, 2.7, 2.7, 2.7, (x, y) => y > 17 && x < 19 ? 0xf4f6fb : 0xc8ccd8, GL, 0, 1);
    // brass gears: a big one standing, a small one on the floor
    const gear = (cx, cy, z0, z1, r, teeth, col, colD) => {
      for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 1); x++) for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 1); y++) {
        const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
        const tooth = Math.cos(an * teeth) > .35 ? 1.3 : 0;
        if (d > r + tooth || d < r * .25 || y < 0) continue;
        if (d < r - 1.2 && d > r * .45 && Math.abs(Math.sin(an * 2)) > .45) continue; // spokes
        for (let z = z0; z <= z1; z++) V.set(x, y, z, d < r * .45 ? colD : (z === z1 && d > r - .8 ? col : hash3(x, y, z) < .2 ? colD : col), 0, GL);
      }
    };
    gear(19.5, 5.6, 2, 3, 4.4, 8, 0xd4a640, 0xa8822a);
    for (let x = 14; x <= 21; x++) for (let z = 7; z <= 12; z++) { const d = Math.hypot(x + .5 - 17, z + .5 - 9.5), an = Math.atan2(z + .5 - 9.5, x + .5 - 17); if (d <= 2 + (Math.cos(an * 6) > .3 ? .9 : 0) && d > .7) V.set(x, 0, z, d > 1.8 ? 0xb88a2a : 0xd4a640, 0, GL); }
    // a red toolbox front left, bolts on the floor
    V.box(-21, -16, 0, 2, 6, 8, (x, y) => y === 2 ? 0xa83630 : 0xc8443a, 0);
    V.box(-20, -20, 3, 4, 7, 7, 0x5a5c66, 0); V.box(-17, -17, 3, 4, 7, 7, 0x5a5c66, 0); V.box(-19, -18, 4, 4, 7, 7, 0x5a5c66, 0);
    V.set(-14, 0, 10, 0x9a9aa8, 0, GL); V.set(-12, 0, 8, 0x9a9aa8, 0, GL);
    // a copper steam pipe at the back
    V.box(11, 12, 0, 7, -14, -13, (x, y) => y % 4 === 3 ? 0x9a5a2a : 0xc0703a, GL); V.box(11, 12, 8, 8, -14, -11, 0xc0703a, GL); V.box(10, 13, 8, 8, -11, -11, 0x9a5a2a, GL);
  },
  glows: [{ at: [19, 16.5, -10], r: .36, color: 0xbfe0ff, a: .45, flicker: .3 }, { at: [-20.5, 10.5, -11.5], r: .18, color: 0xffe0a0, a: .4, flicker: .05 }],
  particles: [
    { kind: 'spark', at: [19, 16.5, -10], spread: [8, 8, 7], count: 7, chance: .55, size: .9, speed: 1.4, colors: 'storm' },
    { kind: 'smoke', at: [11.5, 9, -10], spread: [1.5, 1, 1.5], count: 4, rise: 10, size: 1.6, speed: .8, colors: [0xf0f0f4, 0xdedee6], emissive: 0 },
  ],
});

// ================================================================ BRAMBLE: Knight's Glade (nature)
VOX.defineEnv('knight_glade', {
  name: "Knight's Glade", hero: 'bramble_knight', element: 'nature',
  build(V) {
    const G = [0x4f9a3a, 0x5fae44, 0x70c04e], FL = [0xf6f2e0, 0xffd84a, 0xff9ac0, 0x9ac0ff];
    const EARTH = { soil: 0x5a3e26, soilD: 0x4a321e, earth: 0x7a5434, earthD: 0x5a3a22, stone: 0x8a8678, stoneL: 0xa4a090, deep: 0x4a3424, deepD: 0x3e2c1e };
    const earth = earthSide(EARTH, 9);
    ground(V, {
      seed: 17, top: (x, z) => { if (free(x, z, 7) && hash3(x, 21, z) < .07) return FL[Math.floor(hash3(x, 22, z) * 4)]; return patchy(x, z, 18, G, 0); },
      lip: (x, y, z) => hash3(x, y, z) < .5 ? G[0] : 0x3f8a32, side: (x, y, z) => { const root = y < -2 && y > -6 && (Math.abs(Math.sin(x * .7 + z * .9) * 3 + y + 4) < .6); return root ? 0x3e2a18 : earth(x, y, z); },
    });
    // the knight's banner: green, gold trim, a leaf
    const BG = 0x2f7a36, BGd = 0x22602a, GO = 0xe8c050, CR = 0xf0e6c0;
    banner(V, -23, -12, 25, [
      'ggggggggg', 'gbbbbbbbg', 'gbbbcbbbg', 'gbbcccbbg', 'gbcccccbg', 'gbcccccbg', 'gbbcccbbg', 'gbbbcbbbg',
      'gbbbcbbbg', 'gbbbbbbbg', 'gbbbbbbbg', 'ggbbbbbgg', 'gg.bbb.gg', 'g...b...g',
    ], { g: [GO, GL], b: BG, c: CR }, { pole: 0x6a4a2e, poleD: 0x4e3622, knob: GO, finial: (x, top, z) => {
      V.box(x, x + 1, top + 1, top + 1, z, z + 1, GO, 0, GL); V.box(x, x + 1, top + 2, top + 3, z, z + 1, 0xd8dce6, 0, GL); V.set(x, top + 4, z, 0xf4f6fb, 0, GL);
    } });
    for (let y = 0; y < 7; y++) V.set(-22 + (y & 1), y, -10, BGd, 0); // a vine climbing the pole
    // an oak at the back right
    V.box(18, 20, 0, 10, -12, -10, (x, y, z) => hash3(x, y, z) < .3 ? 0x5a3a22 : 0x6e4a2c, 0);
    for (const [x, z] of [[17, -11], [21, -11], [19, -9], [19, -13]]) V.set(x, 0, z, 0x5a3a22, 0);
    V.box(21, 23, 9, 9, -11, -11, 0x6e4a2c, 0); V.box(15, 17, 10, 10, -11, -11, 0x6e4a2c, 0);
    blob(V, 19, 16, -10.5, 7, 5.2, 5.6, (x, y, z) => { const top = y > 18; return hash3(x, y, z) < .2 ? 0x3f8a32 : top ? (hash3(x, y + 1, z) < .5 ? 0x7cc855 : 0x66b048) : hash3(x, y + 2, z) < .5 ? 0x4e9a3a : 0x5aa842; }, 0, .25, 9);
    // a bramble bush with berries and thorns
    blob(V, 19.5, 2, 7, 3.4, 2.6, 2.8, (x, y, z) => { const h = hash3(x, y, z); return h < .08 ? 0xc8384a : h < .14 ? 0x6a2a5a : h < .5 ? 0x2f6a2a : 0x3f7f32; }, (x, y, z) => hash3(x, y, z) < .14 ? GL : 0, .25, 4);
    for (const [x, y, z] of [[16, 3, 7], [23, 2, 6], [19, 5, 5], [21, 4, 9], [17, 1, 10]]) V.set(x, y, z, 0xd8c8a0, 0);
    // a mossy boulder with a sapling
    rock(V, -19.5, 7.5, 3, 2.4, 4, [0x7a776c, 0x8a8678, 0xa4a090], [0x5fae44, 0x70c04e]);
    V.set(-20, 5, 7, 0x5a3a22, 0); V.set(-20, 6, 7, 0x5a3a22, 0); V.set(-21, 7, 7, 0x7cc855, 0); V.set(-19, 7, 7, 0x66b048, 0); V.set(-20, 7, 7, 0x7cc855, 0);
    // red toadstools by the oak roots
    for (const [x, z, h] of [[14, -8, 2], [13, -6, 1], [22, -7, 1]]) { V.box(x, x, 0, h, z, z, 0xf0e8d0, 0); V.box(x - 1, x + 1, h + 1, h + 1, z - 1, z + 1, (X, Y, Z) => (X + Z) & 1 ? 0xd83a3a : 0xf6f2e0, 0); }
    tufts(V, 50, 23, [0x4f9a3a, 0x86d05a], (x, z) => free(x, z), 2);
  },
  particles: [
    { kind: 'rise', at: [-1, 4, -2], spread: [42, 6, 22], count: 9, rise: 12, size: .8, speed: .35, colors: [0xfff07a, 0xffe0a0, 0xd8ff8a], emissive: 1 },
    { kind: 'fall', at: [17, 24, -8], spread: [16, 4, 10], count: 6, rise: 24, size: .9, speed: .45, colors: [0x7cc855, 0x5aa842, 0xa8d860], emissive: 0 },
  ],
});
})();
