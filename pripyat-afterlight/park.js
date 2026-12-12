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

  window.buildDodgemCabin = function (b) {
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

  };

})();

