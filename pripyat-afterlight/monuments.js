/*
 * The civic centre, in metres. +Z is the front of each building.
 *
 * Plan envelopes and the open pergola follow © OpenStreetMap contributors,
 * https://www.openstreetmap.org/copyright (ODbL): r9198635, w357266685,
 * w205936235, w776612520, w278811217, r4122139. Heights, glazing and deterioration are
 * an interpretation, not surveyed or historical measurements. No photo textures.
 *
 * Exterior references, on https://commons.wikimedia.org/wiki/File:
 * Palace_of_Culture_Front.jpg, Community_Center_Pripyat,_Ukraine_(11383813125).jpg,
 * Hotel_Polissya.JPG, Pripyat_Hotel_Polissya_2009.jpg,
 * Chernobyl_Exclusion_Zone_(2015)_59.JPG,
 * Chernobyl_Exclusion_Zone_(2015)_61.JPG, Pripjat_Panorama.jpg,
 * Pripet,_2008_-_panoramio.jpg, An_overview_of_Pripyat_(02710149).jpg.
 */
(() => {
  'use strict';
  const ash = 0xc3bca9, shell = 0xe9dfca, edge = 0x827a6a;
  const metal = 0x52483f, rust = 0x975338, night = 0x262522;
  const slab = 0xb9b29f, tar = 0x454239;

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Strokes of freestanding steel letters on the roofs. Each vertex is a
  // column/row pair on a 6 × 9 grid, starting at the bottom left.
  const strokes = {
    'А': '003960 1454', 'Г': '000969', 'О': '100108195968615010', 'Т': '0969 3930',
    'Е': '69090060 0555', 'Л': '00296960', 'Ь': '09005061645505',
    'П': '00096960', 'І': '3039 1050 1959', 'С': '6859190801105061',
    'Я': '60691908061464 0034', 'И': '09006960', 'Н': '0009 6069 0565',
    'Э': '0819596861501001 2565', 'Д': '12295952 00026260',
    'В': '0009596866540564615000', 'Р': '00095968655404',
    'Ц': '09026269 6260', 'К': '0009 690560', 'У': '093469 3410',
    'Ы': '09003041443505 6960'
  };

  function rooftop(b, text, x, y, z, width, height, paint, lean = 0, weight = .13) {
    const pitch = width / text.length, thick = weight * height;
    b.box(x, y - .12, z - .1, width + .32, .12, .15, metal, 'rust');
    for (let i = 0; i < text.length; i++) {
      const glyph = strokes[text[i]];
      if (!glyph) continue;
      const left = x + (i - text.length / 2 + .16) * pitch;
      for (const stroke of glyph.split(' ')) {
        let px, py;
        for (let j = 0; j < stroke.length; j += 2) {
          const sy = y + Number(stroke[j + 1]) / 9 * height;
          const sx = left + Number(stroke[j]) / 6 * pitch * .68 + lean * (sy - y);
          if (j) {
            b.box((sx + px) / 2, (sy + py) / 2, z,
              Math.hypot(sx - px, sy - py) + thick * .61, thick, .16,
              paint, 'metal', 0, 0, Math.atan2(sy - py, sx - px));
          }
          px = sx;
          py = sy;
        }
      }
      const foot = left + pitch * .34;
      b.rod(foot, y - .45, z - .1, foot, y + .14, z - .1, .035, metal, 'rust');
      if (!(i % 2)) b.rod(foot, y - .46, z - 1.1, foot, y + height * .76, z - .11, .036, metal, 'rust');
    }
  }

  function railing(b, left, right, y, z, height, interval, painted = false) {
    const n = Math.ceil((right - left) / interval);
    for (let i = 0; i <= n; i++) {
      const x = left + (right - left) * i / n;
      b.box(x, y + height / 2, z, .044, height, .044, painted ? ash : metal, 'rust');
    }
    for (const h of [height * .38, height * .76, height]) {
      b.box((left + right) / 2, y + h, z, right - left, .045, .05,
        painted && h === height ? shell : rust, 'rust');
    }
  }

  // Shallow variations in relief break up long surfaces and catch grazing sun.
  function runnels(b, r, left, right, top, z, n, length, palette) {
    for (let i = 0; i < n; i++) {
      const h = (.09 + .91 * r() ** 2) * length;
      b.box(left + (right - left) * r(), top - h / 2, z + r() * .003,
        .018 + r() ** 3 * .15, h, .012,
        palette[Math.floor(palette.length * r())], 'concrete');
    }
  }

  function stair(b, x, front, w, rise, n) {
    const tread = .37, end = front + n * tread;
    for (let i = 0; i < n; i++) {
      const h = rise * (n - i) / n;
      b.box(x, h / 2, front + (i + .5) * tread, w, h, tread + .003,
        i % 3 ? 0xb4a897 : 0x948675, 'stone');
      b.box(x, h - .027, front + (i + 1) * tread, w, .054, .05,
        0xd6c6ab, 'stone');
    }
    for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + .18);
      b.box(sx, rise * .28, (front + end) / 2, .37, rise * .56, end - front, slab, 'brick');
      b.box(sx, rise * .56 + .4, (front + end) / 2, .42, .84,
        Math.hypot(rise * .84, end - front), ash, 'stone', 0, Math.atan2(rise * .84, end - front));
    }
    b.block(x, (front + end) / 2, w + .8, end - front);
  }

  window.buildPolissya = function buildPolissya(b) {
    const r = random(1981);
    const W = 51.1, D = 13.43, X = W / 2, Z = D / 2;
    const step = W / 16, base = 4.65, floor = 3.04, top = base + 5 * floor;
    const ribTop = top + 3.86, roof = ribTop + 3.08;
    const panes = [0x536269, 0x738087, 0x434d52, 0x3e4444, 0x273337, 0x69787c];
    const stain = [0xa99984, 0xb1a990, 0xa39e86, 0x8c816e];
    const plaster = [0xe3dbc7, 0xeee7d7, 0xddd4c2, 0xe8e0cd];

    // Ground floor sits a bay in from the slab, supported on piers.
    b.box(0, .39, 0, W, .78, D, 0xb69b87, 'brick');
    b.box(0, .84, 0, W + .09, .2, D + .09, ash, 'stone');
    b.box(-1.6, 2.69, -1.03, W - 3.65, 3.58, D - 2.42, 0x38352f, 'dark');
    b.box(0, base - .21, 0, W, .42, D, ash, 'concrete');
    b.block(0, 0, W, D);
    for (let i = 0; i <= 8; i++) {
      b.box((i - 4) * 6.2, 2.6, Z - .69, .58, 3.55, .66, 0xcfcab7, 'concrete');
      if (i < 8) b.box((i - 3.5) * 6.2, 2.7, Z - 2.19, 5.2, 2.5, .15, 0x484742, 'glass');
    }
    for (const z of [-5.9, -.17, 5.9]) b.box(X - .55, 2.59, z, .72, 3.58, .72, ash);
    railing(b, -25.3, 25.3, .92, Z - .1, .8, 2.94, true);

    // Recesses: the continuous dark backing also shows through missing panes.
    b.box(0, base + 7.6, -.02, W - .36, 15.2, D - 1.19, night, 'dark');
    for (const s of [-1, 1]) {
      b.box(s * (X - .21), base + 7.6, 0, .42, 15.2, D, shell, 'concrete');
      for (let j = -5; j <= 5; j++) {
        b.box(s * (X + .013), 12.25, j * 1.15, .026, 15.16, .025, 0xb0a893);
      }
    }
    // The rear is more muted; the end walls have no regular room windows.
    b.box(0, base + 7.6, -Z + .32, W - .8, 15.2, .53, 0xd2cbb8, 'concrete');
    for (let i = 0; i <= 16; i++) {
      const x = step * (i - 8);
      const w = (step - 2) * (i === 0 || i === 16 ? .5 : 1);
      const off = i === 0 ? w / 2 : i === 16 ? -w / 2 : 0;
      b.box(x + off, base + 7.6, Z - .33, w, 15.2, .66,
        plaster[Math.floor(r() * 4)], 'concrete');
      if (i === 16) break;
      const cx = x + step / 2;
      for (let j = 0; j <= 5; j++) {
        const y = base + floor * j + (j === 0 ? .329 : j === 5 ? -.322 : 0);
        b.box(cx, y, Z - .331, 2.004, j === 0 || j === 5 ? .66 : 1.28,
          .66, plaster[Math.floor(r() * 4)], 'concrete');
        if (j === 5) break;
        const cy = base + floor * (j + .5);
        // Uneven timber frames, open lights and displaced side leaves.
        if (i === 2 || i === 3) {
          // The stair core interrupts the repetitive guest-room bays.
          b.box(cx, cy, Z - .26, 2.013, 1.78, .54, shell, 'concrete');
          b.box(cx - .28, cy, Z + .31, .75, 1.6, .108, night, 'dark');
          b.box(cx - .28, cy, Z + .386, .042, 1.6, .075, edge, 'wood');
          continue;
        }
        const hasLeft = r() > .39, hasRight = r() > .21;
        if (hasLeft) b.box(cx - .586, cy, Z - .416, .787, 1.69, .044, panes[Math.floor(r() * panes.length)], 'glass');
        if (hasRight) b.box(cx + .396, cy, Z - .408, 1.135, 1.69, .044, panes[Math.floor(r() * panes.length)], 'glass');
        b.box(cx - .192, cy, Z - .33, .108, 1.74, .132, r() < .28 ? 0x726251 : 0x956147, 'wood');
        b.box(cx + .405, cy + .44, Z - .36, 1.13, .058, .08, 0x8c8370, 'wood');
        b.box(cx, cy - .875, Z - .214, 2.04, .061, .536, edge, 'metal');
        if (!hasLeft && r() > .45) {
          const tilt = 1.08;
          const px = cx - .409, pz = Z - .032;
          b.box(px, cy, pz, .728, 1.624, .026, 0x485153, 'glass', tilt);
          for (const sign of [-1, 1]) {
            b.box(px + sign * .38 * Math.cos(tilt), cy, pz - sign * .38 * Math.sin(tilt),
              .06, 1.7, .081, 0x875c40, 'wood', tilt);
            b.box(px, cy + sign * .83, pz, .8, .063, .072, 0x80563e, 'wood', tilt);
          }
        }
        if (r() < .34) {
          b.box(cx + .38, cy + .636, Z - .375, 1.12, .336, .025, 0x222525, 'dark');
        }
        b.box(cx, cy, -Z + .016, 1.942, 1.8, .14, r() < .25 ? night : 0x445359, 'glass');
        b.box(cx - .178, cy, -Z - .084, .092, 1.79, .061, metal, 'metal');
      }
    }
    // Slender horizontal and vertical construction joints and a few missing
    // fascia panels. Recessed sills remain distinct from the streaking.
    for (let i = 0; i < 16; i++) {
      if (i === 2 || i === 3) continue;
      const x = step * (i - 8) + .32;
      b.box(x, base + 7.6, Z + .012, .023, 15.18, .018, 0x8c8272, 'concrete');
    }
    for (let i = 0; i <= 5; i++) {
      b.box(6.39, base + i * floor, Z + .015, 38.27, .034, .021, 0x898273, 'concrete');
    }
    b.box(-15.965, 12.21, Z + .134, 6.576, 15.36, .262, 0xddd5c5, 'concrete');
    for (const x of [-19.295, -12.64]) b.box(x, 15.13, Z + .194, .241, 21.3, .519, shell, 'concrete');
    for (let j = 0; j < 5; j++) runnels(b, r, -25, 25, base + floor * j + .61, Z + .008, 14, 1.05, stain);

    // Ribbed parapet and projecting service head. A narrow, dark slit every
    // other bay is visible in the vertical concrete flutes.
    b.box(0, (top + ribTop) / 2, 0, W, ribTop - top, D, 0xd5ccba, 'plaster');
    b.box(-15.965, ribTop + .92, .235, 6.664, 2.03, D - .3, shell, 'concrete');
    b.box(-15.965, ribTop + 2.012, .235, 6.92, .13, D + .15, tar, 'metal');
    b.box(0, ribTop + .018, 0, W + .16, .182, D + .14, tar, 'metal');
    b.box(11.76, ribTop + .158, 0, 27.58, .242, D, edge, 'concrete');
    b.box(1.635, ribTop + 1.52, -.08, 7.53, 3.04, D - .16, shell, 'concrete');
    b.box(11.65, ribTop + 1.54, -5.36, 26.95, 3.1, 2.67, 0x5c5143);
    for (let i = 0; i < 128; i++) {
      const x = (i - 63.5) * W / 128;
      const extra = x > -2.13 && x < 5.4 ? 3.02 : x > -19.295 && x < -12.64 ? 1.96 : 0;
      const h = ribTop - top + extra;
      b.box(x, top + h / 2, Z + .021, .162, h, .17,
        plaster[Math.floor(r() * 4)], 'concrete', .36);
      if (i % 15 === 7) b.box(x + .167, top + 1.06, Z + .115, .112, .759, .031, 0x373530, 'dark');
    }
    b.box(-18.18, top + 2.12, Z + .156, .716, 1.543, .114, night, 'dark');
    runnels(b, r, -25, 25, ribTop, Z + .119, 43, 3.69, stain);

    // Three open roof galleries. The end slab lifts over the right corner.
    for (const x of [5.66, 12.13, 18.55, 25.21]) {
      const lift = x > 24 ? 1.04 : 0;
      b.box(x, ribTop + (3.08 + lift) / 2, Z - .37, .672, 3.08 + lift, .754, ash, 'concrete');
      b.box(x, ribTop + 2.64 + lift / 2, -.55, .29, .45, D - 1.1, ash);
    }
    for (const z of [-6.36, -.04]) b.box(X - .29, ribTop + 2.02, z, .61, 4.22, .62, shell, 'concrete');
    b.box(X + .045, (top + 8.26) / 2, -.04, .28, top + 8.26, .6, 0xd9d3c3, 'concrete');
    b.box(8.17, roof - .31, 0, 20.6, .69, D, 0x756d61, 'concrete');
    b.box(8.17, roof - .31, Z + .013, 20.6, .695, .083, ash, 'concrete');
    b.box(8.17, roof + .074, 0, 20.64, .085, D + .09, tar, 'metal');
    b.box(22.02, roof + .216, 0, 7.22, .69, D, 0x7d7265, 'concrete', 0, 0, .15);
    b.box(22.02, roof + .216, Z + .012, 7.22, .693, .088, 0xc8b393, 'brick', 0, 0, .15);
    b.box(22.02, roof + .605, 0, 7.25, .085, D + .09, tar, 'metal', 0, 0, .15);
    b.box(X - .22, roof + .725, 0, .454, .72, D, shell, 'concrete');
    runnels(b, r, 4.68, 18.18, roof + .018, Z + .067, 22, .62, stain);
    rooftop(b, 'ГОТЕЛЬ ПОЛІССЯ', 10.245, roof + .58, Z - .36, 19.35, 1.46, 0x874432, 0, .164);
    return {width: W, depth: D, height: roof + 2.16};
  };

  window.buildEnergetik = function buildEnergetik(b) {
    const r = random(1972);
    const L = -13.71, R = 42.96, C = (L + R) / 2, W = R - L;
    const Z = 16.72, floor = 1.24, roof = 15.41;
    const stain = [0x9d8e75, 0x8c7c61, 0xac9681, 0xb9a890];
    const facade = [0xe3dbc9, 0xdcd1bb, 0xe9e0ca, 0xd5c9b0, 0xe8dbc4];
    const wall = () => facade[Math.floor(r() * facade.length)];

    // Fly tower, projecting corner fins, side entrance and the set-back theatre.
    b.box(-28.36, 7.47, -2.8, 29.27, 14.94, 27.64, 0xcec4af, 'concrete');
    b.box(-28.36, 15, -2.8, 29.38, .17, 27.74, tar, 'metal');
    b.box(-29.97, 17.91, -7.39, 26.04, 5.92, 18.37, 0xd7cfba, 'concrete');
    b.box(-29.97, 20.94, -7.39, 26.32, .19, 18.64, tar, 'metal');
    b.block(-28.36, -2.8, 29.27, 27.64);
    for (const x of [-42.82, -41.46, -18.47, -17.04]) {
      b.box(x, 10.74, 2.07, .36, 21.48, 1.98, ash, 'concrete');
      b.box(x, 21.48, 2.07, .47, .12, 2.08, edge, 'metal');
    }
    for (let i = 0; i < 10; i++) {
      const x = -41.52 + i * 2.86;
      b.box(x, 7.97, 11.07, .24, 13.9, .18, 0xb9ab8e, 'concrete');
      b.box(x + .18, 7.27, -16.69, .12, 14.5, .15, ash);
      if (i > 0 && i < 8) {
        b.box(x - 1.4, 3.08, 11.055, 2.53, 3.09, .11, night, 'dark');
        b.box(x - 1.4, 3.04, 11.153, .086, 3.14, .09, 0x736047, 'wood');
        b.box(x - 1.4, 4.12, 11.17, 2.55, .082, .103, edge, 'metal');
      }
    }
    b.box(-28.36, .51, 11.52, 29.28, 1.02, 1.08, 0xa58162, 'brick');
    b.box(-28.36, 1.06, 11.54, 29.42, .16, 1.23, ash);
    b.box(-31.52, 4.92, 12.08, 21.02, .38, 2.24, ash, 'concrete');
    b.block(-28.36, 11.55, 29.26, 1.14);
    stair(b, -31.4, 12.13, 17.6, 1.14, 7);
    for (const z of [-14.45, -10.14, 5.42, 8.67]) {
      b.box(-43.13, 2.02, z, .26, 2.88, 2.24, edge, 'metal');
      b.box(-43.31, 3.96, z, .79, .2, 2.95, slab);
      b.box(-43.14, 9.44, z, .28, 5.67, 1.38, 0x968d79, 'concrete');
    }
    runnels(b, r, -42, -14.1, 14.95, 11.03, 43, 6, stain);
    runnels(b, r, -41.1, -18.9, 20.98, 1.804, 21, 3.7, stain);

    // Recessed foyer. Outer columns pass in front of two open gallery levels.
    b.box(C, roof / 2, -4.31, W, roof, 24.79, 0xbeb39f, 'concrete');
    b.box(C, .52, 12.91, W, 1.04, 9.72, 0xb89270, 'brick');
    b.box(C, 1.12, 12.91, W + .08, .24, 9.91, 0xc1b499, 'stone');
    b.block(C, .59, W, 34.54);
    b.box(C, 2.85, 8.21, W - .56, 3.2, .28, 0x211e19, 'dark');
    b.box(C, 6.68, 8.23, W - 1.14, 3.3, .32, 0x352e26, 'dark');
    b.box(C, 9.97, 8.26, W - .72, 3.31, .46, 0xaf967d, 'concrete');
    for (let i = 0; i < 19; i++) {
      const x = L + (i + .5) * W / 19;
      b.box(x, 2.77, 8.428, 2.73, 2.92, .16, r() < .61 ? 0x293030 : 0x50443a, 'glass');
      b.box(x, 2.77, 8.52, .073, 2.94, .08, 0x625e56, 'metal');
      b.box(x, 3.61, 8.53, 2.8, .092, .074, 0x806e5b, 'metal');
      b.box(x, 6.58, 8.41, 2.55, 2.6, .13, r() < .7 ? 0x27241f : 0x555850, 'glass');
      if (i % 3 === 1 || i > 14) {
        b.box(x - .14, 9.58, 8.536, 1.42, 2.36, .177, 0x292621, 'dark');
        b.box(x - .1, 10.74, 8.629, 1.48, .1, .1, 0x6d6151, 'wood');
      }
      b.box(x + 1.45, 10.86, 8.515, .029, 3.66, .067, 0x8f7d68);
    }
    for (let i = 0; i <= 9; i++) {
      const x = L + .93 + i * (W - 1.86) / 9;
      b.box(x, 2.88, 15.02, .62, 3.34, .68, 0x857f73, 'concrete');
      b.box(x, 2.85, 11.76, .52, 3.29, .57, 0x716b60, 'concrete');
    }
    // Projecting, weather-streaked horizontal balcony band with panel joints.
    b.box(C, 4.56, 12.5, W + .12, .43, 8.6, 0x756b56);
    b.box(C, 4.75, Z - .27, W + .14, .94, .57, edge);
    for (let i = 0; i < 53; i++) {
      b.box(L + (i + .5) * W / 53, 4.78, Z + .021, W / 53 - .022, 1.018, .115, wall(), 'concrete');
    }
    runnels(b, r, L + .2, R - .2, 5.28, Z + .087, 103, 1.02, stain);
    b.box(C, 5.31, Z + .03, W + .1, .07, .24, edge, 'metal');
    railing(b, L + .19, R - .19, 5.32, Z - .05, .34, 2.36);
    // Interior balcony turns back at the right side, visible through the posts.
    b.box(C, 8.15, 9.74, W - .5, .4, 3.06, 0xb19e83);
    b.box(R - 5.41, 8.38, 12.71, 10.82, .93, 3.36, 0xd5c3a9, 'concrete');
    b.box(L + 2.66, 8.38, 12.69, 5.02, .94, 3.36, 0xd2c3a6, 'concrete');
    railing(b, L + 5.25, R - 10.86, 8.35, 11.31, .98, .51);
    for (const x of [L + .4, L + 5, R - 10.95, R - 5.5, R - .44]) {
      b.box(x, 8.79, 11.48, .56, 7.9, .66, 0xcabda6, 'concrete');
    }
    // Hollow vestibule roof and exposed grid of corroded soffit profiles.
    b.box(C, 13.92, 11.49, W, 2.68, 6.94, 0x817361);
    for (let i = 0; i < 46; i++) {
      const x = L + (i + .5) * W / 46;
      b.box(x, 14.011, 14.98, W / 46 - .016, 2.68, .148, wall(), 'concrete');
      if (r() > .15) b.box(x, 12.46, 11.77, .05, .112, 6.18, 0x574b3c, 'rust');
    }
    for (let i = 0; i < 6; i++) b.box(C, 12.41, 9.09 + i * 1.074, W - .31, .066, .053, metal, 'rust');
    runnels(b, r, L + .19, R - .07, 15.35, 15.061, 78, 2.41, stain);
    for (let i = 0; i < 18; i++) {
      const x = L + .35 + r() * (W - .69);
      b.box(x, 15.17 - r() * .24, 15.069, .25 + r() * .34, .18 + r() * .39, .027, 0xaba187, 'stone');
      b.box(x + .22, 14.91 - r() * .44, 15.071, .14 + r() * .28, .23, .024, 0xb9a892, 'stone');
    }
    // Nineteen bays, tall rectangular fins extending into the lintel.
    for (let i = 0; i <= 19; i++) {
      const x = L + .28 + i * (W - .56) / 19;
      b.box(x, 9.076, 14.926, .298, 8.7, .454, i % 4 ? ash : slab, 'concrete');
      b.box(x, 13.435, 14.96, .318, .046, .42, edge, 'metal');
      b.box(x + .17, 8.74, 14.83, .038, 7.61, .078, edge, 'metal');
      if (i % 2) b.box(x, 2.824, 8.78, .43, 3.13, .57, 0x867b68, 'concrete');
    }

    // Right end of the upper facade has its own double row of openings.
    b.box(R - .23, 8.61, 9.34, .46, 7.8, 2.76, ash, 'concrete');
    b.box(R - .21, 8.88, 7.08, .56, 7.62, 1.34, ash);
    for (let j = 0; j < 5; j++) {
      const z = 4.43 - j * 3.72;
      b.box(R + .006, 10.68, z, .189, 3.85, 2.97, j === 1 ? 0x363129 : 0x23211f, 'dark');
      b.box(R + .003, 6.68, z, .19, 2.85, 2.97, j === 4 ? 0x48433a : 0x2a2923, 'dark');
      b.box(R + .122, 8.73, z - 1.86, .233, 8.33, .29, ash);
      b.box(R + .084, 2.77, z, .175, 3.15, 3.34, night, 'dark');
    }
    b.box(R + .082, 4.78, 0, .54, 1.028, 33.65, 0xd1c4aa, 'concrete');
    b.box(R + .062, 13.84, -.83, .215, 2.79, 31.7, ash, 'concrete');
    b.box(L + .18, 8.92, 11.42, .44, 7.6, 6.5, ash, 'concrete');
    b.box(C, roof, -.79, W + .32, .22, 31.94, tar, 'metal');
    b.box(C, roof + .16, 15.03, W + .32, .087, .38, metal, 'rust');
    b.box(8.42, roof + .54, -7.46, 13.7, 1.03, 6.42, ash, 'concrete');
    b.box(8.42, roof + 1.11, -7.46, 13.93, .12, 6.58, tar, 'metal');
    rooftop(b, 'ДВОРЕЦ КУЛЬТУРЫ', 2.78, roof + .53, 14.754, 23.54, 1.04, 0xb7b2aa, 0, .138);
    rooftop(b, 'ЭНЕРГЕТИК', 27.52, roof + .58, 14.754, 20.97, 1.56, 0xb16640, .28, .127);

    // Eight risers and the rusty guardrail at the old main entrance.
    stair(b, 23.06, 17.84, 18.35, floor, 8);
    railing(b, L + .2, 13.52, floor, 17.61, .902, 1.87, true);
    railing(b, 32.6, R - .22, floor, 17.61, .902, 1.87, true);
    for (let i = 0; i < 25; i++) {
      const x = L + r() * W;
      if (x > 12.5 && x < 33.45) continue;
      b.box(x, .745, 17.79, .28 + r() * .874, .18 + .21 * r(), .083, ash, 'plaster');
    }

    // North wing and low gym joined by a narrower link, not a solid rectangle.
    b.box(29.59, 5.24, -25.19, 13.3, 10.48, 17.2, 0xd8d1c0, 'plaster');
    b.box(29.59, 10.51, -25.19, 13.56, .158, 17.38, tar, 'metal');
    b.block(29.59, -25.19, 13.3, 17.2);
    b.box(20.37, 5.46, -43.73, 44.32, 10.92, 19.9, 0xddd5c5, 'concrete');
    b.box(20.37, 11.02, -43.73, 44.58, .205, 20.13, tar, 'metal');
    b.block(20.37, -43.73, 44.32, 19.9);
    for (let i = 0; i < 14; i++) {
      const x = -.21 + 3.162 * i;
      for (const face of [-1, 1]) {
        if (face === 1 && x > 21.36 && x < 37.56) continue;
        const z = -43.73 + face * 9.98;
        b.box(x, 6.46, z, 2.993, 5.91, .126, i % 3 ? 0x344044 : 0x515755, 'glass');
        b.box(x, 6.46, z + face * .08, .093, 5.9, .137, edge, 'metal');
        b.box(x, 6.46, z + face * .105, 2.944, .091, .162, edge, 'metal');
        b.box(x - 1.49, 5.06, z + face * .08, .22, 9.81, .251, shell);
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 12; i++) {
        const x = -12.56 + i * 3;
        b.box(x, 2.94 + row * 4.07, -16.745, 2.06, 2.5, .154, i % 4 ? 0x3c4341 : 0x242728, 'glass');
        b.box(x, 2.94 + row * 4.07, -16.843, .077, 2.54, .06, edge, 'wood');
      }
    }
    return {width: 85.92, depth: 70.4, height: 21.54};
  };

  window.buildRestaurant = function buildRestaurant(b) {
    const r = random(1984);
    // Low dining wing set at right angles to the hotel; kitchen annex behind.
    b.box(0, .66, 0, 38.6, 1.32, 16.4, 0xa68063, 'brick');
    b.box(0, 1.29, .07, 38.75, .19, 16.63, slab, 'stone');
    b.box(0, 4.12, -1.42, 38.58, 5.51, 13.53, 0xbfb5a0, 'concrete');
    b.block(0, 0, 38.61, 16.41);
    b.box(-4.27, 3.96, -9.49, 20.05, 7.92, 2.71, 0xd5ccba, 'brick');
    b.box(-4.27, 7.996, -9.49, 20.22, .18, 2.84, tar, 'metal');
    b.block(-4.27, -9.49, 20.05, 2.71);
    for (let i = 0; i < 9; i++) {
      const x = -13.27 + i * 2.23;
      b.box(x, 4.66, -10.87, 1.44, 1.92, .17, r() < .72 ? 0x484d4e : night, 'glass');
      b.box(x, 4.59, -10.95, .082, 2.01, .094, edge, 'metal');
    }
    b.box(-5.3, 7.21, -1.48, 25.76, .95, 11.84, 0xddd2bb, 'concrete');
    b.box(-5.3, 7.73, -1.48, 25.93, .12, 12.01, tar, 'metal');
    b.box(0, 6.72, .03, 38.67, .69, 16.52, 0xcbbfa6, 'concrete');
    b.box(0, 7.1, .03, 38.74, .093, 16.66, tar, 'metal');
    b.box(-1.06, 6.15, 6.92, 36.68, .71, 4.23, slab, 'concrete');
    b.box(-1.06, 6.54, 6.92, 36.79, .096, 4.43, metal, 'metal');
    runnels(b, r, -19.2, 17.12, 6.484, 9.044, 64, .62, [0x7d745f, 0x938776, 0x99805e]);
    for (let i = 0; i <= 6; i++) {
      const x = -19 + 6 * i;
      b.box(x, 3.62, 7.79, .66, 4.55, .81, 0xe7d9bb, 'concrete');
      if (i === 6) break;
      for (let j = 0; j < 3; j++) {
        const sx = x + j * 2 + 1;
        b.box(sx, 3.58, 5.421, 1.944, 4.38, .167,
          i === 5 || i === 4 ? 0x583727 : r() < .32 ? 0x2a2923 : 0x475354, i >= 4 ? 'wood' : 'glass');
        b.box(sx - .992, 3.58, 5.58, .084, 4.36, .144, edge, 'metal');
        b.box(sx, 4.22, 5.548, 1.98, .091, .124, 0x826950, 'metal');
      }
    }
    for (const z of [-6.25, -2.54, 1.22, 4.94]) {
      b.box(-19.33, 3.67, z, .13, 3.62, 3.41, 0x3c3935, 'glass');
      b.box(-19.4, 3.66, z, .12, 3.64, .091, 0x73563b, 'metal');
    }
    b.box(11.04, 4.65, 5.65, 8.53, .58, .096, 0x9a9382, 'paint');
    b.label('Р Е С Т О Р А Н', 11.04, 4.65, 5.72, 4.32, .36, 0x524c41);
    stair(b, 5.23, 8.384, 23.2, 1.383, 8);
    railing(b, -19.11, -6.86, 1.39, 8.16, .86, 2.7, true);
    return {width: 38.6, depth: 19.05, height: 8.1};
  };

  // In world coordinates. An open lattice, rather than a solid building or a
  // walled-off annular sector, leaves the original shortcut to the park usable.
  window.buildColonnade = function buildColonnade(b) {
    const inner = [[-23.99,-75.89],[-15.36,-79.26],[-8.57,-80.56],[-1.41,-80.94],
      [5.98,-80.13],[12.04,-78.07],[17.43,-75.81],[22.38,-73.17],[26.93,-69.96],
      [32.06,-65.39],[36.64,-60.21]];
    const outer = [[-27.11,-80.43],[-17.73,-84.69],[-9.56,-86.11],[-1.22,-86.67],
      [6.33,-86.31],[13.12,-84.62],[19.14,-82.13],[25.01,-79],[30.2,-75.33],
      [36.16,-70.75],[40.67,-65.01]];
    const between = (a, c, k) => [a[0] + k * (c[0] - a[0]), a[1] + k * (c[1] - a[1])];
    function beam(p, q, y, h, width, color, mat = 'concrete') {
      const dx = q[0] - p[0], dz = q[1] - p[1];
      b.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2,
        Math.hypot(dx, dz) + .09, h, width, color, mat, Math.atan2(-dz, dx));
    }
    for (let i = 0; i < inner.length - 1; i++) {
      const a = inner[i], c = outer[i], d = inner[i + 1], e = outer[i + 1];
      for (const [p, q] of [[a, d], [c, e]]) {
        beam(p, q, 4.805, .942, .284, i % 4 ? 0xddd4c1 : ash, 'concrete');
        beam(p, q, 5.293, .074, .334, edge, 'metal');
      }
      beam(between(a, c, .52), between(d, e, .52), 4.58, .36, .34, 0xb8ae9a);
      const n = i === 0 ? 5 : 4;
      for (let k = 0; k < n; k++) {
        if (i === 3 && k === 2 || i === 7 && k === 1) continue;
        const p = between(a, d, k / n), q = between(c, e, k / n);
        beam(p, q, 4.853, .35, .168, k === 0 ? ash : slab);
      }
      if (!i) continue;
      for (const k of [.085, .915]) {
        const [x, z] = between(a, c, k), yaw = Math.atan2(a[0] - c[0], a[1] - c[1]);
        b.box(x, 2.28, z, .457, 4.56, .538, ash, 'concrete', yaw);
        b.box(x, .247, z, .645, .494, .73, 0xa59c87, 'stone', yaw);
        b.block(x, z, .645, .73, yaw);
      }
    }
    return {width: 67.78, depth: 26.46, height: 5.33};
  };

  // Distinct from the low restaurant next to the hotel: the two-sided roof
  // sign belongs on the shopping centre (r4122139). Exterior photo:
  // https://commons.wikimedia.org/wiki/File:Pripyat_-_Restaurant.jpg
  window.buildMarketSign = function buildMarketSign(b) {
    // A tangent frame on each of the two mapped edges of the corner.
    const a = [-94.78, 32.01], corner = [-81.06, 22.7], d = [-95.4, 1.67];
    function face(p, q, count, signX, signW) {
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const yaw = Math.atan2(p[1] - q[1], q[0] - p[0]);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const project = (x, y, z) => [p[0] + x*c + z*s, y, p[1] - x*s + z*c];
      const f = {
        box(x, y, z, w, h, depth, tint, mat, ry = 0, rx = 0, rz = 0) {
          b.box(...project(x, y, z), w, h, depth, tint, mat, yaw + ry, rx, rz);
        },
        rod(x1, y1, z1, x2, y2, z2, radius, tint, mat) {
          b.rod(...project(x1, y1, z1), ...project(x2, y2, z2), radius, tint, mat);
        }
      };
      // Square voids sit behind pale relief panels; keep the glazing below.
      const offset = count === 4 ? .8 : 4.65;
      f.box(length / 2, 4.53, .307, length, 1.04, .296, shell, 'concrete');
      f.box(length / 2, 7.61, .307, length, 1.13, .296, shell, 'concrete');
      f.box(offset / 2, 6.05, .307, offset, 2.03, .296, shell, 'concrete');
      for (let i = 0; i < count; i++) {
        const x = offset + i * 2.81;
        f.box(x + .925, 6.05, .108, 1.85, 2.03, .113, i % 3 ? 0x292724 : 0x3f4544, 'glass');
        f.box(x + 2.335, 6.05, .307, .97, 2.03, .296, shell, 'concrete');
        f.box(x + .925, 5.041, .27, 1.878, .066, .433, edge, 'metal');
      }
      const end = offset + count * 2.81;
      f.box((end + length) / 2, 6.05, .307, length - end, 2.03, .296, shell, 'concrete');
      f.box(signX, 8.311, .034, signW + .34, .18, .38, metal, 'rust');
      rooftop(f, 'РЕСТОРАН', signX, 8.663, .034, signW, 1.18, 0x9d694b, 0, .107);
    }
    b.box(corner[0], 4.15, corner[1], .985, 8.3, .974, shell, 'concrete', .595);
    face(a, corner, 4, 7.73, 13.42);
    face(corner, d, 7, 9.73, 15.18);
    return {width: 25.45, depth: 16.58, height: 9.94};
  };
})();
