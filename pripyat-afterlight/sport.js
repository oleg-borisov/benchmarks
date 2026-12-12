/*
 * Lazurny and Avanhard. Map outlines © OpenStreetMap contributors (ODbL),
 * https://www.openstreetmap.org/copyright : w84141808 and w84141566.
 * Dimensions of the elevations, colours and damage are an interpretation.
 * Photo references (not included as textures):
 * https://commons.wikimedia.org/wiki/File:Swimming_Pool_Building_2_(out)-Pripyat.jpg
 * https://commons.wikimedia.org/wiki/File:Swimming_Pool_Building_3_(out)-Pripyat.jpg
 * https://commons.wikimedia.org/wiki/File:Swimming_Pool_Clock_(outdoor)_Pripyat.jpg
 * https://commons.wikimedia.org/wiki/File:Avanhard_Stadium_(Pripyat)_terrace.jpg
 * https://commons.wikimedia.org/wiki/File:Pripjat_2019_25.jpg
 */
window.buildSports = function buildSports(b) {
  'use strict';
  const buildings = window.PRIPYAT_MAP.buildings;
  const chalk = 0xe6e1d3, ivory = 0xcfcbba, ash = 0xb5b0a1, trim = 0x726f61;
  const stone = 0x787561, steel = 0x494843, tar = 0x3e403c, rust = 0x985e43;
  const ink = 0x252928, enamel = 0x637777;
  const panes = [0x344748, 0x43595f, 0x61716d, 0x334347, 0x63767b, 0x2d3f41];
  const skins = [ivory, 0xdcd7c7, 0xd5cfbc, 0xc3bca9, 0xd3cdbf];
  let seed = 26041986;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand() * a.length)];

  // Derive the local axes from an edge of the mapped footprint. Coordinates
  // are in that building's frame, not aligned with the world grid.
  function frame(name, start, end) {
    const pts = buildings.find(q => q.landmark === name).points;
    const [x0, z0] = pts[start], [x1, z1] = pts[end];
    const yaw = Math.atan2(z0 - z1, x1 - x0);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const X = (u, v) => x0 + u * c + v * s;
    const Z = (u, v) => z0 - u * s + v * c;
    const box = (u, y, v, w, h, d, color, mat = 'concrete', ry = 0, rx = 0, rz = 0) =>
      b.box(X(u, v), y, Z(u, v), w, h, d, color, mat, yaw + ry, rx, rz);
    const rod = (u, y, v, q, t, p, r, color, mat = 'metal', sides = 6) =>
      b.rod(X(u, v), y, Z(u, v), X(q, p), t, Z(q, p), r, color, mat, sides);
    const block = (u, v, w, d) => b.block(X(u, v), Z(u, v), w, d, yaw);
    return {box, rod, block};
  }

  function pool() {
    // The clock facade faces the pedestrian apron, i.e. local +X.
    const {box, rod, block} = frame('pool', 8, 7);
    function mass(x0, x1, z0, z1, h, tint) {
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      const w = x1 - x0, d = z1 - z0;
      box(x, h / 2, z, w, h, d, tint, 'plaster');
      box(x, .41, z, w + .1, .82, d + .1, stone, 'stone');
      box(x, h - .37, z, w + .09, .64, d + .09, ivory);
      box(x, h + .05, z, w + .35, .19, d + .35, tar, 'metal');
      block(x, z, w, d);
    }
    mass(0, 19.3, 0, 35.33, 14.2, 0xcfcabc);
    mass(19.3, 22.8, 0, 35.33, 11.6, ash);
    mass(22.8, 33.74, 0, 38.23, 12.35, 0xdad7c9);
    mass(22.8, 29.56, 38.23, 49.88, 6.7, ivory);
    mass(22.8, 41.06, 49.88, 56.53, 7.5, 0xc9c5b7);

    // Flip world coordinates for the narrow helper below: increasing u is
    // left to right when facing this wall. P is distance out from the wall.
    const face = (u, y, p, w, h, d, tint, mat = 'concrete') =>
      box(33.74 + p, y, 19.12 - u, d, h, w, tint, mat);

    // Broken steel window walls with recessed black openings, transoms,
    // a few crooked rails and intermittent reflective panes.
    function glazing(x, z0, len, bottom, top, count, rows, side) {
      const step = len / count, dy = (top - bottom) / rows;
      const mid = z0 + len / 2, my = (top + bottom) / 2;
      box(x + side * .06, my, mid, .1, top - bottom, len, ink, 'dark');
      for (let j = 0; j < count; j++) {
        const z = z0 + step * (j + .5);
        for (let k = 0; k < rows; k++) {
          const y = bottom + dy * (k + .5);
          const intact = rand() > (k < 2 ? .54 : .24);
          if (intact)
            box(x + side * .124, y, z, .04, dy - .065, step - .07, pick(panes), 'glass');
          else if (rand() > .54)
            box(x + side * .137, y + dy * .322, z, .035, dy * .24, step * .8,
              pick([0x687579, 0x505751]), 'glass', 0, (rand() - .5) * .39);
          else if (side > 0 && (j + k) % 4 === 1)
            rod(x + .16, y + dy * .47, z - step * .49,
              x + .19, y - dy * .26, z + step * .475, .029, trim, 'metal');
        }
      }
      for (let j = 0; j <= count; j++) {
        const major = j % 4 === 0;
        box(x + side * (major ? .24 : .185), my, z0 + j * step,
          major ? .235 : .08, top - bottom + .07, major ? .17 : .069,
          major ? trim : pick([steel, 0x5d594e, 0x736750]), 'metal');
      }
      for (let k = 0; k <= rows; k++)
        box(x + side * .211, bottom + k * dy, mid, .08, k % 2 ? .069 : .11, len, steel, 'metal');
      box(x + side * .2, bottom - .105, mid, .56, .21, len + .24, ash);
      box(x + side * .19, top + .129, mid, .56, .25, len + .36, trim);
    }
    glazing(33.74, 6.3, 25.6, 4.65, 10.36, 24, 6, 1);
    glazing(0, 2.45, 30.2, 4.12, 12.25, 28, 7, -1);

    // Pale precast end walls and thin vertical seams between slabs.
    for (const [z, dir, w, h] of [[0, -1, 19.3, 14.2], [35.33, 1, 19.3, 14.2]]) {
      for (let i = 0; i < 6; i++) {
        box((i + .5) * w / 6, h / 2, z + .057 * dir, w / 6 - .03, h - .42, .11, pick(skins), 'plaster');
        box(.2 + i * w / 6, 2.44, z + .14 * dir, .1, 3.36, .12, trim, 'metal');
      }
      for (let j = 1; j <= 4; j++)
        box(9.65, j * 2.95, z + .12 * dir, w, .054, .05, trim);
      for (let i = 0; i < 9; i++) {
        box(1.05 + i * 2.14, 2.07, z + .15 * dir, 1.52, 1.42, .08, pick(panes), 'glass');
        box(1.05 + i * 2.14, 2.07, z + .213 * dir, .062, 1.49, .067, trim, 'metal');
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        face(sign * (13.94 + i * 2.08), 6.35, .05, 2.055, 10.89, .095, pick(skins), 'plaster');
      for (let j = 0; j < 5; j++)
        face(sign * 15.92, 1.36 + j * 2.16, .099, 6.12, .046, .044, trim);
      face(sign * 12.89, 7.61, .22, .29, 6.57, .33, ash);
      face(sign * 18.8, 6.06, .25, .138, 11.7, .14, trim, 'metal');
      for (let i = 0; i < 5; i++) {
        const u = sign * (6.51 + i * 2.42);
        face(u, 2.24, .12, 2.06, 1.82, .11, tar, 'metal');
        face(u, 2.21, .19, 1.85, 1.61, .06, pick(panes), 'glass');
        face(u, 2.25, .26, .084, 1.76, .11, trim, 'metal');
        face(u, 1.29, .21, 2.15, .16, .44, ash);
      }
    }
    face(0, 11.38, .1, 37.76, 1.53, .2, chalk, 'tile');
    face(0, 4.18, .155, 37.95, .51, .28, ivory);
    face(0, 3.91, .21, 37.95, .08, .35, steel, 'metal');

    // Entrance platform, battered white canopy and the large clock, whose
    // hands no longer turn. Their position is illustrative, not a timestamp.
    for (let j = 0; j < 5; j++)
      face(-.06, .086 + j * .085, 2.47 - j * .175, 9.18, .172 + j * .17, 5.12 - j * .35,
        j === 4 ? ash : 0x95927e, 'stone');
    block(36.24, 19.18, 5.03, 9.18);
    face(0, 2.34, .18, 8.04, 2.99, .32, ink, 'dark');
    for (let j = 0; j < 8; j++) {
      const u = (j - 3.5) * .98;
      face(u - .48, 2.36, .39, .097, 2.92, .13, pick([trim, steel, enamel]), 'metal');
      if (j !== 3 && j !== 4)
        face(u, 2.44, .36, .87, 2.55, .058, pick(panes), 'glass');
    }
    for (const sign of [-1, 1]) {
      face(sign * 4.08, 2.49, 3.01, .36, 3.36, .38, ash);
      face(sign * 4.46, 1.18, 2.92, .125, .78, 3.79, 0x867e64, 'stone');
    }
    face(0, 3.77, 1.94, 10.34, .38, 4.21, trim);
    face(0, 4.19, 3.98, 10.43, .64, .25, chalk, 'tile');
    face(0, 4.56, 2.02, 10.6, .125, 4.31, steel, 'metal');
    for (let i = 0; i < 4; i++) face(i * 3.42 - 5.14, 4.21, 4.125, .045, .63, .055, trim);
    const pivot = 8.03;
    const disk = (offset, thickness, radius, color) =>
      rod(33.74 + offset, pivot, 19.12, 33.74 + offset + thickness, pivot, 19.12, radius, color, 'metal', 36);
    face(0, pivot, .34, 1.61, .36, .4, steel, 'metal');
    disk(.51, .29, 1.43, 0x665442);
    disk(.79, .085, 1.31, 0x302d28);
    disk(.88, .072, .165, ash);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const length = i % 3 ? .13 : .21;
      rod(34.637, pivot + Math.cos(a) * 1.19, 19.12 + Math.sin(a) * 1.19,
        34.637, pivot + Math.cos(a) * (1.19 - length), 19.12 + Math.sin(a) * (1.19 - length),
        .035, 0x96836a);
    }
    rod(34.67, pivot, 19.12, 34.67, pivot + .82, 19.91, .075, 0xb0a28b);
    rod(34.7, pivot, 19.12, 34.7, pivot + .68, 18.74, .087, 0x8c7c66);
    // Offset connecting wing and a lower, narrower annex on the corner.
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 7; i++) {
        const x = 24.21 + 2.5 * i;
        box(x, 2.2 + j * 3.34, 56.6, 1.74, 1.84, .09, ink, 'dark');
        box(x, 2.19 + j * 3.34, 56.68, 1.58, 1.68, .1, pick(panes), 'glass');
        box(x, 2.17 + j * 3.34, 56.76, .077, 1.79, .09, steel, 'metal');
      }
    }
    glazing(29.56, 38.55, 10.61, 3.38, 5.6, 9, 2, 1);
  }
  function grandstand() {
    const {box, rod, block} = frame('grandstand', 7, 0);
    const w = 126.29, center = 59.04;
    const wood = [0x88816c, 0x726651, 0x8c8167, 0x515747, 0x655844, 0x76715b];
    const metals = [rust, 0x835338, 0x695345, 0x764633, 0x664732];
    block(w / 2, -8.67, w, 17.34);
    block(center, -20.32, 36.88, 6.29);
    // One bank of stepped terraces on the north edge of the oval.
    box(w / 2, .38, -8.6, w, .76, 17.2, ash, 'stone');
    box(w / 2, 2.25, -13.6, w, 4.5, 7.24, 0x706f61);
    const runs = 11, rise = .34, tread = .91;
    for (let j = 0; j < runs; j++) {
      const top = .96 + rise * j, z = -tread * (j + .5);
      box(w / 2, top * .5, z, w, top, tread, pick([ash, stone, 0x938e7c, 0xaaa18d]), 'stone');
      box(w / 2, top - .02, z + .44, w, .064, .09, 0x817d6a);
      // Interrupted flights, worn timber planks, some now completely gone.
      for (let i = 0; i < 16; i++) {
        const pitch = w / 16;
        const x = (i + .5) * pitch;
        const len = pitch - (i % 2 ? 1.42 : .48);
        const intact = rand();
        if (intact > .13) {
          const tilt = intact < .22 ? (rand() - .5) * .072 : 0;
          box(x, top + .376, z, len, .09, .32, pick(wood), 'wood', 0, 0, tilt);
          if (intact > .28) box(x, top + .63, z - .29, len, .18, .066, pick(wood), 'wood', 0, 0, tilt);
        }
        for (const sign of [-1, 1]) {
          const px = x + sign * len * .38;
          box(px, top + .19, z, .08, .42, .24, pick(metals), 'rust');
          if (intact > .2 && i % 2)
            box(px, top + .37, z - .25, .055, .731, .055, pick(metals), 'rust', 0, -.14);
        }
      }
    }

    // Projecting rear lintel and the low aisle rail.
    box(w / 2, 4.54, -13.65, w + .1, .32, 7.39, ivory);
    box(w / 2, 4.35, -10.14, w, .11, .26, trim);
    for (let i = 0; i < 25; i++) {
      const x = (i + .5) * w / 25;
      box(x, 2.19, -17.32, 4.53, 3.93, .26, pick(skins), 'plaster');
      box(x, 2.54, -17.49, 3.17, 1.18, .13, pick(panes), 'glass');
      box(x, 2.54, -17.59, .08, 1.2, .09, steel, 'metal');
      if (i < 8 || i >= 16) {
        box(x, 5.13, -16.98, 4.99, .9, .29, pick([ash, ivory, 0xcac1ab]));
        box(x, 5.62, -16.98, 5.06, .09, .42, trim, 'metal');
      }
    }
    for (let i = 0; i <= 42; i++) {
      const x = i * w / 42;
      rod(x, .12, -.16, x + (rand() - .5) * .12, 1.51, -.16, .052, pick(metals), 'rust');
      if (i !== 42) {
        if (rand() > .11) rod(x, 1.51, -.16, x + w / 42, 1.51, -.16, .052, rust, 'rust');
        if (rand() > .27) rod(x, .82, -.16, x + w / 42, .82, -.16, .034, trim, 'rust');
      }
    }
    for (let i = 0; i <= 8; i++) {
      const x = .24 + i * (w - .48) / 8;
      rod(x, 1.84, -.32, x, 5.37, -9.83, .052, rust, 'rust');
      for (const t of [.01, .5, .99]) {
        const y = 1.84 + t * 3.53, z = -.32 - t * 9.51;
        rod(x, y - .96, z, x, y, z, .054, pick(metals), 'rust');
      }
    }

    // Raised central press box. Exaggerate the alternating pale fascia and
    // black openings just enough to retain the stepped profile through the trees.
    box(center, 3.57, -20.28, 36.84, 7.14, 6.28, 0xa59c8b);
    box(center, 5.76, -16.34, 36.74, 2.37, 5.43, 0xc2bba9, 'plaster');
    box(center, 6.22, -13.56, 35.36, 1.27, .14, ink, 'dark');
    for (let i = 0; i < 16; i++) {
      const x = center + (i - 7.5) * 2.2;
      if (i % 3 !== 2)
        box(x, 6.21, -13.47, 2.05, 1.18, .07, pick(panes), 'glass');
      box(x - 1.1, 6.2, -13.34, .095, 1.46, .22, trim, 'metal');
      box(x, 5.12, -13.39, 2.17, .81, .39, pick(skins), 'tile');
      if (i % 2) box(x - 1.1, 5.86, -11.9, .37, 2.44, .42, pick(skins));
    }
    box(center, 7.11, -17.4, 38.25, .47, 13.11, chalk);
    box(center, 7.39, -17.4, 38.41, .15, 13.31, tar, 'metal');
    box(center, 8.67, -16.65, 24.7, 2.49, 9.53, 0x959387, 'plaster');
    box(center, 8.85, -11.81, 24.38, 1.99, .19, ink, 'dark');
    for (let i = 0; i < 19; i++) {
      const x = center + (i - 9) * 1.274;
      if (rand() > .58) box(x, 8.86, -11.68, 1.15, 1.78, .12, pick(panes), 'glass');
      box(x - .63, 8.81, -11.61, i % 3 ? .076 : .182, 2.2, .17, pick([trim, steel, enamel]), 'metal');
    }
    box(center, 9.05, -11.51, 24.34, .067, .15, steel, 'metal');
    box(center, 7.81, -11.49, 25.13, .52, .94, 0xe3dcc1);
    box(center, 9.99, -15.96, 27.1, .54, 13.78, chalk);
    box(center, 10.36, -15.96, 27.32, .23, 13.88, tar, 'metal');
    box(center, 9.84, -8.96, 27.39, .105, .29, trim, 'metal');
    for (let i = 0; i < 12; i++)
      box(center + (i - 5.5) * 2.23, 9.65, -10.55, .106, .17, 3.39, trim, 'metal');
    for (const dx of [-17, -10.27, -4.18, 3.96, 10.7, 16.8]) {
      const base = Math.abs(dx) > 14 ? 7.45 : 10.47;
      rod(center + dx, base, -13.55, center + dx + rand() * .28, base + 3.65, -13.44, .045, rust, 'rust');
    }
    rod(center, 10, -14.56, center, 15.58, -14.56, .088, trim, 'metal');
    rod(center - 2.73, 10.49, -14.56, center, 14.13, -14.56, .037, steel);
    rod(center + 2.73, 10.49, -14.56, center, 14.13, -14.56, .037, steel);
  }
  pool();
  grandstand();
};
