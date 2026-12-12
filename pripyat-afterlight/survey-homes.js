/*
 * Pripyat: first-person residential exteriors. All profiles here generate real
 * geometry, in metres; never a photograph on a facade. See tools/RESIDENTIAL-SURVEY.md
 * for the elevation evidence, address disputes and limits of each reconstruction.
 * Mapped outlines and level counts © OpenStreetMap contributors (ODbL).
 */
(() => {
  'use strict';
  // Curated overrides are *per way*, not per street or neighbourhood.
  const address = {
    w84141390: {family:'tower', evidence:'photo', badge:'union', wall:0xcec5ad},
    w84141580: {family:'tower', evidence:'photo', badge:'republic', wall:0xc2bfb4},
    w175495067:{family:'letters',evidence:'photo', wall:0xe2e1d8},
    w84141392: {family:'brick', evidence:'diagram', dorm:3, wall:0xcabda6},
    w84141191: {family:'brick', evidence:'diagram', dorm:4, wall:0xccbfac},
    w84141273: {family:'brick', evidence:'diagram', dorm:7, wall:0xd9cdb6},
    w84141407: {family:'panel84',evidence:'photo', wall:0xccc6b5, band:0x8c857c, oblique:true},
    w84141559: {family:'slab',evidence:'photo', wall:0xab6757, end:0x995748, band:0x995748, n:6, main:.60, blue:0x775f4d},
    w84141668: {family:'slab',evidence:'photo', wall:0xd9d3c4, end:0xc2b3a4, n:8, main:1.57, blue:0x656c71},
    w84141287: {family:'pinwheel',evidence:'photo', wall:0xe9e3da, band:0xa87f70, fascia:0xb97e6a},
    w84141817: {family:'pinwheel',evidence:'photo', wall:0xebdecf, band:0xddccbb, fascia:0xba7e68, flank:0xb67c71},
    w209561886:{family:'pinwheel',evidence:'photo', wall:0xded8c8, band:0xc29782, fascia:0xbc8679},
    w84141818: {family:'arcade',evidence:'photo', wall:0xe6dcc0, blue:0x69808c, n:6, main:2.53},
    w84141771: {family:'pinwheel',evidence:'photo', wall:0xf2eee6, band:0xa36153},
    w84141500: {family:'short94',evidence:'photo', wall:0xe1dfd0, band:0xa77467},
    w84141613: {family:'slab',evidence:'photo', wall:0xcec7b9, end:0x9b6456, n:8, main:-.96, blue:0x696e70},
    w84141814: {family:'slab',evidence:'photo', wall:0xddd2bb, end:0xb06e58, n:8, main:-.96, blue:0x567eb4},
    w84141539: {family:'slab',evidence:'photo', wall:0xddd8c9, end:0xd3cabb, n:8, main:1.57, blue:0x68594d},
    w84141551: {family:'slab',evidence:'photo', wall:0xd4d3bf, end:0xc8c8b7, n:8, main:1.57, pair:true},
    w84141316: {family:'slab',evidence:'photo', wall:0xe4dbcf, end:0xccb8a8, n:4, main:.61, band:0x9f625c, blue:0x668c8d, air:true},
    w84141578: {family:'slab',evidence:'photo', wall:0xe2d6c5, end:0xbfb8ab, n:8, main:1.57},
    w84141562: {family:'slab',evidence:'photo', wall:0xddd8c6, end:0xc1b8a0, n:4, main:.64, band:0xaa7c72, air:true},
    w84141224: {family:'schoolHome',evidence:'photo', wall:0xd2d3cd, main:-.97},
    w84141319: {family:'schoolHome',evidence:'pair', wall:0xdddcd4, main:.62},
    w84141439: {family:'schoolHome',evidence:'pair', wall:0xd6d6cc, main:.62}
  };
  const dark=0x201e1c, iron=0x655240, grey=0x89857a, concrete=0xaca38f, cap=0x55514b;
  const enamel=[0xbab5a8,0xcac1a9,0xc6c5b7,0x897864,0xa19888,0xb7af97];
  const pane=[0x4c575c,0x485453,0x2a343a,0x353d40,0x454947,0x3c474b];
  const directions=[-1,1];
  function profile(a) {
    if (address[a.id]) return address[a.id];
    const m=window.RESIDENTIAL_MATCHES?.[a.id];
    if(!m || m.levels!==a.levels || m.qualified || (m.match && m.match!=='address+levels+use')) return null;
    const series={evidence:'series', wall:0xd6cebf, pitch:m.pitch};
    if(m.pr==='II-60-01/16-16Т' && a.levels===16)return {...series,family:'tower'};
    if(m.pr==='84' && a.levels===9)return {...series,family:'panel84',band:0x9c8b7c};
    if(m.pr==='121-60-25' && a.levels===9)return {...series,family:'pinwheel',band:0xa97261};
    if(/^111-60-(9|11|12)$/.test(m.pr) && m.sections && a.levels===5)
      return {...series,family:'slab',n:m.sections,end:0xb5856e};
    if(m.pr==='121' && a.id==='w84141336')return {...series,family:'letters'};
    if(m.pr==='1-447С-17' && a.levels===5) return {...series,family:'brick'};
    return null;
  }
  window.residentialProfile = profile;

  // Separate window head, jambs, rebate, sill, mullions and recessed panes.
  // The unglazed openings reveal the floor, lateral wall and fourth wall
  // of the shallow room behind them. Weathering is deterministic per address.
  function sash(c,x,y,z,width,height,door=false) {
    const {b,box,R,pick}=c, frame=pick(enamel);
    const n=width>1.91 ? 3 : width>1 ? 2 : 1, start=x-width/2, step=width/n;
    const head=y+height, near=y<7;
    for(const v of [y,head])box(x,v,z-.106,width+.032,.069,.113,frame,'wood');
    for(let i=0;i<=n;i++)box(start+i*step,y+height/2,z-.109,.063,height,.126,frame,'wood');
    box(x,y-.046,z-.009,width+.142,.055,.387,grey,'metal',0,.08);
    let absent=false;
    for(let i=0;i<n;i++){
      const at=start+(i+.5)*step, h=height-.069;
      if(R()<.21) { absent=true; continue; }
      const swivel=near && R()<.07 ? -.31 : 0;
      if(near){
        b.plane(at,y+height/2,z-.127,step-.055,h,0xffffff,'vitre',swivel);
        if(swivel){
          for(const s of directions)box(at+s*step*.456,y+height/2,z-.127-s*step*.456*Math.sin(swivel),.037,h,.043,frame,'wood',swivel);
        }
      }
      else box(at,y+height/2,z-.127,step-.055,h,.014,pick(pane),'glass',swivel);
    }
    if(!door && height>1 && R()<.48)box(start+step*.5,head-.36,z-.069,step,.047,.061,frame,'wood');
    if(door){
      box(start+step*.5,y+.38,z-.077,step-.026,.689,.048,frame,'wood');
      box(start+step*.5,y+.756,z-.055,step,.069,.067,grey,'wood');
    }
    if(absent||near){
      const size=Math.max(.2,1.81+z);
      box(x,y-.098,z-.19-size/2,width+.045,.115,size,0x574e44,'concrete');
      box(start+.045,y+height/2,z-.19-size/2,.095,height,size,0x524f49,'concrete');
      if(near){
        box(x,head+.042,z-.19-size/2,width+.045,.097,size,0x353433,'concrete');
        const left=R()>.5?-1:1;
        box(x+left*(width*.5-.16),y-.142,z+.03,.045,.276,.028,0x7d7462,'metal');
        if(absent && R()<.33)box(x,y+.35,z-.032,width*.92,.101,.066,0x756451,'wood',0,0,.26);
      }
    }
  }

  function entrance(c,x,span,top,mode='door') {
    const {box,b,skin,tint}=c, width=Math.min(span-.17,mode==='wide'?2.67:1.75);
    const head=mode==='wide'?2.73:2.59, part=(span-width)/2, reach=mode==='wide'?2.16:1.36;
    const shade=mode==='wide'?0x586969:0x645344;
    for(const s of directions) {
      box(x+s*(span-part)/2,top/2,-.161,part-.01,top,.334,tint,skin);
      box(x+s*(width/2-.035),1.37,-.163,.09,2.46,.39,0x615644,'wood');
    }
    box(x,(head+top)/2,-.162,width,top-head,.335,tint,skin);
    box(x,head/2,-1.47,width+.04,head,.14,0x161715,'dark');
    for(const s of directions){
      box(x+s*width/2,head/2,-.769,.1,head,1.35,0x72695e,'concrete');
      const tilt=s===1?.4:0;
      const xx=x+s*width/4;
      box(xx,1.34,-.42,width*.49,2.109,.078,shade,'wood',tilt);
      if(!tilt) {
        box(xx,1.65,-.362,width*.36,.995,.05,0x2a2926,'dark');
        b.plane(xx,1.65,-.334,width*.36,.995,0xffffff,'vitre');
        box(xx,.718,-.362,width*.36,.563,.05,0x4d483e,'wood');
        box(xx+width*.163,1.17,-.278,.051,.323,.082,iron,'metal');
      }
    }
    box(x,head-.14,-.329,width,.258,.081,0x35312d,'dark');
    b.plane(x,head-.14,-.286,width,.258,0xffffff,'vitre');
    box(x,head-.30,-.24,width,.071,.165,shade,'wood');
    box(x,head+.11,reach/2-.065,width+.91,.205,reach+.34,concrete,'stone');
    box(x,head+.224,reach/2-.065,width+1,.062,reach+.37,cap,'metal');
    box(x,head-.066,.35,.416,.124,.218,0x837f6a,'metal');
    box(x,head-.14,.35,.336,.058,.162,0xd1cfa6,'glass');
    for(let i=0;i<3;i++){
      const h=.312-i*.096;
      box(x,h/2,.18+i*.435,width+.69+i*.109,h,i?.45:1.037,0x978d7b,'stone');
    }
    for(const s of directions) {
      const px=x+s*(width*.5+.26);
      b.rod(px,1.122,.38,px,.884,1.17,.029,iron,'rust');
      for(const z of [.38,1.17])b.rod(px,.181,z,px,z>.6?.922:1.128,z,.026,iron,'rust');
    }
    box(x-width*.5-.193,1.878,.012,.305,.412,.101,0x4b5148,'metal');
    for(let i=0;i<4;i++)box(x-width*.5-.193,1.937-i*.045,.072,.16,.017,.024,0xada890,'metal');
  }

  // One precast panel with a real hole; ground remains uninterrupted except
  // at an entrance. Stair windows are lower and shallower than the flats.
  function bay(c,left,span,j,kind='window',paint=c.tint,width=1.44,z=0) {
    const {box,base,pitch,skin,shade,R}=c;
    const x=left+span/2, y=base+j*pitch, next=y+pitch;
    const stair=kind==='stair', door=kind==='loggia', wall=kind==='blank';
    const color=shade(paint,.945+R()*.10);
    if(!j && (stair||kind==='wide'||kind==='entry')){
      entrance(c,x,span,next,kind);
      return;
    }
    if(!j){
      box(x,base/2,z-.123,span+.007,base,.286,c.plinth,'aggregate');
      box(x,base-.034,z+.011,span+.008,.075,.113,0xafa393,'stone');
      if(span>2 && R()<.26) {
        box(x,.34,z+.028,.433,.214,.032,0x272622,'dark');
        for(let i=-1;i<=1;i++)box(x+i*.106,.34,z+.056,.026,.228,.027,iron,'rust');
      }
    }
    function part(xx,v,w,h){
      if(w>.012 && h>.012) box(xx,v,z-.17,w,h,.34,color,skin);
    }
    // A three-centimetre inset in the concrete shell holds the sealant.
    if(skin!=='exposed'){
      box(left,y+pitch/2,z-.045,.044,pitch,.061,c.joint,'concrete');
      box(x,y,z-.045,span,.043,.063,c.joint,'concrete');
    }
    if(wall || span<.925){
      part(x,y+pitch/2,span-.028,pitch-.027);
      return;
    }
    const ww=Math.min(width,span-.202), side=(span-ww)/2;
    const bottom=y+(stair?.205:door?.14:.821), head=stair?bottom+.956:y+2.285;
    for(const s of directions)part(x+s*(ww+side)/2,y+pitch/2,side-.014,pitch-.028);
    part(x,(bottom+y)/2,ww,bottom-y-.02);
    part(x,(head+next)/2,ww,next-head-.016);
    sash(c,x,bottom,z,ww,head-bottom,door);
  }

  function gallery(c,x,y,z,span,reach,style,top) {
    const {box,shade,R,pitch}=c;
    const depth=reach-z, width=span-.056, edge=shade(0xc9c1b2,.902+R()*.123), open=style==='rail';
    box(x,y,(reach+z)/2,width+.083,.161,depth+.135,concrete,'concrete');
    box(x,y-.034,reach+.061,width,.081,.048,0x777166,'stone');
    if(top)box(x,y+pitch,(reach+z)/2,width+.145,.158,depth+.249,0x8e8779,'stone');
    if(open){
      for(const s of directions){
        const end=x+s*width/2;
        box(end,y+1.068,(reach+z)/2,.043,.062,depth,iron,'rust');
        for(let i=0;i<7;i++)box(end,y+.58,z+(i+.5)*depth/7,.028,.954,.03,iron,'rust');
      }
      if(R()<.128)for(let i=0;i<15;i++)box(x-width/2+(i+.5)*width/15,y+.514,reach,.032,.87,.036,iron,'rust');
      else box(x,y+.489,reach,width,.749,.072,edge,'ribs');
      box(x,y+1.06,reach,width+.037,.068,.062,iron,'rust');
      for(const s of directions)box(x+s*width*.42,y+.952,reach,.036,.223,.053,iron,'rust');
    }else{
      box(x,y+.562,reach,width,1.014,.117,edge,'aggregate');
      box(x,y+1.073,reach,width+.012,.052,.145,0xa9a193,'concrete');
      if(style==='deep'){
        for(const s of directions)box(x+s*width/2,y+pitch/2,(reach+z)/2,.124,pitch,depth,edge,'aggregate');
      }else{
        for(const s of directions){
          const end=x+s*width/2;
          box(end,y+.519,(reach+z)/2,.069,.806,depth,0xad8065,'rose');
          box(end,y+1.06,(reach+z)/2,.055,.061,depth,iron,'rust');
          box(end,y+.585,reach,.043,1.00,.073,iron,'metal');
        }
      }
    }
    if(y<8 && R()<.36){
      box(x+width*.15,y+.024,reach+.08,.28,.112,.053,0x72634d,'stone');
      box(x+width*.21,y-.012,reach+.111,.39,.032,.026,iron,'rust');
    }
  }

  function roofRoom(c,x,z,width,depth,h){
    const {H,box}=c;
    box(x,H+.12+h/2,z,width,h,depth,c.tint,'aggregate');
    box(x,H+.153+h,z,width+.232,.154,depth+.287,cap,'metal');
    box(x,H+.11+h*.562,z+depth/2,width*.45,h*.37,.08,0x262525,'dark');
    if(h>1){
      for(let j=0;j<4;j++)box(x,H+.11+h*(.398+j*.095),z+depth/2+.065,width*.469,.075,.117,0x716757,'metal');
      box(x,H+1.08,z-depth/2-.041,.92,1.91,.083,0x695747,'wood');
    }
  }

  function vent(c,x,z,h=.65,w=1.38){
    const {box,H}=c;
    box(x,H+.112+h/2,z,w,h,.86,0xaaa18b,'concrete');
    box(x,H+.123+h,z,w+.077,.091,.93,0x25231e,'dark');
    box(x,H+.234+h,z,w+.204,.104,1.074,0x786052,'rust');
  }

  function head(c){
    const {box,H,b,base,pitch,L,n,tint,skin}=c;
    const roof=base+pitch*n;
    // The global roof parcel is already present at H+.12, including holes.
    box(L/2,H/2,-Math.min(2.02,L*.13),Math.max(.05,L-.44),H,.082,0x26221f,'dark');
    box(L/2,(H+.18+roof)/2,-.157,L+.014,H+.18-roof,.322,tint,skin);
    box(L/2,H+.204,-.145,L+.12,.075,.418,cap,'metal');
    box(L/2,roof+.017,-.057,L+.027,.068,.162,grey,'concrete');
    if(L<9)return;
    const x=L-.305;
    b.rod(x,.431,.113,x,H+.1,.113,.063,0x756e65,'metal',8);
    b.rod(x,.44,.113,x,.211,.37,.075,0x6a5844,'rust',8);
    for(let j=0;j<n;j++)box(x,base+j*pitch,.096,.194,.049,.156,0x625144,'rust');
  }

  // II-60-01/16-16Т. Seven horizontal modules read from the almost square-on
  // roof view: three pairs of flush windows and two double-width recessed runs.
  // The return of one outer bay projects farther out on alternate storeys.
  function tower(c) {
    const {box,L,n,pitch,base,b,H,tint,front,R}=c;
    if(L<20){
      const step=L/5;
      for(let j=0;j<n;j++){
        for(const i of [0,1,3,4])bay(c,i*step,step,j,'blank');
        bay(c,2*step,step,j,j===0?'entry':'window',0x777979,1.56,-.49);
        if(!j || j===n-1)continue;
        // Stepped escape, including solid diagonal cheek and steel infill.
        const x=L/2, y=base+j*pitch, d=step*.44, dir=c.nz>0?1:-1;
        box(x+dir*d*.5,y,.068,d+.16,.17,1.19,concrete,'concrete');
        box(x+dir*d*.5,y+.557,.61,d+.16,1.03,.108,tint,'aggregate');
        for(let i=0;i<9;i++){
          const t=i/9;
          box(x-dir*d*(t+.05),y+(t+.1)*pitch,.046,d/9+.015,.134,1.092,grey,'concrete');
        }
        const angle=Math.atan2(pitch,-dir*d);
        box(x-dir*d*.5,y+pitch/2+.427,.575,Math.hypot(d,pitch)+.09,.491,.132,tint,'aggregate',0,0,angle);
        for(let i=0;i<7;i++){
          const t=i/7;
          box(x-dir*d*t,y+.506+pitch*t,.554,.034,.999,.038,iron,'rust');
        }
        b.rod(x,y+1.052,.554,x-dir*d,y+1.052+pitch,.554,.034,iron,'rust');
      }
      return;
    }
    const u=L/7;
    for(let j=0;j<n;j++){
      const y=base+j*pitch;
      for(const i of [0,3,6]){
        const left=i*u, mid=left+u/2;
        if(!front && i===3 && !j){entrance(c,mid,u,y+pitch,'wide');continue;}
        // Horizontal strip: corrugated cheek, sash, opaque spandrel, sash.
        const col=R()<.33?0xb7bbb4:0xabaeac;
        if(!j)box(mid,base/2,-.124,u,base,.258,c.plinth,'aggregate');
        box(mid,y+.365,-.16,u-.025,.728,.32,tint,'aggregate');
        box(mid,y+pitch-.308,-.16,u-.025,.604,.32,tint,'aggregate');
        box(left,y+pitch*.5,-.047,.066,pitch,.083,grey,'concrete');
        box(mid,y+.006,-.047,u,.056,.055,grey,'concrete');
        box(mid,y+1.46,-.135,u*.195,1.495,.146,col,'metal');
        for(const s of directions){
          box(mid+s*u*.419,y+1.461,-.091,u*.159,1.498,.155,col,'ribs');
          sash(c,mid+s*u*.219,y+.73,-.042,u*.241,1.474);
        }
      }
      for(const k of [1,4]){
        const mid=(k+1)*u;
        // The small return to the outer flat and the two long loggias share
        // a partition; changing depth shifts the silhouette, not a texture.
        const start=mid-u;
        const widths=[.31,.69,.69,.31];
        let at=start;
        for(let i=0;i<4;i++){
          const w=widths[i]*u, short=i===0||i===3;
          const x=at+w/2;
          const deep=(i===1)===(j%2===0);
          const z=short?-.53:-.89, reach=short?.022:deep?.692:.205;
          bay(c,at,w,j,short?'window':'loggia',0xc6bda8,short?1.31:2.56,z);
          gallery(c,x,y,z,w,reach,'deep',j===n-1);
          at+=w;
        }
      }
    }
    // A continuous narrow line of attic ventilation and the railing just
    // above it are clear in both towers. The crest belongs only to two.
    for(let i=0;i<14;i++){
      const x=(i+.5)*L/14;
      box(x,H-1.11,.009,L/14-.127,.166,.043,0x35312e,'dark');
      box(x,H-1.11,.041,.093,.173,.066,grey,'metal');
      box(x,H+.423,-.207,.034,.566,.041,iron,'rust');
    }
    box(L/2,H+.706,-.207,L,.043,.041,iron,'rust');
    if(!front)return;
    for(const z of [-2.31,-5.51,-10.54]){
      for(const p of [.057,.135,.26,.368,.613,.718,.827,.931]){
        if(z===-5.51 && p>.31 && p<.658) continue;
        vent(c,L*p,z,.32+R()*.192,1.12+R()*.39);
      }
    }
    roofRoom(c,L/2,-6.7,6.11,7.625,2.77);
    const ax=L*(c.badge==='republic'?.43:.565);
    b.rod(ax,H+2.89,-7,ax,H+6.97,-7,.038,iron,'metal');
    b.rod(ax-1.03,H+6.18,-7,ax+1.03,H+6.18,-7,.021,iron,'metal');
    if(c.badge) crest(c);
  }

  function crest(c){
    const {box,b,H,L,badge}=c, cx=L/2,cy=H+3.455,z=-2.24, union=badge==='union';
    const brass=union?0xb48f53:0xa49982, oxide=0x734937;
    for(const s of directions){
      box(cx+s*1.6,H+2.74,z-.375,.096,4.987,.11,iron,'metal');
      b.rod(cx+s*1.61,H+5.23,z-.3,cx+s*1.61,H+2.91,z-4.03,.069,iron,'metal');
    }
    for(const dy of [-1.4,-.79,.11,1.17,1.75])box(cx,cy+dy,z-.3,3.98,.061,.071,iron,'metal');
    // Built-up wreath, patinated disk, curved ribs and a five-point star.
    const wire=(x1,y1,x2,y2,r,color,depth=0)=>b.rod(cx+x1,cy+y1,z+depth,cx+x2,cy+y2,z+depth,r,color,'metal',6);
    for(let i=0;i<39;i++){
      const x=(i-19)/19, radius=Math.sqrt(1-x*x);
      box(cx+1.59*x,cy,z,.092,Math.max(.058,radius*3.18),.096,union?0x668884:0x795141,'metal');
    }
    for(const s of directions) {
      for(let i=0;i<29;i++){
        const a=-1.52+i*.096, u=Math.cos(a), v=Math.sin(a);
        wire(s*1.93*u,1.93*v,s*2.39*Math.cos(a+.13),2.39*Math.sin(a+.13),.082,brass,.08);
        wire(s*1.93*u,1.93*v,s*1.67*Math.cos(a+.17),1.67*Math.sin(a+.17),.053,brass,.09);
        if(i%6===1 && i<22)wire(s*1.67*u,1.67*v,s*2.28*Math.cos(a-.135),2.28*Math.sin(a-.135),.153,oxide,.179);
      }
      wire(0,-2.16,s*1.28,-1.827,.163,oxide,.198);
      wire(0,-2.16,s*.51,-2.406,.173,oxide,.203);
    }
    for(let i=0;i<14;i++){
      const t=2.65-i*.297, q=t-.297;
      wire(Math.cos(t)*1.01,Math.sin(t)*1.01,Math.cos(q)*1.01,Math.sin(q)*1.01,.058,brass,.133);
    }
    wire(-.87,-.86,.18,-.226,.115,brass,.138);
    wire(-.589,.564,.671,-.802,.113,brass,.224);
    wire(-.846,.211,-.151,.917,.182,brass,.233);
    for(let i=0;i<5;i++){
      const t=i*Math.PI*.4, q=t+Math.PI*.8;
      wire(.401*Math.sin(t),2.276+.401*Math.cos(t),.401*Math.sin(q),2.276+.401*Math.cos(q),.062,oxide,.103);
    }
  }

  // Free-standing channel letters. Each polyline is folded into steel strokes,
  // so light passes *between* letters even when viewed from behind the roof.
  const strokes={
    Х:['00 46','06 40'], А:['00 26 40','12 32'], Й:['06 00 46 40','17 37'],
    Б:['46 06 00 30 41 42 33 03'], У:['06 23','46 10 00'],
    Д:['00 11 16 36 31 40','01 41'], Е:['46 06 00 40','03 33'],
    Т:['06 46','26 20'], О:['10 30 41 45 36 16 05 01 10'],
    М:['00 06 23 46 40'], Р:['00 06 36 45 44 33 03'],
    І:['26 20'], И:['06 00 46 40'], Н:['06 00','03 43','46 40'],
    К:['00 06','02 46','13 40'], С:['45 36 16 05 01 10 30 41'],
    Л:['00 10 26 46 40']
  };
  function lettering(c,span) {
    const {box,b,H}=c;
    const inscription='ХАЙ БУДЕ АТОМ РОБІТНИКОМ А НЕ СОЛДАТОМ';
    const unit=span/(inscription.length+.9);
    for(const y of [.29,.86])box(span/2,H+y,-.616,span,.058,.067,iron,'rust');
    for(let i=0;i<inscription.length;i++){
      const glyph=inscription[i];
      if(glyph===' ')continue;
      const x=(i+.96)*unit;
      box(x,H+.83,-.711,.06,1.42,.09,iron,'rust');
      b.rod(x,H+1.48,-.746,x,H+.147,-1.521,.037,iron,'rust');
      for(const path of strokes[glyph]) {
        const points=path.split(' ').map(p=>[(+p[0]-2)*unit*.164+x,+p[1]*.266+H+.352]);
        for(let k=1;k<points.length;k++){
          const [l,h]=points[k-1], [r,j]=points[k];
          box((l+r)/2,(h+j)/2,-.439,Math.hypot(r-l,j-h)+.082,.224,.175,0x915742,'rust',0,0,Math.atan2(j-h,r-l));
        }
      }
    }
  }

  function letters(c){
    const {L,n,base,pitch,nx,nz,f}=c;
    // The street front is the long straight NE edge. The photograph shows
    // four clusters of three narrow windows, separated by paired loggias.
    if(L>70){
      if(c.evidence==='photo')lettering(c,L);
      const group=L/4, width=group*.292, step=(group-width*2)/3;
      for(let g=0;g<4;g++){
        const start=g*group;
        for(let j=0;j<n;j++){
          for(let i=0;i<3;i++)bay(c,start+width+i*step,step,j);
          for(const pos of [start,start+group-width]){
            bay(c,pos,width*.51,j,'loggia',c.tint,2.24,-.56);
            bay(c,pos+width*.51,width*.49,j,'window',c.tint,1.968,-.56);
            gallery(c,pos+width/2,base+j*pitch,-.56,width,.91,'spotted',j===n-1);
          }
        }
      }
      return;
    }
    // On the long SW side the OSM polygon itself has the nine measured
    // setbacks. Work on the actual returns, not a rectangle over the wing.
    if(nx<-.72 && L>5 && f.p[0]>c.crossWing){
      const windows=L>8.9 && L<10.5, count=windows?3:L>10?2:1, span=L/count;
      if(windows){
        roofRoom(c,L/2,-3.26,3.813,3.46,1.49);
        for(const s of directions)vent(c,L/2+s*4.06,-6.84);
      }
      for(let j=0;j<n;j++)for(let i=0;i<count;i++){
        bay(c,i*span,span,j,windows?(i===1?'stair':'window'):'loggia',c.tint,windows?1.427:2.453,windows?0:-1.043);
        if(!windows)gallery(c,(i+.5)*span,base+j*pitch,-1.043,span,.198,'spotted',j===n-1);
      }
      return;
    }
    if(L<2.1|| (nx<-.72 && f.p[0]<c.crossWing) || (nz>.68 && L>12) || (nz<-.65 && L<16)){
      const cut=Math.max(1,Math.round(L/3.2));
      for(let j=0;j<n;j++)for(let i=0;i<cut;i++)bay(c,i*L/cut,L/cut,j,'blank');
      return;
    }
    // A further stair module sits on the cross wing.
    if(L>20){
      const groups=1, span=L/groups/7;
      for(let g=0;g<groups;g++){
        const x=(g+.5)*span*7;
        roofRoom(c,x,-3.13,3.81,3.64,1.64);
        for(const s of directions)vent(c,x+s*6.28,-5.93,.79);
        for(let j=0;j<n;j++)for(let i=0;i<7;i++){
          const balcony=i===0||i===6;
          bay(c,(7*g+i)*span,span,j,i===3?'stair':balcony?'loggia':'window',c.tint,balcony?2.16:1.482,balcony?-.916:0);
          if(balcony)gallery(c,(g*7+i+.5)*span,base+j*pitch,-.916,span,.332,'spotted',j===n-1);
        }
      }
      return;
    }
    const over=L<8, count=over?1:3, span=L/count;
    for(let j=0;j<n;j++)for(let i=0;i<count;i++){
      bay(c,i*span,span,j,over?'loggia':'window',c.tint,over?2.36:1.526,over?-1.018:0);
      if(over)gallery(c,(i+.5)*span,base+j*pitch,-1.018,span,.184,'spotted',j===n-1);
    }
  }

  // Dormitories. The IAEA line drawings depict the *bottom* of each
  // elevation. Upper windows and dimensions are reconstructions, not traced.
  function dormitory(c) {
    const {box,L,n,base,pitch,nx,nz,front,dorm,skin,tint}=c;
    const narrow=L<20, isSchool=skin!=='exposed';
    if(narrow){
      const seven=dorm===7, north=nz<0, west=nx<0;
      const one=dorm===4 && !north, closed=seven && !west;
      const pattern=closed?'_ _ _':one?'_ W _':'W _ W';
      let list=pattern.split(' ');
      if(isSchool)list=['_','W','_','W','_'];
      const size=L/list.length;
      for(let j=0;j<n;j++)for(const [i,k] of list.entries()){
        const basement=j===0 && (seven || dorm===4 && north) && i===1;
        bay(c,i*size,size,j,basement?'entry':k==='_'?'blank':'window',tint,1.81);
      }
      if(dorm===4 && north){
        // Recessed call box shown to the right of the basement entrance.
        box(L*.891,1.489,.106,.64,1.22,.301,0x476267,'metal');
        box(L*.891,1.485,.267,.515,.913,.034,0x34362f,'dark');
        box(L*.85,1.51,.313,.083,.446,.113,0x343431,'metal');
        for(let i=0;i<3;i++)box(L*.9,1.662-i*.13,.305,.141,.064,.061,grey,'metal');
      }
      if(dorm===3 && north) {
        for(const s of directions)box(2.07+s*.591,.612,.57,.135,1.19,1.586,0x887b6a,'stone');
        for(let i=0;i<5;i++)box(2.07,.712-i*.125,.22+i*.262,1.176,.154,.273,grey,'stone');
      }
      return;
    }
    const seven=dorm===7;
    // I-4,6,9,20,22,28. One door with canopy faces three smaller doors at 3
    // and 4; the eastern and western captions for 4 conflict in the report.
    const count=isSchool ? (L>78?35:17) : seven ? front?21:29 : dorm===4 ? front?19:24 : front?21:24;
    const entries=isSchool ? front?[Math.floor(count/2)]:[] :
      seven ? front?[10]:[5,22] : front?(dorm===4?[0,8]:[10]):[4,11,19];
    const d=L/count;
    for(let i=0;i<count;i++){
      const entry=entries.includes(i), x=(i+.5)*d;
      for(let j=0;j<n;j++){
        const style=entry?(j===0 && front && (i!==0||isSchool)?'wide':'stair'):'window';
        bay(c,i*d,d,j,style,tint,entry?1.25:isSchool?1.93:1.689);
      }
      if(isSchool)box(x,base+n*pitch+.382,.006,.41,.209,.054,dark,'dark');
      if(!front && !isSchool && entry) {
        for(let j=1;j<n;j++)box(x,base+j*pitch+.014,.013,d-.112,.181,.118,concrete,'concrete');
      }
    }
    if(!front)return;
    const behind=dorm===7?8.47:6.44;
    roofRoom(c,L*(seven?.696:.5),-behind,4.93,4.52,1.92);
    if(seven){
      for(const x of [.223,.399,.781])vent(c,x*L,x===.399?-10.421:-2.48,.67,3.08);
      for(let i=0;i<25;i++){
        if(i>14 && (i<20||i>23))continue;
        vent(c,(i+.701)*L/25,-6.12,.47,.86);
      }
    }else if(dorm===4){
      for(const f of [.094,.788,.896])vent(c,f*L,-3.28,.776,1.98);
    }else{
      for(const x of [.082,.169,.287,.648,.769,.893])vent(c,x*L,-9.43,.687,1.88);
      for(const x of [.112,.196,.296,.699,.862])vent(c,x*L,-2.613,.698,1.932);
    }
  }

  // Five-storey 111-60 stock. The project cards give 4 / 6 / 8 stair cores.
  // Handle stepped footprints as runs, not a row stretched across the yard.
  function slab(c) {
    const {L,n,pitch,base,front,tint,end,box,air,band,pair}=c;
    const long=Math.abs(Math.cos(c.f.angle-c.axis))>.89;
    if(!long || L<4.2) {
      const row=pair && L>8?4:Math.max(1,Math.round(L/4.55));
      for(let i=0;i<row;i++)for(let j=0;j<n;j++){
        bay(c,i*L/row,L/row,j,pair && row===4 && (i===1||i===2)?'window':'blank',end||tint,1.29);
      }
      return;
    }
    const units=c.coreCount;
    if(units===0){
      const cut=Math.max(1,Math.round(L/3.2));
      for(let i=0;i<cut;i++)for(let j=0;j<n;j++)bay(c,i*L/cut,L/cut,j);
      return;
    }
    const core=L/units;
    for(let g=0;g<units;g++){
      const start=g*core, center=start+core/2;
      if(front){
        vent(c,center-core*.229,-3.761,.426,1.26);
        vent(c,center+core*.214,-6.267,.543,1.144);
        if(g===0||g===units-1)roofRoom(c,center,-3.731,2.68,2.58,.992);
      }
      // Paired cantilever balconies on the public face; a separate window
      // rhythm, stair landing and entrance canopy on the courtyard face.
      const schema=front?['window','loggia','loggia','window']:['window','loggia','stair','window','window'];
      const ratios=front?[.228,.272,.272,.228]:[.228,.228,.186,.179,.179];
      let at=start;
      for(const [i,kind] of schema.entries()){
        const span=ratios[i]*core,x=at+span/2;
        for(let j=0;j<n;j++){
          const balcony=kind==='loggia' && j>0;
          const style=balcony?'loggia':kind==='stair'?'stair':'window';
          const paint=kind==='stair' && band?band:tint;
          bay(c,at,span,j,style,paint,balcony?2.36:kind==='stair'?1.355:i===0?1.87:1.39);
          if(balcony)gallery(c,x,base+j*pitch,0,span-.057,.959,'rail',j===n-1);
        }
        if(air)box(x,base+n*pitch+.359,.024,.502,.221,.053,0x29251f,'dark');
        at+=span;
      }
    }
  }

  // Four offset wings: 121-60-25. Long sides have a flush paired set of
  // openings and a deep two-bay loggia; the short exposed ends stay solid.
  function pinwheel(c) {
    const {L,n,pitch,base,box,tint,band,f,faces,ix}=c;
    if(L<8.71) {
      const small=L<3.99, spans=small?1:2;
      for(let j=0;j<n;j++)for(let i=0;i<spans;i++)
        bay(c,i*L/spans,L/spans,j,small && L>1.72?'window':'blank',small?band:c.flank||tint,1.12);
      return;
    }
    const after=faces[(ix+1)%faces.length];
    const reverse=after.L<3.86;
    const group=L*.486, step=(L-group)/2;
    const start=reverse?0:L-group;
    const entranceFace=c.entries.has(f);
    for(let j=0;j<n;j++){
      const y=base+j*pitch;
      for(const i of [0,1]){
        const left=start+i*group/2;
        bay(c,left,group/2,j,i?'window':'loggia',tint,i?1.78:2.178,-.978);
        const pos=(reverse?group:0)+i*step;
        const isStair=entranceFace && i===(reverse?1:0);
        bay(c,pos,step,j,isStair?'stair':'window',band,isStair?1.16:1.449);
      }
      gallery(c,start+group/2,y,-.978,group,.291,'deep',j===n-1);
    }
    if(c.fascia)box(start+group/2,base+n*pitch+.802,.023,group-.028,1.553,.057,c.fascia,'rose');
    const pos=reverse?group:0;
    for(const i of [0,1]){
      const x=pos+(i+.5)*step;
      box(x,base+n*pitch+.78,.017,step-.021,1.547,.035,band,'rose');
      box(x,base+n*pitch+.438,.051,.618,.205,.048,0x34312b,'dark');
    }
    if(entranceFace)roofRoom(c,pos+step,-3.756,4.027,3.632,2.205);
    vent(c,start+group/2,-3.013,.628);
  }

  function short94(c){
    const {L,n,pitch,base,box,tint,band}=c;
    if(L<4){
      for(let j=0;j<n;j++)bay(c,0,L,j,'blank',band);
      return;
    }
    const middle=L>8 && L<10.5, side=L>11 && L<17;
    const cells=middle?3:side?4:L>17?7:2, step=L/cells;
    for(let i=0;i<cells;i++){
      const isCore=middle && i===1;
      const terrace=L<8 && i===0 || L>17 && (i===0||i===cells-1);
      const x=(i+.5)*step;
      if(isCore)roofRoom(c,x,-3.396,4.37,3.814,2.031);
      if(side && i===1)vent(c,x,-2.73);
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        const paint=side && i===1?band:tint;
        if(!isCore)bay(c,i*step,step,j,terrace?'loggia':'window',paint,terrace?2.215:i%2?1.451:1.91,terrace?-.753:0);
        else if(j===0)entrance(c,x,step,y+pitch,'wide');
        else{
          for(const s of directions)box(x+s*step*.398,y+pitch/2,-.134,step*.207,pitch,.284,paint,'aggregate');
          sash(c,x,y+.107,0,step*.595,pitch-.218);
          box(x,y+.017,-.101,step*.616,.19,.261,grey,'concrete');
        }
        if(terrace)gallery(c,x,y,-.753,step,.443,'deep',j===n-1);
      }
    }
  }

  // 84-series nine-storey runs. The straight gallery front has a contrasting
  // attic; the stepped return carries the stair lights. Keep every mapped
  // fold, including short offsets on multi-section wings.
  function panel84(c) {
    const {box,H,L,n,base,pitch,tint,band,faces,ix,f}=c;
    const prev=faces[(ix+faces.length-1)%faces.length];
    const next=faces[(ix+1)%faces.length];
    const hardCorner=g=>Math.abs(Math.cos(f.angle-g.angle))<.32 && g.L>4.5;
    const end=L<14.26 && hardCorner(prev) && hardCorner(next);
    const attic=base+n*pitch;
    box(L/2,(H+.18+attic)/2,.017,L+.012,H+.174-attic,.042,band,'aggregate');
    if(L<3.51 || end){
      const size=Math.max(1,Math.round(L/3.37));
      for(let j=0;j<n;j++)for(let k=0;k<size;k++)bay(c,k*L/size,L/size,j,'blank',tint);
      return;
    }
    const show=L>19.5;
    const stair=c.entries.has(f);
    if(show){
      const runs=Math.max(1,Math.round(L/23.38)), span=L/runs;
      for(let r=0;r<runs;r++){
        const start=r*span, part=span/7;
        for(let i=0;i<7;i++){
          const x=start+i*part, balc=i<2||i>4;
          const core=stair && i===3;
          for(let j=0;j<n;j++){
            const floor=base+j*pitch;
            bay(c,x,part,j,core?'stair':balc?'loggia':'window',tint,core?1.31:balc?2.16:1.513,balc?-.769:0);
            if(balc)gallery(c,x+part/2,floor,-.769,part,.522,'deep',j===n-1);
          }
        }
        vent(c,start+part,-2.682,.631);
        vent(c,start+part*5.69,-6.487,.524);
        box(start+part*3.48,attic+.789,.057,.612,.208,.056,dark,'dark');
      }
      return;
    }
    const count=Math.max(1,Math.round(L/3.24)), width=L/count;
    const sideLoggia=c.oblique && ix===1;
    const mid=Math.floor(count/2);
    for(let i=0;i<count;i++){
      const core=stair && i===mid;
      const balc=sideLoggia && i<2;
      if(core){
        const x=(i+.5)*width;
        roofRoom(c,x,-3.295,3.98,3.51,1.337);
        box(x,attic+.611,.045,.528,.168,.044,dark,'dark');
      }
      for(let j=0;j<n;j++){
        bay(c,i*width,width,j,core?'stair':balc?'loggia':'window',core?band:tint,core?1.62:i%2?1.32:1.856,balc?-.442:0);
        if(balc)gallery(c,(i+.5)*width,base+j*pitch,-.442,width,.995,'rail',j===n-1);
      }
    }
  }

  // Lesi Ukrainky 4A: long open gallery grid with fluted, off-white
  // parapets, return fins and a few surviving timber screens.
  function arcade(c){
    const {L,n,base,pitch,tint,box,front}=c;
    if(L<14){
      for(let i=0;i<3;i++)for(let j=0;j<n;j++)bay(c,i*L/3,L/3,j,'blank');
      return;
    }
    if(!front){slab(c);return;}
    const span=L/18;
    for(let i=0;i<18;i++){
      const x=(i+.5)*span;
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        bay(c,i*span,span,j,'loggia',tint,2.284,-.795);
        gallery(c,x,y,-.795,span,.594,'deep',j===n-1);
        box(x,y+.561,.665,span-.146,.972,.031,0xd7d1b4,'ribs');
        if((i===4 && j===3)||(i===2 && j===1)||(i===12 && j===2)){
          for(let k=0;k<6;k++){
            const mid=i*span+(k+.5)*span/6;
            box(mid,y+1.846,.516,span/6-.009,1.474,.031,0x40525e,'glass');
            box(mid-span/12,y+1.846,.575,.064,1.512,.062,0xac9f87,'wood');
          }
        }
      }
      if(i%3===0)vent(c,x,-4.27);
    }
  }

  // Shared visual landmark geometry on the far LOD, so the skyline does
  // not suddenly gain a crest or a roof sign when a visitor approaches.
  window.buildResidenceSkyline=function(w,a,H) {
    const p=address[a.id];
    if(!p?.badge && a.id!=='w175495067')return;
    const P=a.points;
    const edge=P.map(([x,z],i)=>{
      const [u,v]=P[(i+1)%P.length];
      return {x,z,angle:Math.atan2(z-v,u-x),L:Math.hypot(u-x,v-z)};
    }).find(f=>Math.cos(f.angle-2.174)>.98 && f.L>(p.badge?35:85));
    if(!edge)return;
    const b=w.builder(edge.x,edge.z,edge.angle);
    const c={b,box:b.box,L:edge.L,H,tint:p.wall,badge:p.badge};
    if(p.badge){
      roofRoom(c,edge.L/2,-6.7,6.11,7.625,2.77);
      crest(c);
    }else lettering(c,edge.L);
  };

  const models={panel84,arcade,tower,letters,brick:dormitory,schoolHome:dormitory,slab,pinwheel,short94};
  window.buildSurveyResidence=function(w,a,contour,random,shade) {
    const p=profile(a);
    if(!p||a.holes?.length)return false;
    const faces=contour(a.points,false);
    if(faces.length<3)return false;
    const n=a.levels, R=random(a.id), pick=list=>list[Math.floor(R()*list.length)];
    const longest=faces.reduce((l,f)=>f.L>l.L?f:l), fam=p.family;
    const pitch=p.pitch||(fam==='tower'?2.8:n===9?2.7:2.694);
    const base=n>9?.726:n===9?.801:.759;
    const H=n*2.92+.46;
    const axis=p.main??(fam==='tower' && p.badge?2.174:fam==='brick'?(p.dorm===7?.603:-.965):longest.angle);
    const skin=fam==='brick'?'exposed':'aggregate';
    const crossWing=Math.min(...faces.map(f=>f.p[0]))+15.2;
    const entries=new Set();
    if(fam==='pinwheel'){
      // A compound OSM polygon can join several pinwheel modules at the
      // blank gables. Allocate entries by exposed wing, not per polygon.
      const wings=faces.filter(f=>f.L>8.71);
      const target=wings.reduce((a,f)=>Math.cos(f.angle-2.16)>Math.cos(a.angle-2.16)?f:a,wings[0]);
      for(const wing of wings)if(Math.cos(wing.angle-target.angle)>.94)entries.add(wing);
    }
    if(fam==='panel84'){
      const cores=faces.filter((f,i)=>f.L>8.66 && f.L<12.761 && faces[(i+1)%faces.length].L<3.11 &&
        faces[(i+faces.length-1)%faces.length].L<3.11);
      for(const f of cores.length?cores:[longest])entries.add(f);
    }
    const units=new Map();
    if(fam==='slab'||fam==='arcade') {
      for(const sign of directions) {
        const run=faces.filter(f=>Math.cos(f.angle-axis)*sign>.89 && f.L>=4.2);
        // Lenina 1a consists of two staggered four-section runs.
        const total=p.n*(a.id==='w84141562'?2:1), span=run.reduce((s,f)=>s+f.L,0);
        let at=0;
        for(const f of run){
          units.set(f,Math.round((at+f.L)*total/span)-Math.round(at*total/span));
          at+=f.L;
        }
      }
    }
    const tint=p.evidence==='series'?shade(p.wall,.911+.128*R()):p.wall;
    const plinth=p.blue||pick([0x727069,0x6d6959,0x65707b,0x746e64]);
    for(const [ix,f] of faces.entries()){
      const b=w.builder(f.p[0],f.p[1],f.angle);
      const c={...p,box:b.box,b,H,n,base,pitch,faces,ix,f,L:f.L,R,shade,pick,skin,plinth,tint,
        joint:p.end?0xc6beae:0x8c867d,axis,front:Math.cos(f.angle-axis)>.83,
        nx:Math.sin(f.angle),nz:Math.cos(f.angle),crossWing,entries,coreCount:units.get(f)??0};
      head(c);
      models[fam](c);
    }
    return true;
  };
})();
