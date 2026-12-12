/*
 * Historical skyline, c. 2010. Hand built as scenery for a distant shore;
 * deliberately foreshortened and rearranged, not a plan of the site.
 * Exterior references only (no image data or external assets used):
 * https://commons.wikimedia.org/wiki/File:Chernobyl_NPP_01-2009.jpg
 * https://commons.wikimedia.org/wiki/File:Chernobyl_Nuclear_Power_Plant_2011.jpg
 * https://commons.wikimedia.org/wiki/File:Chernobylreactor.jpg
 * https://commons.wikimedia.org/wiki/File:Chernobyl_HDR.JPG
 */
window.buildVista = function buildVista(b) {
  'use strict';
  let state = 0x37536b1a;
  const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand() * a.length)];
  const ash = 0xa39e91, ivory = 0xe7e1d3, pale = 0xc8cbc2;
  const steel = 0x556068, slate = 0x384248, black = 0x272e31;
  const oxide = 0x9e4735, umber = 0x784c38;
  const panes = [0x52636c, 0x283739, 0x394b54, 0x627375, 0x253137];
  const skins = [0xc1bcb2, 0xd3cfc6, 0xdfdad0, 0xb4b0a7, 0xa29d9a];

  // Positions here indicate the lower left of a surface facing the water.
  function panel(x, y, z, width, height, depth, color, mat = 'concrete') {
    b.box(x + width / 2, y + height / 2, z - depth / 2, width, height, depth, color, mat);
  }
  function line(a, c, r, color, mat = 'metal', sides = 5) {
    b.rod(...a, ...c, r, color, mat, sides);
  }
  // An uneven rhythm of shadowed vertical bands and interrupted horizontal glazing
  // is more readable at distance than a grid painted onto one unbroken box.
  function hall(x, z, w, h, d, wall, bays, bands, accent) {
    panel(x, 0, z, w, h, d, wall);
    const span = w / bays;
    for (let i = 0; i < bays; i++) {
      const px = x + i * span;
      if (rand() > .5) panel(px + .3, 0, z + .11, span - .55, h - .62, .2, pick(skins), 'plaster');
      panel(px - .2, .4, z + .34, .4, h - .4, .45, pick([pale, ash, ivory]));
      for (const [bottom, height] of bands) {
        panel(px + .4, bottom, z + .25, span - .8, height, .34, pick(panes), 'glass');
        if (span > 8) panel(px + span * .5, bottom, z + .53, .23, height, .35, ash, 'paint');
      }
    }
    for (const [y, eh] of bands) {
      panel(x - .3, y - .52, z + .8, w + .6, .52, 1, pale);
      panel(x, y + eh, z + .45, w, .4, .6, steel, 'metal');
      panel(x - .12, y, z - .4, .3, eh, d - .8, 0x42545b, 'glass');
      for (let j = 1; j < Math.round(d / 5); j++)
        panel(x - .27, y, z - j * 5, .45, eh, .38, pale);
    }
    if (accent) panel(x - .2, h - 3.2, z + .6, w + .4, 2.8, d + 1.2, accent, 'paint');
    panel(x - .5, h, z + .55, w + 1, 1.1, d + 1.1, slate, 'metal');
    panel(x - .75, h + 1, z + .78, w + 1.5, .34, d + 1.56, ash, 'metal');
    for (let i = 0; i < Math.floor(w / 22); i++) {
      const px = x + (i + .4 * rand()) * 22;
      panel(px, h + 1.3, z - 7, 9.5, 1.4 + rand() * 2.4, 6, pick([steel, pale, ash, slate]), 'metal');
    }
  }

  // Successively paler tiers make the low horizontal band to the right of
  // the stepped, much darker silhouette. These volumes are not surveyed.
  hall(93, -23, 114, 55, 39, 0xc2c3bd, 12, [[36, 5], [46, 2]], 0xa06051);
  hall(198, -12, 72, 43, 42, 0xdedacc, 8, [[31, 4]], 0xb15b49);
  hall(255, 15, 66, 27, 38, pale, 8, [[17, 4]], 0x879a92);
  hall(-71, -8, 86, 66, 55, 0xb7b9b2, 10, [[41, 5], [58, 2.5]], 0x8c4a3e);
  hall(-42, 13, 118, 47, 42, pale, 14, [[25, 4], [36, 4]], 0x79564a);
  hall(-71, 41, 151, 31, 44, ivory, 20, [[11, 6], [22, 4]], 0xb76c54);
  hall(78, 40, 165, 29, 49, 0xc6cdc8, 21, [[10, 4], [19, 5]], 0x67848a);
  hall(230, 55, 76, 19, 34, pale, 10, [[9, 5]], null);
  hall(-234, 24, 84, 23, 42, 0xbfb9aa, 10, [[9, 5]], 0x758588);
  hall(-309, 20, 85, 13, 25, pale, 11, [[6, 3]], null);

  // The old roof: an oxidised angular cap over a fluted wall and a deep
  // shadow line. Warm exposed trusses below the overhang break up the mass.
  panel(-169, 0, 19, 98, 58, 80, 0x787970);
  panel(-161, 52, 22, 85, 12, 80, 0x545851, 'metal');
  panel(-167, 47, 24, 94, 6, 85, black, 'metal');
  for (let i = 0; i < 21; i++) {
    const x = -168 + i * 4.5;
    const c = pick([0x6a6e67, 0x77766b, 0x828175, 0x68706e, 0x777670]);
    panel(x, .8, 22.6, 4.4, 47, 4, c);
    panel(x, 2, 23.45, .48, 45, 1.6, 0x424844, 'metal');
    if (i % 3 === 0) panel(x + .35, 18, 22.98, 1.6, 26, .6, 0x545b54, 'rust');
  }
  for (let i = 0; i < 14; i++)
    panel(-170, 1, 19 - i * 5.7, 1.5, 45, .75, 0x4c534e, 'metal');

  // A low irregular pitched crown, cut back at the left shoulder.
  function roof(x0, y0, x1, y1, front, depth, tint) {
    const theta = Math.atan2(y1 - y0, x1 - x0);
    const length = Math.hypot(y1 - y0, x1 - x0);
    b.box((x0 + x1) / 2, (y0 + y1) / 2, front - depth / 2, length + .24, 3.5, depth,
      tint, 'metal', 0, 0, theta);
    b.box((x0 + x1) / 2, (y0 + y1) / 2 + 1.96, front - depth / 2, length + .4, .5, depth + .48,
      steel, 'metal', 0, 0, theta);
    const n = Math.round(length / 3);
    for (let i = 0; i < n; i++) {
      const ratio = (i + .5) / n;
      const x = x0 + ratio * (x1 - x0);
      const y = y0 + ratio * (y1 - y0);
      panel(x - 1.53, 51, front - .62, 3.12, y - 51, depth - 1.3,
        pick([0x3c4748, 0x444c4a, 0x505751, 0x3e4748]), 'metal');
      panel(x - .18, 51, front + .3, .36, y - 49, depth + .74, 0x292f30, 'metal');
    }
  }
  roof(-174, 54, -154, 68, 27, 94, 0x444d4d);
  roof(-154, 68, -109, 72, 27, 94, 0x455356);
  roof(-109, 72, -70, 67, 27, 94, 0x485453);
  panel(-151, 69, 16, 11, 4, 26, 0x475256, 'metal');
  panel(-153, 72, 17, 15, 1.8, 29, 0x252d2f, 'metal');
  panel(-176, 47, 27.5, 107, 3, 9, black, 'metal');
  for (let i = 0; i < 20; i++) {
    const x = -175 + 5.2 * i;
    panel(x, 47.15, 27.8, .45, 3.52, .65, steel, 'metal');
    line([x, 47.2, 27.77], [x + 5.2, 50.6, 27.77], .17, 0x727975);
  }
  for (let k = 0; k < 4; k++) {
    const end = 43 - k * 6;
    panel(-181 - k * 4, 0, end, 16, 16 + k * 5, 12, 0x828078);
  }
  // Weathered aprons in front of the darker, high central wall.
  for (let j = 0; j < 5; j++) {
    const w = 88 - 5 * j;
    const h = 7 + j * 4;
    const z = 59 - 4.6 * j;
    panel(-169 + j * 2, 0, z, w, h, 22, pick([0x717572, 0x6f7470, 0x8b8b81]));
    panel(-169.4 + j * 2, h, z + .6, w + .8, .65, 20, slate, 'metal');
  }
  for (let i = 0; i < 5; i++) {
    const x = -167 + i * 19;
    line([x, 3, 59], [x, 47, 27.5], .91, umber, 'rust', 6);
    line([x, 10, 59], [x, 47, 38], .77, 0x9c5e43, 'rust', 6);
    line([x, 47, 27.5], [x, 47, 38], .72, 0xb07950, 'rust');
    for (let j = 0; j < 4; j++) {
      const y = 16 + j * 7.6;
      line([x, y, 27.5 + (47 - y) * .716], [x, y + 7, 38 + (40 - y) * .569], .32, umber, 'rust');
      line([x, y, 38 + (47 - y) * .569], [x, y + 7, 27.5 + (40 - y) * .716], .33, 0xad6e4a, 'rust');
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -176 + i * 17;
    panel(x, 2, 37, 1.7, 46, 2, umber, 'rust');
    line([x, 37, 36.3], [x + 8.5, 45, 36.3], .44, 0x884735, 'rust');
    line([x + 8.5, 45, 36.3], [x + 17, 37, 36.3], .44, umber, 'rust');
  }
  for (let i = 0; i < 4; i++) {
    panel(-177, 37 + i * 3.65, 37.2, 120, .82, 2.1, i < 2 ? umber : 0x9b6244, 'rust');
  }
  // Tall open braced end frames and oxidised slats on the folded face.
  for (const x of [-176, -62]) {
    const z = 36.2;
    for (const dx of [-3.1, 3.1]) {
      panel(x + dx - .6, 3, z + 1.63, 1.2, 51, 2.8, 0x874732, 'rust');
      line([x + dx, 3, z + 15], [x + dx, 47, z], .86, 0x985938, 'rust');
    }
    for (let j = 0; j < 8; j++) {
      const y = 6 + j * 6;
      panel(x - 3.4, y - .42, z + 2.2, 6.8, .83, 4.3, 0x975137, 'rust');
      line([x - 3, y, z + 1.8], [x + 3, y + 6, z + 1.8], .42, umber, 'rust');
      line([x + 3, y, z + 1.8], [x - 3, y + 6, z + 1.8], .37, 0xb2734a, 'rust');
    }
    panel(x - 4.7, 53.6, z + 2.8, 9.4, 1.1, 10.1, 0xa2643f, 'rust');
  }
  for (let i = 0; i < 36; i++) {
    const x = -163 + i * 2.17;
    panel(x, 24, 35, .37, 11.46, 1.1, pick([steel, 0x494945, 0x79796a]), 'metal');
  }
  for (let i = 0; i < 5; i++) {
    const x = -167 + i * 19;
    for (let j = 0; j < 5; j++) {
      const y = 4.3 + j * 8;
      panel(x - 1.07, y, 62.67 - y * .583, 2.14, 1, 2.2, 0x824029, 'rust');
      if (i < 4) {
        const yy = 7 + j * 4;
        panel(x + .4, yy - 3.8, 59.31 - 4.6 * j, .5, 3.8, 1, 0x474e4c, 'metal');
        panel(x + 9.45, yy - 3.8, 59.31 - 4.6 * j, .36, 3.8, .85, steel, 'metal');
      }
    }
  }
  hall(-86, 57, 53, 23, 24, ash, 7, [[12, 5]], 0x708287);
  hall(-93, 26, 29, 43, 18, 0x95978d, 6, [[33, 4]], null);
  // Two very different striped silhouettes. The foreground one has the dark
  // projecting steel belts visible against the light sky in pre-2013 photos.
  function chimney(x, z, y0, y1, radius, wide) {
    const section = (y1 - y0) / 5;
    const radial = (j, y, r = radius) => [
      x + Math.cos(j * Math.PI / 4) * r, y,
      z + Math.sin(j * Math.PI / 4) * r
    ];
    const tint = wide ? 0xb54b37 : 0xba634d;
    line([x, 43, z], [x, y0, z], radius * 1.07, umber, 'rust', 16);
    for (let i = 0; i < 5; i++) {
      const bottom = y0 + i * section;
      line([x, bottom, z], [x, bottom + section + .012, z],
        radius, i % 2 ? ivory : tint, 'paint', 16);
    }
    const bands = wide ? [0, .215, .44, .68, .90, .988] : [.11, .33, .57, .81, .988];
    for (const [i, t] of bands.entries()) {
      const y = y0 + (y1 - y0) * t;
      const r = radius + (wide ? (i === 0 ? 2.85 : 2.25) : 1.1);
      const h = wide ? .74 : .55;
      const bandColor = wide ? (i % 2 ? oxide : 0x844635) : steel;
      line([x, y - h, z], [x, y, z], r, bandColor, 'metal', 8);
      for (let j = 0; j < 8; j++) {
        const railing = radial(j, y + 1.27, r);
        line(radial(j, y - .1, r), railing, .1, slate);
        line(railing, radial(j + 1, y + 1.27, r), .11, slate);
        if (wide && i < 5)
          line(radial(j, y, r), radial(j, y - 2.5, radius - .1), .22, umber, 'rust');
      }
    }
    if (wide) {
      for (let i = 0; i < 6; i++) {
        const angle = i * 8 / 6;
        line(radial(angle, y0, radius + .14), radial(angle, y1 - 2, radius + .14), .16, 0x783c35);
      }
      for (let j = 0; j < 8; j++) {
        const br = radius + 3;
        line(radial(j, 51, br), radial(j, y0, br), .59, oxide, 'rust');
        line(radial(j, 57, br), radial(j + 1, y0, br), .31, umber, 'rust');
        line(radial(j, y0, br), radial(j + 1, 57, br), .38, umber, 'rust');
      }
      for (const j of [1.4, 1.7]) line(radial(j, 61, radius + 1.3), radial(j, y1, radius + 1.3), .16, slate);
      for (let j = 0; j < 3; j++) line(radial(j * 8 / 3, y1 - 1), radial(j * 8 / 3, y1 + 2.6), .11, slate);
    }
    line([x, y1 - .35, z], [x, y1 + .3, z], radius + .13, black, 'metal', 16);
  }
  chimney(-85, -14, 73, 149.4, 5.85, true);
  chimney(155, -33, 54, 133.6, 3.78, false);

  // Thin ochre and rusted lifting-crane silhouettes interrupt the roof line.
  function crane(x, z, h, reach, color) {
    const dir = Math.sign(reach);
    const top = h + 13;
    for (const a of [-1.4, 1.4]) {
      line([x + a, .5, z], [x + a, h, z], .35, color, 'paint');
      line([x + a, h, z], [x, top, z], .29, color, 'paint');
    }
    for (let i = 0, n = Math.round(h / 5); i < n; i++) {
      const a = i % 2 ? 1.4 : -1.4;
      line([x + a, i * h / n, z], [x - a, (i + 1) * h / n, z], .24, color, 'paint');
    }
    const span = reach + 15 * dir;
    const start = x - 15 * dir;
    for (const y of [h, h + 2.2])
      line([start, y, z], [x + reach, y, z], .25, color, 'paint');
    for (let i = 0; i < 18; i++) {
      const delta = i % 2 ? 2.2 : 0;
      line([start + span * i / 18, h + delta, z], [start + span * (i + 1) / 18, h + 2.2 - delta, z], .16, color, 'paint');
    }
    for (const dx of [-13 * dir, reach * .42, reach * .95])
      line([x, top, z], [x + dx, h + 2.2, z], .11, black);
    b.box(start + 2 * dir, h - 1.6, z, 5, 3.8, 3.4, ash);
    b.box(x + 2 * dir, h - 2, z + 1, 4, 3.4, 3.4, color, 'paint');
    b.box(x + 2 * dir, h - 1.5, z + 2.85, 2.8, 1.37, .16, slate, 'glass');
    line([x + reach * .83, h, z], [x + reach * .83, h - 18, z], .09, slate);
    b.box(x + reach * .83, h - 18.7, z, .9, 1.55, .97, umber, 'rust');
  }
  crane(-218, -21, 64, 57, 0xc48137);
  crane(-275, -35, 44, -41, 0xa66447);
  crane(55, -34, 57, -43, 0xc38845);

  // Layers of weathered cladding, silhouetted skylights and roof trim
  // intentionally vary from bay to bay rather than tiling the same texture.
  for (const [x, z, w, h, shade] of [
    [-34, 41, 106, 31, 0xbaa890], [83, 40, 139, 29, 0x95afa9],
    [-39, 13, 109, 47, 0xb2b1a9], [104, -23, 84, 55, 0x829eaa]
  ]) {
    const n = Math.round(w / 18);
    for (let i = 0; i < n; i++) {
      const p = x + w * i / n;
      if (i % 3 !== 2) {
        const length = 6 + rand() * 5;
        panel(p, h + 1.3, z - 3, length, 2.5, 9, shade, 'metal');
        panel(p - .24, h + 3.75, z - 2.6, length + .48, .4, 10, steel, 'metal');
        for (let k = 0; k < 4; k++)
          panel(p + .53 + k * (length - .5) / 4, h + 1.7, z - 2.84, length / 5, 1.44, .4, pick(panes), 'glass');
      }
      if (i % 2 === 0)
        panel(p, h - 8.5, z + 1.46, 1.33, 9.4, 1.64, shade, 'paint');
    }
    for (let i = 0; i < Math.round(w / 3); i++) {
      const x0 = x + i * 3;
      panel(x0, h - 2.88, z + .71, .16 + rand() * .35, 2.4, .18,
        pick([0x67544b, 0x706b62, 0xa58876]), 'rust');
    }
  }
  for (const [x, y, z] of [[-25, 68, -14], [23, 48, 4], [129, 56, -28], [264, 28, 12]]) {
    panel(x, y, z, 2, 2.5, 3, steel, 'metal');
    line([x + 1, y + 1.5, z - .5], [x + 1, y + 10, z - .5], .15, slate);
    line([x - 1.2, y + 8.3, z - .5], [x + 3.2, y + 8.3, z - .5], .11, slate);
  }

  // Offset, lower strips in shadow at the foot of the facade.
  for (let j = 0; j < 24; j++) {
    const x = -317 + j * 26 + rand() * 5;
    const z = 66 + rand() * 10;
    const h = 3 + rand() * 5;
    const w = 12 + rand() * 12;
    const c = pick([0x818782, 0x697173, 0x8e8f84, pale, ash, 0x657277]);
    panel(x, 0, z, w, h, 11, c, 'plaster');
    panel(x - .44, h, z + .59, w + .88, .53, 12, slate, 'metal');
    if (j % 4) panel(x + .9, h - 2.12, z + .2, w * .73, 1.25, .6, pick(panes), 'glass');
  }
  return { width: 660, depth: 170, height: 152 };
};
