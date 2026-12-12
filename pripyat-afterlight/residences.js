/*
 * First-person residential shells. Metres; no external texture requests.
 * Plans, storey counts © OpenStreetMap contributors (ODbL), via pripyat-map.js.
 * Model references interpreted by eye; four material crops are licensed separately in textures/residential.js:
 * https://commons.wikimedia.org/wiki/File:Abandoned_buildings_in_Pripyat_(02710148).jpg
 *   Dana Sacchetti / IAEA, October 2010: five-storey bays, sun-bleached
 *   parapets, paired loggias, low vent stacks and blank gables.
 * https://commons.wikimedia.org/wiki/File:Pripyat_appartment_complex_exterior_with_balconies_2018.jpg
 *   White House: fluted guards, missing render exposing ochre bricks.
 * https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_32,_13_WMID4704567.jpg
 * https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_22_WMID6452665.jpg
 * https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_28_WMID6452647.jpg
 * https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_1_WMID3189094.jpg
 *   mechanik, jeepeg and kalati: corner proportions, washed red precast panels, sealed joints,
 *   blue-painted plinths, thin steel side balustrades and remnants of glazing.
 *
 * Except for the rectified surfaces noted in tools/WHITEHOUSE.md,
 * facade divisions, damage and exposed rooms are a seeded interpretation,
 * not a claim that each address has been identified from these photographs.
 */
