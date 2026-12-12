/* Prypiat amusement park. Original geometry, metres; footprints in the map.
 * Profiles inferred from photographs, not survey drawings. Visual references:
 * https://commons.wikimedia.org/wiki/File:Ferris_wheel_in_Pripyat_(02710145).jpg
 * https://commons.wikimedia.org/wiki/File:Pripyat_-_Bumper_cars.jpg
 * https://coasterpedia.net/wiki/Chamomile
 * https://commons.wikimedia.org/wiki/File:Pripyat_AmusementPark.jpg
 */
(() => {
  'use strict';
  const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const iron = 0x7d5037, umber = 0x573e2c, rust = 0xb36a40, oxide = 0x935431;
  const teal = 0x55817d, cream = 0xddd4aa, charcoal = 0x302d28;
  const signs = [-1, 1];

  function rail(b, a, end, r = .03, c = iron, material = 'rust', n = 6) {
    b.rod(...a, ...end, r, c, material, n);
  }
  function disk(b, x, y, z, radius, thickness, color, material = 'rust', n = 16) {
    b.rod(x, y - thickness/2, z, x, y + thickness/2, z, radius, color, material, n);
  }
  // The actual A-frame legs are plate girders, not round pipes.
  function girder(b,x,z,topX,topZ,y,h,side){
    const dx=topX-x,dy=h-y,dz=topZ-z;
    const rx=Math.atan2(dz,dy),rz=-Math.atan2(dx,Math.hypot(dy,dz));
    const L=Math.hypot(dx,dy,dz),cx=(x+topX)/2,cy=(y+h)/2,cz=(z+topZ)/2;
    const ox=Math.cos(rz),oy=Math.sin(rz),zz=.116;
    b.box(cx,cy,cz,.362,L,.042,0x927c70,'wheelSteel',0,rx,rz);
    for(const k of [-1,1]){
      b.box(cx+ox*.154*k,cy+oy*.154*k,cz,.050,L,zz*2+.055,0x9d8b7f,'wheelSteel',0,rx,rz);
      b.box(cx,cy,cz+k*zz,.337,L,.029,k===side?0xa2978b:0x827268,'wheelSteel',0,rx,rz);
    }
    for(const u of [.035,.118,.282,.515,.736,.916]){
      const x1=x+dx*u,z1=z+dz*u,y1=y+dy*u;
      b.box(x1,y1,z1,.364,.084,.257,0x493a2e,'metal',0,rx,rz);
      for(const k of [-1,1])b.ball(x1+k*.11,y1+.037,z1+side*.142,.028,.022,.018,0x957f6c,'metal');
    }
    for(const k of [-1,1]){
      b.box(x+k*.235,y-.071,z,.087,.113,.28,0x67503c,'wheelSteel');
      for(const q of [-1,1])b.rod(x+k*.229,y-.125,z+q*.17,x+k*.229,y+.026,z+q*.17,.018,0x544432,'metal',8);
    }
  }
  // Opposite benches and open waist-high metal railings under a moulded cap.
  function gondola(b, x, y, i) {
    const base = y - 2.14;
    const yellow = [0xffc326, 0xf0af12, 0xfacc36, 0xf2b617, 0xefb626][i % 5];
    const cabin = i % 4 === 1 ? 0x733e29 : iron;
    disk(b, x, base + .014, 0, .849, .111, cabin);
    disk(b, x, base - .01, 0, .715, .133, 0xb18136, 'paint');
    disk(b, x, base + .062, 0, .83, .033, 0x766950, 'wood');
    disk(b, x, base - .07, 0, .52, .083, 0x563925);
    b.ball(x, y - .28, 0, 1.015, .18, 1.015, yellow, 'paint');
    disk(b, x, y - .298, 0, 1.01, .095, yellow, 'paint');
    disk(b, x, y - .357, 0, .993, .028, 0xad7420);
    disk(b, x, y - .102, 0, .15, .16, 0x7f4924);
    for (const s of signs) {
      // U-shaped hangers, seat/back and green lower sill.
      rail(b, [x, y, .943*s], [x, base, .845*s], .043, 0xd8be87);
      rail(b, [x, base + .02, .845*s], [x, base + .6, .875*s], .048, cabin);
      b.box(x + s*.512, base + .362, 0, .35, .06, 1.025, 0x715242, 'wood');
      b.box(x + s*.686, base + .58, 0, .037, .294, 1.03, i % 3 ? 0x5b6250 : oxide, 'rust', 0, 0, -.14*s);
      for (const t of signs) {
        rail(b, [x + s*.31, base + .03, t*.765], [x + s*.31, base + .867, t*.77], .024, cabin);
      }
    }
    const p = (a, h) => [x + .843*cos(a), base + h, .843*sin(a)];
    for (let j = 0; j < 8; j++) {
      const a = TAU*(j - .5)/8, e = a + TAU/8;
      rail(b, p(a, .855), p(e, .855), .023, j % 3 ? cabin : 0xb99c65);
      rail(b, p(a, .036), p(a, .855), .019, cabin);
      // The short rolled skirt catches the light on the lower half of each
      // basket; broken paint exposes a few dark vertical ribs.
      const mid = (a+e)/2;
      if ((j===2 || j===6) && (i+j)%7===0) continue;
      b.box(x+.788*cos(mid),base+.215,.788*sin(mid),.652,.418,.034,
        (i+3*j)%9 ? yellow : 0xbc823e,'paint',Math.PI/2-mid,-.097);
      rail(b, p(a,.031), p(a,.424), .018, (i+j)%4 ? 0xdc951b : iron, 'metal');
      rail(b, p(a,.424), p(e,.424), .022, 0x7d5929, 'rust');
    }
  }

  window.buildWheel = function buildWheel(b) {
    const r = 12.05, cy = 14.85, count = 20;
    const tip = (i, radius, z) => {
      const a = TAU * (i / count - .25) - .031;
      return [cos(a)*radius, cy + sin(a)*radius, z];
    };

    // Double steel rim. Spoke pairs are offset by half a bay; the drive
    // ring is carried inside the wheel, clear of the suspended baskets.
    for (let i = 0; i < count; i++) {
      const col = [iron, umber, oxide, iron, 0x73614e][i % 5];
      const [x,y] = tip(i, r, 0);
      rail(b, [x,y,-1.23], [x,y,1.23], .068, col);
      for (const s of signs) {
        const z = s*1.12, out = tip(i, r, z), next = tip(i+1, r, z);
        const mid = tip(i+.5, 9.16, z);
        rail(b, out, next, .054, col);
        rail(b, out, mid, .033, col);
        rail(b, mid, next, .033, col);
        rail(b, mid, tip(i+1.5, 9.16, z), .045, col);
        rail(b, mid, tip(i+.5, .61, z*1.18), .041, i%3 === 0 ? 0x818171 : col);
        rail(b, out, tip(i, .75, z*1.18), .023, col);
        rail(b, tip(i, 3.93, z*1.08), tip(i+1, 3.93, z*1.08), .023, col);
        if (s === 1) rail(b, mid, tip(i+1.5, 9.16, -z), .027, iron);
        b.rod(x, y, z*.936, x, y, z*1.08, .117, oxide, 'rust', 8);
      }
      gondola(b, x, y, i);
    }
    // Bearings, central axle and two separate A frames.
    rail(b, [0,cy,-2.14], [0,cy,2.14], .33, umber, 'metal', 16);
    for (const s of signs) {
      const z = s*1.75;
      rail(b, [0, cy, 1.12*s], [0, cy, z], .887, oxide, 'rust', 18);
      rail(b, [0, cy, z], [0, cy, z + s*.3], .64, iron, 'rust', 18);
      rail(b, [0, cy, 2.13*s], [0, cy, 2.17*s], .238, rust, 'rust', 14);
      b.box(0, .31, 3.09*s, 12.23, .42, .41, 0xa39b88, 'concrete');
      rail(b, [-4.26, 3.12, s*2.85], [4.26, 3.12, s*2.85], .095, iron);
      for (const t of signs) {
        const x = t * 5.23;
        b.box(x,.359,3.15*s,1.43,.72,1.32,0xadada4,'concrete');
        b.box(x,.739,3.15*s,.94,.055,.925,iron,'rust');
        girder(b,x,3.15*s,0,z,.77,cy,s);
        rail(b, [x - t*.49, .63, 3.15*s], [0, cy-.44, z], .056, iron);
        rail(b, [x,.77,3.15*s], [0, 3.12, 2.85*s], .054, 0x83533c);
        b.block(x,3.15*s,1.43,1.32);
      }
      b.block(0,3.09*s,11.93,.36);
      // Metal service ladder and fence along the loading stage.
      for (const t of signs) rail(b, [4.98, .83, t*.28+3.09*s], [.12, 14.55, t*.28+z], .026, iron);
      for (let j=0; j<38; j++) {
        const k = j/38;
        const x = 4.98 - 4.86*k, y = .83 + 13.72*k, zz = (3.09 - k*1.34)*s;
        rail(b,[x,y,zz-.276],[x,y,zz+.276],.015,iron);
      }
    }
    b.box(0,.27,0,10.52,.535,5.46,0x948e80,'concrete');
    b.block(0,0,10.52,5.46);
    for (let i=0;i<32;i++) {
      if (i===7 || i===23) continue;
      b.box((i-15.5)*.323,.55,0,.313,.031,5.4,i%5 ? 0x857867 : 0x6a5846,'wood');
    }
    for (const s of signs) {
      for (let j=0;j<3;j++) b.box(s*(5.32+.36*j),.093*(3-j),0,.365,.185*(3-j),4.15,0x998e7b,'concrete');
      b.block(s*5.72,0,1.12,4.14);
      for (const z of [-2.57,2.57]) {
        rail(b, [s*.11,1.51,z],[s*5.14,1.51,z],.032,iron);
        rail(b, [s*.11,.777,z],[s*5.14,.777,z],.021,iron);
        for (let j=0;j<16;j++) rail(b,[s*(.12+j*.333),.57,z],[s*(.12+j*.333),1.51,z],.016,iron);
      }
    }
    return {width:26.15,depth:7.65,height:27.02};
  };

  // Cars have an individual rot frame: the front is at local -Z.
  function car(b, x, z, angle, paint, wear) {
    const c = cos(angle), s = sin(angle), dx = .6, dz = 1.02;
    const pos = (u, h, v) => [x + c*u + s*v, h + .074, z - s*u + c*v];
    const box = (u,h,v,w,t,d,col,mat='rust',pitch=0) =>
      b.box(...pos(u,h,v),w,t,d,col,mat,angle,pitch);
    const line = (a,e,rad,col,mat='rust') => rail(b,pos(...a),pos(...e),rad,col,mat);
    const rubber = 0x39362e;
    b.block(x,z,dx*2,dz*2,angle);
    // Squared-off oval tyre: two long strips, centre and four rounded corners.
    box(0,.122,0,1.219,.205,1.39,rubber,'dark');
    box(0,.119,0,.62,.207,2.035,rubber,'dark');
    for (const t of signs) for (const side of signs) {
      disk(b, ...pos(t*.302,.118,.697*side), .309,.208,rubber,'dark',10);
    }
    box(0,.246,.01,1.052,.082,1.645,oxide);
    box(0,.312,.18,.831,.12,1.141,0x35312b,'dark');
    box(0,.313,-.527,1.01,.167,.575,wear === 1 ? oxide : paint,'paint');
    // Scooped hood, lip, round nose and the dark ventilation slot.
    box(0,.447,-.52,.766,.126,.543,paint,'paint',-.21);
    box(0,.383,-.831,.719,.105,.061,wear===2 ? 0x5a5a4a : teal);
    box(0,.36,-.865,.429,.04,.019,charcoal,'dark');
    for (const t of signs) {
      line([t*.246,.426,-.797],[t*.246,.426,-.867],.073,0x6a6952,'metal');
      line([t*.246,.426,-.867],[t*.246,.426,-.88],.055,wear===1 ? charcoal : 0xe9ddc0,'metal');
      box(t*.495,.369,.076,.114,.245,1.397,paint,'paint');
      box(t*.491,.477,.076,.118,.046,1.33,wear ? oxide : teal);
      box(t*.455,.452,-.514,.143,.177,.576,paint,'paint',-.195);
      if (wear!==2 || t===1) box(t*.457,.596,.492,.131,.314,.56,paint,'paint',-.31);
      box(t*.454,.651,.121,.137,.076,.258,oxide,'rust',-.31);
      // A scab of exposed metal on each flank.
      box(t*.555,.339,.157,.012,.08,.19 + .091*wear,iron);
    }
    box(0,.516,.751,1.016,.428,.109,paint,'paint',.09);
    box(0,.724,.747,1.032,.044,.123,teal);
    if (wear===2) {
      box(0,.466,.316,.797,.063,.449,0x73583f,'wood',.115);
    } else {
      box(0,.466,.318,.807,.132,.423,wear ? 0x574436 : 0x569b98,'paint');
      box(0,.67,.59,.777,.397,.111,wear ? iron : 0x4c9690,'paint',.158);
    }
    // A few of the vehicles have lost their controls or their trolley pole.
    if (wear!==2) {
      line([-.15,.42,-.33],[-.15,.616,-.135],.033,umber);
      const hand = (a) => [-.15+.15*sin(a),.616+.108*cos(a),-.135-.108*cos(a)];
      for (let j=0;j<8;j++) line(hand(j*TAU/8), hand((j+1)*TAU/8),.016,0x4a372a,'dark');
      line(hand(TAU/4),hand(3*TAU/4),.012,iron);
    }
    if (wear!==1) {
      const lean = .193+.062*sin(x);
      line([.338,.265,.788],[.338,.926,.8],.044,oxide);
      line([.338,.927,.8],[.338+lean,3.376,.915],.018,iron);
      line([.338+lean,3.376,.915],[.338+lean,3.4,.613],.022,umber);
    }
  }

  window.buildDodgems = function buildDodgems(b) {
    const w=24.15, d=8.7, h=3.78, span=4.025;
    // Open ends in the front rail permit walking among the cars. Low ride
    // surface remains close to grade so no step/slope extension is required.
    b.box(0,.007,0,w,.098,d,0x695a4c,'rust');
    for (let j=0;j<24;j++) {
      b.box(w*((j+.5)/24-.5),.059,0,w/24-.021,.019,d-.14,
        [0x776b5a,0x716757,0x6a6153,0x615440,0x81725d][(j*7)%5],'metal');
    }
    for (const t of signs) {
      b.box(0,.116,4.307*t,w,.193,.111,umber,'rust');
      b.box(12.02*t,.129,0,.136,.222,d,iron,'rust');
      b.box(12.076*t,.413,0,.06,.561,d,0x915e3d,'rust');
      b.block(12.023*t,0,.133,d);
      rail(b, [12.022*t,.865,-4.28],[12.022*t,.865,4.28],.036,iron);
      for (let i=0;i<9;i++) rail(b,[12.022*t,.59,-4.18+i*1.04],[12.022*t,.87,-4.18+i*1.04],.023,iron);
      // Long edge rails: damaged openings in two different places.
      for (let bay=0;bay<6;bay++) {
        const a = (bay-3)*span, z = t*4.29;
        if ((t===1 && (bay===1 || bay===4)) || (t===-1 && bay===3)) continue;
        b.block(a+span/2,z,span,.097);
        b.box(a+span/2,.281,z,span,.21,.057,0x9b6949,'rust');
        for (const y of [.425,.956]) rail(b,[a,y,z],[a+span,y,z],.024,iron);
        for (let k=1;k<11;k++) rail(b,[a+span*k/11,.425,z],[a+span*k/11,.956,z],.011,oxide);
      }
    }
    // Section through the canopy. Most of the sheet has disappeared,
    // leaving a trussed roof, hanging strips of cloth and contact grid.
    const top = z => h + .265 + 1.17 * (1-Math.abs(z)/5.27);
    for (let bay=-3;bay<=3;bay++) {
      const x = bay*span;
      for (const t of signs) {
        const z=4.29*t;
        b.box(x,.169,z,.336,.333,.33,0x999180,'concrete');
        b.box(x,(h+.09)/2,z,.129,h,.14,0x915336,'rust');
        b.block(x,z,.26,.27);
        b.box(x,3.25,z,.21,.381,.184,0x8c543a,'rust');
        rail(b,[x,2.82,z],[x,h,3.124*t],.049,iron);
        rail(b,[x,h,z],[x,top(t*5.27),t*5.27],.058,iron);
        rail(b,[x,top(t*5.27),t*5.27],[x,top(0),0],.065,iron);
        for (let j=0;j<4;j++) {
          const u = z*j/4, v = z*(j+1)/4;
          rail(b,[x,(j%2 ? h : top(u)),u],[x,(j%2 ? top(v) : h),v],.032,iron);
          rail(b,[x,h,u],[x,top(u),u],.027,oxide);
        }
        if (bay!==3) {
          rail(b,[x,2.893,z],[x+.917,h,z],.048,iron);
          rail(b,[x+span,2.893,z],[x+span-.917,h,z],.048,iron);
          rail(b,[x,3.05,z],[x+span,3.05,z],.028,iron);
        }
      }
      rail(b,[x,h,-4.29],[x,h,4.29],.061,umber);
    }
    for (let k=-6;k<=6;k++) {
      const z=5.27*k/6;
      b.box(0,top(z),z,25.3,.083,.061,k%2 ? oxide : iron,'rust');
    }
    for (const t of signs) {
      rail(b,[-12.65,h,4.29*t],[12.65,h,4.29*t],.052,iron);
      rail(b,[-12.65,h+.067,5.27*t],[12.65,h+.067,5.27*t],.039,oxide);
      for (let j=0;j<41;j++) {
        const x=-12.3+.607*j;
        if (sin(3.43*j + t) > -.35) continue;
        const len=.21+.77*(.5+.5*cos(j*131));
        b.box(x,top(5.27)-.476*len,5.27*t,.605,len,.029, j%4===0 ? 0xaaa18a : 0xbfb5a1,'plaster',.023*sin(j),.13*cos(j),.045*sin(j));
      }
    }
    for (let i=0; i<26; i++) rail(b,[-12.04,3.512,i*.34-4.25],[12.04,3.512,i*.34-4.25],.006,umber);
    for (let i=0; i<34; i++) rail(b,[i*.707-11.65,3.517,-4.29],[i*.707-11.65,3.517,4.29],.007,umber);

    // Remains of the pale blue operator booth at the short end. There
    // are no panes in the front frames and only one at the back.
    const bx=-11.23,bz=-2.46;
    b.block(bx,bz,1.614,2.571);
    b.box(bx,.572,bz,1.61,.98,2.567,0x669394,'paint');
    b.box(bx,1.071,bz,1.72,.092,2.67,cream,'wood');
    b.box(bx-.79,1.65,bz-.63,.046,1.07,1.201,0x4a615f,'metal');
    for (const t of signs) {
      for (let j=-1;j<=1;j++) b.box(bx+t*.78,1.635,bz+j*1.246,.061,1.121,.064,cream,'wood');
      b.box(bx,1.605,bz+t*1.249,.055,1.086,.053,cream,'wood');
      b.box(bx+t*.804,.761,bz,.038,.093,2.56,0xa7beb0,'paint');
    }
    b.box(bx,2.199,bz,1.632,.114,2.577,cream,'wood');
    b.box(bx,2.325,bz,1.819,.146,2.747,0x629f9a,'paint');
    b.box(bx,2.414,bz,1.89,.044,2.814,0x68544b,'rust');

    // Faded fibreglass shells. Positions are illustrative, not archival.
    const gold = 0xefbd45, blue = 0x578890;
    const cars = [
      [-10.54, 2.71,-.78, gold,1], [-9.36, .44,1.42,blue,0],
      [-7.56,-2.62,2.61,0xcdab57,0],[-5.068,1.64,.531,0xb3944b,2],
      [-3.34,-2.52,2.881,teal,1],[-.64,2.38,-1.34,gold,0],
      [1.71,2.03,-1.22,0xc68846,1],[3.77,-2.36,2.31,gold,2],
      [6.8,-1.97,-2.69,0xb99b57,0],[9.63,.425,-1.66,blue,1],
      [10.26,2.92,-.27,gold,0]
    ];
    for (const row of cars) car(b,...row);
    // Patches of floor growth: flattened, irregularly wound masses rather
    // than fully obscuring the original steel platform.
    for (let i=0;i<34;i++) {
      const x=11.6*sin(i*234.71), z=3.905*cos(i*24.13);
      b.ball(x,.071,z,.223+.09*sin(i),.021,.17+.05*cos(i),i%2 ? 0x6b6936 : 0x565934,'stone');
    }
    return {width:25.3,depth:10.55,height:5.26};
  };

  window.buildCarousel = function buildCarousel(b) {
    // Chamomile: a low hub and lattice arms supporting individual cages.
    const n=12, radius=5.28, deck=6.91;
    const radial = (a,r,h) => [sin(a)*r,h,cos(a)*r];
    disk(b,0,.026,0,deck,.098,0x898772,'concrete',32);
    disk(b,0,.242,0,1.63,.346,0x695b40,'rust',12);
    disk(b,0,.883,0,.473,1.184,umber);
    disk(b,0,1.425,0,1.083,.538,oxide);
    disk(b,0,1.662,0,.886,.241,0x95744b);
    disk(b,0,1.81,0,.48,.083,iron);
    b.block(0,0,2.39,2.39);
    for(let i=0;i<n;i++) {
      const a=i*TAU/n, d=TAU/n;
      const col=[0x9e5a36,0x9e7042,0xb27735,0x74422b][i%4];
      const p=(u,y,v)=>[sin(a)*(v+radius)+cos(a)*u,y,cos(a)*(v+radius)-sin(a)*u];
      const q=(theta,y,r=.807)=>p(r*cos(theta),y,r*sin(theta));
      const [x,,z]=p(0,0,0);
      // A section of handrail is missing at the entrance.
      if (i!==2 && i!==3) {
        for(let j=0;j<3;j++) {
          const a0=a+d*j/3, a1=a+d*(j+1)/3;
          rail(b,radial(a0,deck,.024),radial(a0,deck,.891),.025,oxide);
          for (const y of [.23,.878]) rail(b,radial(a0,deck,y),radial(a1,deck,y),.023,iron);
          const [bx,,bz]=radial((a0+a1)/2,deck*cos(d/6),0);
          b.block(bx,bz,2*deck*sin(d/6),.062,(a0+a1)/2);
        }
      }
      // Mark the low lattice as solid even where the open tubes are thin.
      const [cx,,cz]=radial(a,2.85,0);
      b.block(cx,cz,.64,4.45,a);
      const [hx,,hz]=radial(a+d/2,3.535*cos(d/2),0);
      b.block(hx,hz,2*3.535*sin(d/2),.086,a+d/2);
      // Radial trusses: alternating light/dark flaked paint on exposed spars.
      for (const t of signs) {
        rail(b,radial(a+t*.115,.85,1.471),p(t*.256,1.81,0),.044,col);
        rail(b,radial(a+t*.213,.85,1.137),p(t*.256,1.81,0),.032,iron);
        rail(b,p(t*.256,1.81,0),p(.727*t,1.11,0),.042,oxide);
        rail(b,p(.727*t,1.11,0),p(.727*t,.319,0),.045,iron);
      }
      rail(b,radial(a,3.535,1.667),radial(a+d,3.535,1.667),.037,col);
      rail(b,p(-.372,1.81,0),p(.372,1.81,0),.068,umber);
      // Circular baskets have lost most of their wooden seat panels.
      disk(b,x,.226,z,.746,.079,0x594634,'rust',10);
      b.block(x,z,1.51,1.51,a);
      for (let j=0;j<10;j++) {
        const start=TAU*j/10,end=TAU*(j+1)/10;
        rail(b,q(start,.232,.732),q(start,1.056),.018,col);
        rail(b,q(start,.565,.771),q(end,.565,.771),.021,iron);
        if (j===2) continue;
        rail(b,q(start,1.056),q(end,1.056),.023,j%3===0 ? 0xb9a376 : iron);
      }
      for (const t of signs) {
        b.box(...p(0,.485,t*.414),.977,.044,.287,t===1 ? col : 0x665342,'wood',a);
        if (i%4!==1) b.box(...p(0,.764,t*.567),.867,.149,.036,0x8b5034,'rust',a);
      }
      // Remaining floor slats and gaps down to the concrete bed.
      for (let j=0;j<5;j++) {
        if ((i+j*3)%7===0) continue;
        b.box(...p((j-2)*.233,.27,.005),.217,.04,j%4 ? 1.17 : .95,j%2 ? 0x83755d : 0x625648,'wood',a);
      }
    }
    return {width:13.9,depth:13.9,height:1.886};
  };

  window.buildSwing = function buildSwing(b) {
    // Suspended swing boats, on the rectangular plinth between the two rides.
    const n=6, spacing=2.16, height=4.57;
    b.box(0,.03,0,14.04,.113,5.75,0x968c78,'concrete');
    for (const t of signs) {
      b.box(0,.31,2.2*t,13.43,.312,.126,0x795040,'rust');
      rail(b,[-6.58,.81,2.2*t],[6.58,.81,2.2*t],.036,iron);
      b.block(0,2.2*t,13.43,.19);
      rail(b,[-6.71,height,.152*t],[6.71,height,.152*t],.088,oxide);
      for (let i=0;i<=n;i++) {
        const x=(i-n/2)*spacing;
        b.box(x,.217,t*2.166,.47,.331,.477,0x897d6d,'concrete');
        rail(b,[x,.331,t*2.166],[x,height,.152*t],.069,iron);
        b.block(x,t*1.791,.263,1.10);
        if (i===0 || i===n) rail(b,[x,.867,1.912*t],[x,height,-.152*t],.045,iron);
      }
      for (let k=0;k<25;k++) {
        const x=(k-12)*.544;
        rail(b,[x,.308,2.2*t],[x,.811,2.2*t],.018,k%4 ? iron : oxide);
      }
    }
    for (let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*spacing;
      b.block(x,0,1.151,2.95);
      const shell=[0x975139,0x9a6b45,0x955c37][i%3];
      rail(b,[x-.631,height,0],[x+.631,height,0],.078,umber);
      b.box(x,.399,0,.915,.137,1.441,shell,'rust');
      for (const s of signs) {
        b.box(x,.592,1.082*s,.926,.129,.888,shell,'rust',-.452*s);
        b.box(x,.922,1.449*s,.914,.36,.065,iron,'rust',-.154*s);
        b.box(x,.807,.986*s,.921,.068,.299,i%3 ? 0x5c4832 : 0x8b7352,'wood');
        b.box(x,.977,.87*s,.361,.132,.066,0x75634f,'wood');
        for (const t of signs) {
          const u=x+.46*t;
          rail(b,[u,height,0],[u,.603,s*.984],.042,iron);
          rail(b,[u,.559,0],[u,1.104,s*1.445],.038,iron);
          rail(b,[u,.819,0],[u,1.221,s*1.445],.024,shell);
          rail(b,[u,.609,s*1.037],[u,1.105,s*1.051],.028,shell);
          rail(b,[u,.82,0],[u,.438,0],.031,iron);
        }
      }
    }
    return {width:14.04,depth:5.75,height:4.66};
  };
})();