(() => {
  'use strict';
  const cap = 0x524b42, iron = 0x56514a;
  const frameLinen = 0xb8aa8a;
  const sash = [0xe3dbbe, 0xddd8c6, 0xb5b2a1, 0x9d8c75, 0xb7b8ac, 0x978370];
  const glazing = [0x303c44, 0x45545a, 0x232e34, 0x4f5651, 0x3e4543, 0x262d30];
  const stone = [0xafa591, 0xbeb39b, 0xa49a86];
  const fades = [0xb88268, 0xa67361, 0xaf705f, 0xb48070, 0xad8270];

  function random(id) {
    let v = 2166136261;
    for (const c of String(id)) v = Math.imul(v ^ c.charCodeAt(0), 16777619);
    return () => {
      v = (v + 0x6d2b79f5) | 0;
      let a = Math.imul(v ^ (v >>> 15), v | 1);
      a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shade(rgb, k) {
    return (Math.min(255, (rgb >> 16) * k) << 16) |
      (Math.min(255, (rgb >> 8 & 255) * k) << 8) | Math.min(255, (rgb & 255) * k);
  }

  function face(p, q) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return {p, q, L, angle: Math.atan2(p[1] - q[1], q[0] - p[0])};
  }

  function contour(points, hole, keepNodes=false) {
    // Every local +Z faces outside. Retain all actual returns and recesses but
    // eliminate redundant vertices that would interrupt a run of panels.
    let p = points.slice();
    const area = p.reduce((n, [x, z], i) => {
      const [u, v] = p[(i + 1) % p.length];
      return n + x * v - z * u;
    }, 0);
    if ((area > 0) !== hole) p.reverse();
    // Two galleries on the avenue split at mapped joints also used by
    // the far model. Preserve these only when the profile requests it.
    if(!keepNodes)p = p.filter((q, i) => {
      const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
      return Math.cos(face(a,q).angle - face(q,c).angle) < .9996;
    });
    return p.map((a, i) => face(a, p[(i + 1) % p.length])).filter(f => f.L > .04);
  }

  window.buildResidence = function buildResidence(w, a) {
    if (window.buildSurveyResidence?.(w, a, contour, random, shade)) return;
    const R = random(a.id), pick = a => a[Math.floor(R() * a.length)];
    const n = Math.max(1, a.levels || 5), H = n * 2.92 + .46;
    const high = n >= 9, tower = n >= 15, dorm = a.type === 'dormitory';
    const white = a.landmark === 'whiteHouse', crest = a.landmark?.startsWith('crestHouse');
    const skin = 'aggregate', tint = pick(fades);
    // The Commons coordinate for 28 Lenina falls along this gable in
    // the local map; the series assignment is indicative, not a survey.
    const lenina28 = a.id === 'w84141814';
    const red = !white && !tower && !lenina28 && a.id!=='w84141591' && R() < .226;
    const openRail = !high && (lenina28 || R() < .54);
    const stucco = white ? 0xeee7d9 : red ? tint : pick([0xe5e0d1,0xd3cbb8,0xccc6b7,0xddd4c6,0xe3ded4]);
    const gable = white ? stucco : (red || lenina28 || R() < .56) ? tint : shade(stucco,.93);
    const seam = red ? 0xdcd5c1 : 0x8c867d;
    const band = white ? 0xcd9382 : tower ? 0xb7b4a9 : pick(fades);
    const plinth = white ? 0xbdb39e : lenina28 ? 0x5979a9 : pick([0x65768c,0x526987,0x777977,0x686459,0x70695e]);
    const low = white ? .64 : .77, roofBand = white ? 2.08 : high ? .85 : .81;
    // Fit the last opening beneath the solid attic rather than hiding it.
    const floorPitch = (H - roofBand + .104 - low) / n;
    const faces = [a.points, ...(a.holes || [])].flatMap((p,i) => contour(p, i !== 0));
    const maxLength = Math.max(...faces.map(f => f.L));
    const perimeter = faces.reduce((t,f) => t + f.L, 0);
    const complex = perimeter * n > 1980;
    const primary = faces.find(f => f.L === maxLength);
    if (!primary) return;
    let hasEntry = false;
    for (const f of faces) {
      const {p, L, angle} = f;
      const b = w.builder(p[0], p[1], angle), box = b.box;
      const isEnd = L < 3.95 || L < 15.23 && (faces.length <= 6 || !high || tower);
      const aspect = Math.cos(angle - primary.angle);
      const entrySide = aspect > .64, side = Math.abs(aspect) < .57;
      const corner = white && f.q === primary.p;
      let count = corner ? 3 : Math.max(1, Math.round(L / (isEnd ? 4.12 : dorm ? 2.93 : 3.17)));
      const step = L / count, phase = Math.floor(R() * 3);
      const front = white && f === primary;
      const survey = front && a.id === 'w84141610' && n === 9 && count === 21
        ? window.bindWhiteHouse?.(w,b,p,angle,L,H,low,floorPitch) : null;
      if (survey) count = survey.axes.length-1;
      const endColor = isEnd ? gable : stucco;
      const accent = white ? 0xc98e7e : red ? 0xac715b : high ? 0xc3b8a7 : 0xd4cab2;
      const panel = (x,y,z,w,h,color,material=skin) => {
        if(w > .003 && h > .003) box(x,y,z-.155,w,h,.31,color,material);
      };

      // At the broken windows the dark return plane is visible *behind* the
      // room, not on the front of the panel. No collision boxes are inserted.
      if (L>1) box(L/2-(corner ? .72 : 0), H/2, -1.84, L-.72-(corner?1.44:0), H, .082, 0x1d1b19, 'dark');
      function baseSpan(from,to) {
        const mid=(from+to)/2, width=to-from;
        if(width<.054) return;
        box(mid, low/2, -.084, width+.028, low, .235, plinth, skin);
        box(mid, low-.06, .016, width+.03, .088, .122, 0x888170, 'stone');
        box(mid, .103, -.047, width+.035, .209, .225, 0x615e52, 'stone');
      }
      if(isEnd) baseSpan(0,L);
      if (!survey) box(L/2, H - roofBand/2+.088, -.142, L+.05, roofBand+.087, .309, band, white || !tower ? 'rose' : skin);
      box(L/2, H+.139, -.13, L+.153, .097, .419, cap, 'metal');
      if (!survey) box(L/2, H-roofBand+.103, .012, L+.036, .081, .092, 0x80776c, 'concrete');
      box(.014, H/2, -.103, .098, H+.1, .249, 0xb7b3a5, 'concrete');
      if (L < .48) { panel(L/2, H/2, 0, L+.025, H, endColor); continue; }

      // Panel-by-panel gables, with the pale mastic joint exposed at each edge.
      for (let row = 1; row < n; row++) {
        const y = low + row * floorPitch;
        box(L/2, y, -.015, L, .053, .049, seam, 'concrete');
      }
      for (let i = 1; i < count; i++) {
        const joint = survey && i>3 && i<7 ? low+(i===4 ? 4 : 5)*floorPitch : H;
        box(survey ? survey.axes[i] : i*step, (joint + low) / 2, -.016, .058, joint-low, .057, seam, 'concrete');
      }
      if (isEnd) {
        for (let j = 0; j < n; j++) for (let i = 0; i < count; i++) {
          const y = low + j * floorPitch;
          const h = floorPitch;
          panel((i+.5)*step, y+h*.5, -.008, step-.041, h-.04, shade(gable,.947+R()*.09), gable === tint ? 'rose' : skin);
        }
        if (L > 5.3) {
          box(L*.51, H*.53, -.018, .078, H*.924, .124, 0x969187, 'concrete');
          for (let j=1; j<n; j+=2) {
            box(L*.51, low+j*floorPitch, .077, .212, .073, .149, iron, 'rust');
          }
        }
        continue;
      }

      // The public White House facade is a succession of three deep loggias,
      // then wide–narrow–narrow–wide windows. Other series have stair bays
      // alternating with precast balconies, or longer paired dormitory bays.
      const period = white ? 7 : tower ? 6 : dorm ? 7 : 8;
      const stairIndex = Math.min(count-1, Math.floor(period*.5));
      const bays = Array.from({length:count}, (_,i) => {
        const k = (i + (white ? 0 : phase)) % period;
        const left = survey ? survey.axes[i] : i*step;
        const span = survey ? survey.axes[i+1]-left : step;
        const stair = !front && !corner && (entrySide || white && aspect < -.86) && (i % period === stairIndex || i === count-1 && !hasEntry && f === primary);
        const outer = !stair && !corner && (front ? (survey ? survey.loggias.includes(i) : k < 3) : white ? k === 1 || k === 2 :
          tower ? k === 0 || k === 1 || k === 4 :
          dorm ? k === 1 || k === 2 : openRail ? k === 1 || k === 5 : k === 1 || k === 2 || k === 5 || k === 6);
        if (stair) hasEntry = true;
        const width = Math.min(span-.41, stair ? 1.24 : outer ? 2.12 :
          white ? (k === 3 || k === 6 ? 1.98 : 1.33) : (i+phase)%3 === 1 ? 2.014 : 1.415);
        return {stair, outer, wide:width>1.72, width, pos:left+span/2, span, left, ...survey?.axis(i)};
      });

      let previous=0;
      for(const bay of bays) if(bay.stair) {
        const margin=Math.min(1.65,step*.67)*.5;
        baseSpan(previous,bay.pos-margin);
        previous=bay.pos+margin;
      }
      baseSpan(previous,L);
      // The deeper parts of loggias are inside the building footprint. Side
      // walls run the full height and the slab projects beyond the face.
      const depth = white ? 1.19 : high ? .94 : .81;
      const protrusion = openRail ? 1.03 : white ? .29 : .51;
      const inset = openRail ? .06 : depth;
      for (let i=0; i<count; i++) {
        const bay = bays[i], {pos:x, outer, stair, left, span:step} = bay;
        if (outer && !openRail) {
          const bottom = low + floorPitch;
          if (!bays[i-1]?.outer || i === 0)
            box(left, (H + bottom)/2, (protrusion-depth)/2, .166, H-bottom, depth+protrusion+.06, shade(stucco,.91), skin);
          box(left+step, (H+bottom)/2, (protrusion-depth)/2, .159, H-bottom, depth+protrusion+.04, shade(stucco,.88), skin);
          box(x, H-roofBand+.12, (protrusion-depth)/2, step+.07, .194, depth+protrusion+.17, cap, 'stone');
        }
        if (!stair && L>5 && i%3===1) {
          box(x, .41, .059, .66, .279, .071, 0x25231f, 'dark');
          for(let k=-2;k<=2;k++) box(x+.124*k, .41, .121, .021, .282, .029, iron, 'rust');
          box(x, .577, .103, .735, .065, .182, 0x8d897b, 'concrete');
        }
        if (survey ? i===9 || i===12 : i%2===0) box(x,H-roofBand*.55,.028,.344,.191,.047,0x33302c,'dark');

        for (let j = 0; j < n; j++) {
          const y = low + j*floorPitch;
          const ph = floorPitch;
          const captured = survey?.opening(i,j);
          const {pos:x,width:ww,wide} = captured || bay;
          const balcony = outer && j > 0;
          const z = balcony ? -inset : 0;
          if (balcony && survey) {
            survey.loggia(i,j,x,y,z,protrusion,step);
            continue;
          }
          const paint = shade(balcony ? accent : stucco, .904 + R()*.146);
          const near = j < 3, economical = !near && !captured && (complex || j > 7);
          const opening = captured ? captured.top-captured.base : balcony ? 2.196 : stair ? 1.18 : 1.521;
          const base = captured?.base ?? y + (balcony ? .068 : stair ? .36 : .671);
          const top = base + opening, cy = (base+top)/2;
          const brick = !captured && white && front && (i===3 || i===4) && j > 3 && j < n-1;
          const roomMat = brick ? 'exposed' : (red && !balcony) || (balcony && white) ? 'rose' : skin;
          const body = brick ? (survey ? 0xab9d8c : 0xd8bc94) : paint;
          if (stair && j===0) {
            entrance(b, x, step, low+floorPitch, paint, skin);
            continue;
          }
          // Four sections bound an actual rectangular hole, 31 cm deep.
          if (!captured) {
            const ls=x-ww/2-left, rs=left+step-x-ww/2;
            panel(left+ls/2+.009, y+ph/2, z, ls-.019, ph-.041, body, roomMat);
            panel(left+step-rs/2-.009, y+ph/2, z, rs-.019, ph-.041, body, roomMat);
            panel(x,(base+y+.019)/2,z,ww+.004,base-y-.019,body,roomMat);
            panel(x,(y+ph+top-.018)/2,z,ww+.004,y+ph-top-.018,body,roomMat);
          }
          // Concrete interior returns read in the missing panes, with a much
          // darker inner lining and an unpainted strip below the sill.
          box(x,cy,z-.706,ww+.07,opening+.06,.034,0x292621,'dark');
          if (captured) {
            survey.frame(captured);
            continue;
          }
          if (brick) {
            // Chipped render follows a ragged edge, not the rectangular panel.
            const sign = i === 3 ? 1 : -1;
            const margin = (step - ww) / 2;
            for(let t = 0; t < 11; t++) {
              const width = margin * (.14 + .68 * (.5+.5*Math.sin(1.63*j+t*.31)) + .11*R());
              box(x-sign*(step-width)/2,y+ph*(t+.5)/11,.012,width,.01+ph/11,.027,stucco,skin,0,0,(R()-.5)*.11);
            }
          }
          if (near && !balcony && R() < .15) {
            // Leftover fabric is set behind the frame, never a decal on glass.
            const width=ww*(.132+R()*.19);
            box(x-ww*.5+width*.56,cy,z-.407,width,opening-.04,.041,shade(frameLinen,.62+R()*.15),'wood',.16,0,.052);
          }
          box(x,base-.024,z-.091,ww+.194,.064,.404,shade(pick(stone),.91),'metal');
          const frame = pick(sash);
          const span = wide ? 3 : 2;
          const pitch = ww / span;
          if (!economical) {
            box(x,top-.036,z-.193,ww,.073,.118,shade(frame,.86),'wood');
            box(x,base+.029,z-.197,ww,.064,.128,frame,'wood');
            for(const sign of [-1,1]) box(x+sign*(ww-.065)/2,cy,z-.196,.074,opening,.109,frame,'wood');
          }
          for(let k=0;k<span;k++){
            const cx = x + (k-(span-1)/2)*pitch;
            const broken = R() < (near ? .41 : .264), split = !economical && R()<.25;
            if(k) box(cx-pitch/2,cy,z-.199,.071,opening,.112,shade(frame,.89+R()*.16),'wood');
            if(!broken) box(cx,cy,z-.234,pitch-.027,opening-.038,.02,pick(glazing),'glass');
            if(split) box(cx,top-.373,z-.181,pitch,.051,.056,frame,'wood');
            if(!economical && broken && R()<.17) {
              // One casement is ajar, revealing a second plane at a real angle.
              const yaw = .44+R()*.92, dx = Math.cos(yaw)*pitch*.5, dz = Math.sin(yaw)*pitch*.5;
              const ax = cx-pitch*.5, az = z-.175;
              box(ax+2*dx,cy,az+2*dz,.065,opening,.072,shade(frame,.82),'wood',-yaw);
              for(const sign of [-1,1]) box(ax+dx,cy+sign*(opening-.063)/2,az+dz,pitch,.064,.059,frame,'wood',-yaw);
              if(R()<.49) box(ax+dx,cy,az+dz,pitch-.033,opening-.096,.019,pick(glazing),'glass',-yaw);
            }
            if (!economical && !broken && R() < .067) {
              const kx = cx+pitch*.13, ky = cy+.074;
              for (let q=0;q<3;q++){
                const turn = q*2.08+R()*.46;
                const len = .125+R()*.207;
                box(kx+Math.cos(turn)*len*.5,ky+Math.sin(turn)*len*.5,z-.217,len,.011,.009,0x96a19c,'metal',0,0,turn);
              }
            }
          }
          if(!captured && !economical && R()<.64) {
            const wet = .12 + R()*.385;
            box(x + (R()<.5?-1:1)*(ww*.47),base-wet*.5-.057,z+.004,
              .022+R()*.087,wet,.011,shade(paint,.72),'concrete');
          }
          if (balcony) balustrade(b,x,step,y,z,protrusion,openRail,white,economical,R,pick,skin,floorPitch);
        }
        if (stair) {
          const ht = high ? 2.63 : 1.217;
          box(x,H+ht/2+.127,-2.36,step*.94,ht,3.57,shade(stucco,.817),skin);
          box(x,H+ht+.174,-2.36,step+.1,.162,3.73,cap,'metal');
          box(x,H+.63,-.52,1.34,.426,.127,0x252622,'dark');
        }
        if ((i+1)%5===0 && !side) {
          const h = .46+R()*.63;
          box(x,H+h*.5+.092,-2.87,1.36,h,.756,0xb6a08b,'brick');
          box(x,H+h+.089,-2.87,1.5,.119,.841,0x57534c,'metal');
          box(x,H+h+.215,-2.87,1.613,.096,.934,0x968a76,'concrete');
        }
      }
      if (L > 12) utilities(b,L,H,R);
      if (crest && f === primary) emblem(b,L,H);
    }
  };

  function balustrade(b,x,step,y,z,d,open,white,economical,R,pick,skin,pitch) {
    const box=b.box, width = step-.124, yTop=y+1.065;
    const support=shade(pick(stone),.94+R()*.16);
    box(x,y,(d+z)/2,step+.005,.162,d-z+.188,support,'concrete');
    box(x,y+.017,d+.077,step-.025,.083,.05,0x756857,'stone');
    if (!economical && R() < .38) {
      const centre = x + (R()-.5)*width*.685;
      box(centre,y-.026,d+.108,.27+R()*.34,.089,.037,0x67533f,'stone');
      box(centre-.10,y-.056,d+.117,.287,.022,.021,0x804d34,'rust');
    }
    const repair = R();
    if(open) {
      for(const sign of [-1,1]){
        const end=x+sign*width/2;
        box(end,y+.583,d,.036,.975,.052,iron,'rust');
        box(end,yTop,d*.5,.051,.063,d+.077,0x7d604e,'rust');
        if(!economical) for(let n=1;n<5;n++) {
          box(end,y+.52,d*n/5,.019,.88,.024,iron,'rust',0,(n%2-.5)*.216);
        }
      }
    }
    if(repair < .075 && !economical) {
      for(let j=0;j<13;j++)box(x+(j-6)*width/13,y+.507,d,.032,.981,.041,iron,'rust');
    } else {
      const tint = white ? 0xdbd6c7 : pick([0xc3bdae,0x9f9e94,0x9c917e,0xbdb9ad,0xb0ada2]);
      box(x,y+.502,d,width,.797,.092,tint,repair>.95?'exposed':open?'concrete':'ribs');
      if(!economical && (!open || white)){
        const n=Math.max(9,Math.floor(width/.245));
        for(let i=1;i<n;i++)box(x-width/2+i*width/n,y+.493,d+.052,.034,.754,.033,shade(tint,.678),'metal');
      }
    }
    box(x,yTop,d,width+.093,.058,.068,0x644d3c,'rust');
    for(const sign of [-1,1]) box(x+sign*width*.422,y+.968,d,.041,.203,.048,iron,'rust');
    if(repair>.765 && repair<.951) {
      const count=4, color=pick(sash), h=pitch-1.159;
      for(let i=0;i<count;i++){
        const xx=x+width*((i+.5)/count-.5);
        box(xx-width/(2*count),y+1.064+h/2,d,.057,h,.079,color,'wood');
        if (R()>.32) box(xx,y+1.064+h/2,d-.039,width/count-.037,h-.027,.019,pick(glazing),'glass');
      }
      box(x,y+2.446,d,width,.056,.076,color,'wood');
    }
  }

  function entrance(b,x,width,upper,paint,skin) {
    const box=b.box, reach=1.544, w=Math.min(1.65,width*.67);
    const shoulder=(width-w)*.5;
    for(const s of [-1,1]){
      box(x+s*(w+shoulder)/2,upper*.5,-.21,shoulder-.025,upper-.023,.432,paint,skin);
      box(x+s*(w/2-.035),1.42,-.22,.095,2.52,.38,0x6e5d47,'wood');
      box(x+s*1.14,1.526,reach-.176,.065,2.731,.066,0x735038,'rust');
    }
    box(x,(upper+2.581)*.5,-.142,w,upper-2.599,.31,paint,skin);
    box(x,1.357,-.639,w,2.57,.14,0x151713,'dark');
    box(x-.337,1.291,-.348,w*.49,2.131,.061,0x50442f,'wood');
    box(x+.56,1.29,-.213,w*.293,2.146,.074,0x6c5a43,'wood',.495);
    box(x-.062,1.329,-.279,.043,.362,.084,0x7b7160,'metal');
    box(x,2.82,.727,Math.min(width,2.77),.194,reach+.235,0x797270,'stone');
    box(x,2.915,.743,Math.min(width,2.88),.063,reach+.267,cap,'rust');
    box(x,2.621,.455,.472,.119,.261,0x443d32,'metal');
    box(x,2.574,.457,.411,.059,.186,0x99978c,'glass');
    box(x,.082,-.102,w+.273,.184,.619,0x908a7b,'stone');
    for(let i=0;i<2;i++)box(x,.09-i*.041,.42+.439*i,w+.273,.195-i*.071,.47,0x9f9a88,'stone');
    box(x+.986,1.807,.044,.324,.251,.061,0x39464d,'paint');
    box(x+.985,1.809,.08,.173,.027,.014,0xd7d8bb,'paint');
  }

  function utilities(b,L,H,R) {
    const x = L-.411;
    b.rod(x,.405,.159,x,H+.1,.159,.079,0x8b8172,'metal',8);
    b.rod(x,.46,.159,x,.255,.526,.086,0x6d5943,'rust',8);
    for(let y=.8;y<H;y+=2.912)b.box(x,y,.085,.234,.056,.197,0x514b42,'rust');
    const spans = Math.ceil(L/12), h = 3.7+.17*R(), d=L/spans;
    for(let i=0;i<spans;i++){
      const n = 6;
      b.box(i*d+.033,h,.123,.064,.071,.288,iron,'rust');
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        b.rod((i+u)*d,h-.471*Math.sin(Math.PI*u),.245,
          (i+v)*d,h-.471*Math.sin(Math.PI*v),.245,.019,0x423e35,'metal',4);
      }
    }
  }

  function emblem(b,L,H) {
    const x=L*.5;
    b.box(x,H+1.37,-5.27,5.6,2.53,4.039,0xb0a795,'concrete');
    b.box(x,H+2.638,-5.27,5.92,.17,4.28,cap,'metal');
    for(const s of [-1,1]) {
      b.rod(x+s*1.027,H+2.73,-4.22,x+s*.594,H+6.78,-4.22,.073,iron);
      for(let j=0;j<11;j++){
        const a=j*.215-.36;
        b.rod(x+s*Math.cos(a)*2.12,H+5.25+Math.sin(a)*2.12,-4.19,
          x+s*Math.cos(a+.215)*2.12,H+5.25+Math.sin(a+.215)*2.12,-4.19,.106,0x93542b,'rust');
      }
    }
    for(let i=0;i<13;i++)b.box(x+(i-6)*.226,H+5.18,-4.19,.049,2.822-.036*(i-6)**2,.043,0x764d2d,'rust');
  }
})();
