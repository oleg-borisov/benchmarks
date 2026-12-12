/*
 * Heroiv Stalingradu, 3A. Only the east building of the shopping group.
 * Archival shape, not an assertion about surviving letters or damage.
 * Footprint © OpenStreetMap contributors, way 84141649; project 272-12-33.
 * See tools/KULTTOVARY.md for registration, chronology and uncertainty.
 */
(()=>{
  'use strict';
  const ash=0xdbd6c9,plaster=0xe1ddce,putty=0xc6bca9,tarnish=0x6a5a4b;
  const concrete='civicMasonry',worn='civicGrime',tin='metal',oxide='rust';
  const sill=.706,deck=4.652,roof=10.084;
  const palette=[0xd9d3c7,0xdedbcf,0xe6e1d4,0xded9cb,0xe0dacb,0xd4cdc1];
  function edge(w,a,end){
    const ang=Math.atan2(a[1]-end[1],end[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang);
    const point=(u,y,v)=>[a[0]+u*c+v*s,y,a[1]-u*s+v*c];
    const inverse=(x,z)=>[(x-a[0])*c-(z-a[1])*s,(x-a[0])*s+(z-a[1])*c];
    return {b:w.builder(a[0],a[1],ang),L:Math.hypot(end[0]-a[0],end[1]-a[1]),point,inverse};
  }

  // Distinct sealing joints in a grid of precast wall panels, rather than a
  // photo plane. A few rust runs are an interpretation, not survey markers.
  function panels(b,x0,x1,y0,y1,n,m,offset=0){
    const dx=(x1-x0)/n,dy=(y1-y0)/m;
    b.box((x0+x1)/2,(y0+y1)/2,offset-.257,x1-x0,y1-y0,.399,0x998e7d,worn);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;
      b.box(x,y,offset-.037,dx-.023,dy-.019,.091,palette[(i*3+j*5+n)%6],concrete);
      if((j+2*i)%5===0&&dy>1){
        const h=.173+.10*((i+j)%3);
        b.box(x-dx/2+.102,y+dy/2-h*.5,offset+.014,.049,h,.014,0x958879,worn,0,0,.026);
      }
    }
  }

  function cornice(f,service=false){
    const {b,L}=f;
    const n=Math.max(2,Math.round(L/1.53));
    const segments=service?[[0,L*.766],[L*.766+2.089,L]]:[[0,L]];
    for(const [a,end] of segments){
      const x=(a+end)/2,w=end-a,k=Math.max(1,Math.round(w/1.53));
      b.box(x,.287,-.216,w,.807,.454,0x5d5148,worn);
      for(let i=0;i<k;i++)b.box(a+(i+.5)*w/k,.313,.021,w/k-.016,.638,.065,
        i%3?0x665b4d:0x584f42,concrete);
      b.box(x,sill-.067,.011,w+.04,.099,.156,0x97836a,concrete);
    }
    b.box(L/2,roof-.047,-.134,L+.051,.164,.441,0x635b51,tin);
    b.box(L/2,roof+.057,-.109,L+.114,.065,.601,0x928574,tin);
    for(let i=0;i<=n;i+=2)b.box(i*L/n,roof+.087,-.103,.029,.016,.603,tarnish,oxide);
    b.plane(L/2,.032,.432,L,.947,0x4a3e34,'contact',0,-Math.PI/2);
  }

  // Stop beyond the photographed reveals. No generic opaque low-detail
  // building remains behind the display line, and there is no interior route.
  function room(f,start,end,bottom,top,d){
    const {b}=f,w=end-start,x=(start+end)/2;
    b.box(x,(bottom+top)/2,-d,w,top-bottom,.223,0x585143,worn);
    b.box(x,top-.058,-d/2,w,.124,d,0x947f6c,'shopSoffit');
    b.box(x,bottom+.068,-d/2,w,.137,d,0x877967,worn);
    for(let u=start+2.812;u<end-.3;u+=6.104){
      b.box(u,(bottom+top)/2,-d+1.01,.336,top-bottom,1.976,0x877761,concrete);
      b.box(u,top-.169,-d/2,.339,.236,d,0x776b5a,concrete);
    }
  }

  function pane(b,u,lo,hi,z,width){
    b.plane(u,(lo+hi)/2,z,width,hi-lo,0xffffff,'vitre');
  }
  function sash(b,x,lo,w,z){
    const h=1.325,y=lo+.5*h;
    for(const s of [-1,1]){
      b.box(x+s*(w/2-.022),y,z,.063,h,.128,putty,tin);
      b.box(x,y+s*(h/2-.047),z,w,.093,.132,putty,tin);
    }
    const a=x-w/2+.406;
    b.box(a,y,z+.016,.052,h-.067,.144,0xb5ab96,tin);
    b.box(a-.174,y+.168,z+.027,.347,.047,.145,0xb9ae9d,tin);
    pane(b,a-.176,lo+.073,y+.169,z+.017,.322);
    pane(b,a-.176,y+.17,lo+h-.079,z+.017,.322);
    pane(b,x+.178,lo+.079,lo+h-.077,z-.032,w-.467);
    for(const v of [.196,1.116])b.rod(a+.03,lo+v,z+.066,a+.03,lo+v+.078,z+.066,.011,tarnish,oxide);
  }

  function door(b,x,base,z,w,count){
    const step=w/count,h=2.315;
    for(let i=0;i<count;i++){
      const u=x-w/2+(i+.5)*step,handle=u+(i%2?-1:1)*(step/2-.174);
      for(const q of [-1,1])b.box(u+q*(step/2-.042),base+h/2,z,.085,h,.118,putty,tin);
      for(const [v,t] of [[.171,.341],[.944,.127],[2.256,.112]])
        b.box(u,base+v,z,step-.103,t,.126,v<.3?tarnish:putty,tin);
      pane(b,u,base+.337,base+.903,z,step-.126);
      pane(b,u,base+.984,base+2.205,z,step-.126);
      b.rod(handle,base+.846,z+.161,handle,base+1.259,z+.161,.02,0x81694e,tin,8);
      for(const y of [.874,1.232])b.rod(handle,base+y,z+.154,handle,base+y,z+.018,.018,tarnish,tin);
    }
    b.box(x,base+.031,z+.034,w,.062,.27,tarnish,tin);
    b.box(x,base+h+.06,z,w+.053,.129,.19,putty,tin);
  }

  // The archival sign on the windowed elevation reads ТОВАРЫ ДЛЯ ДОМА.
  // The name КУЛЬТТОВАРЫ is a map label, not a basis for a second sign.
  const strokes={
    Т:[[[.02,1],[.98,1]],[[.5,1],[.5,0]]],
    О:[[[.54,.013],[.764,.058],[.909,.228],[.98,.49],[.917,.745],[.764,.925],[.50,.99],
      [.25,.925],[.072,.757],[.023,.49],[.076,.224],[.25,.075],[.54,.013]]],
    В:[[[.12,0],[.12,1],[.637,1],[.837,.913],[.88,.716],[.794,.583],[.581,.524],[.12,.524]],
      [[.589,.524],[.821,.476],[.926,.283],[.867,.109],[.69,.019],[.12,.019]]],
    А:[[[.003,0],[.50,1],[.993,0]],[[.201,.325],[.799,.325]]],
    Р:[[[.12,0],[.12,1],[.641,1],[.818,.946],[.914,.747],[.84,.584],[.633,.489],[.12,.489]]],
    Ы:[[[.09,1],[.09,0],[.478,0],[.617,.042],[.716,.238],[.615,.459],[.476,.507],[.09,.507]],
      [[.94,1],[.94,0]]],
    Д:[[[.166,.089],[.383,.99],[.731,.99],[.825,.089]],[[.032,-.077],[.032,.094],[.958,.094],[.958,-.077]]],
    Л:[[[.034,0],[.498,1],[.973,0]]],
    Я:[[[.889,0],[.889,1],[.344,1],[.143,.957],[.064,.747],[.14,.587],[.354,.497],[.888,.497]],
      [[.499,.496],[.05,0]]],
    М:[[[.057,0],[.057,1],[.495,.391],[.936,1],[.936,0]]]
  };
  function letters(b,start,length,inscribed){
    const text='ТОВАРЫ ДЛЯ ДОМА',pitch=length/text.length,y=roof+.308;
    for(const level of [roof+.145,roof+.254])b.box(start+length/2,level,-.42,length+.34,
      .054,.064,tarnish,oxide);
    for(let j=0;j<=text.length;j++){
      const x=start+j*pitch;
      b.box(x,roof+.151,-.466,.043,.33,.06,0x79614b,oxide);
      b.rod(x,roof+.227,-.429,x,roof-.035,-1.033,.021,tarnish,oxide);
      const glyph=strokes[text[j]];
      if(!glyph||!inscribed)continue;
      const scale=pitch*.863,thickness=.183;
      const mid=x+pitch*.5;
      for(const k of [-1,1])b.box(mid+k*.323,roof+.376,-.414,.054,.369,.126,0x645849,tin);
      for(const line of glyph)for(let k=1;k<line.length;k++){
        const [u0,v0]=line[k-1],[u1,v1]=line[k],dx=(u1-u0)*scale,dy=(v1-v0)*1.107;
        const u=mid+(u1+u0-1)*scale/2,v=y+(v0+v1)*.5535;
        const a=Math.atan2(dy,dx),l=Math.hypot(dx,dy);
        b.box(u,v,-.361,l+.078,thickness,.254,0x958878,tin,0,0,a);
        b.box(u,v,-.221,l+.067,thickness-.026,.033,0xede4d1,'plain',0,0,a);
      }
    }
  }

  // Window bands seen independently on the ground and from a tower.
  function windowFacade(f){
    const {b,L}=f,pitch=L/6,first=pitch*.494,last=first+pitch*3,doorStart=L*.766;
    for(const [a,end,n] of [[0,first,1],[last,doorStart,1],[doorStart+2.089,L,1]])
      panels(b,a,end,sill,roof,n,7);
    panels(b,first,last,sill,2.073,3,1);
    panels(b,first,last,3.396,6.021,3,2);
    panels(b,first,last,7.344,roof,3,2);
    for(const lo of [2.073,6.021]){
      room(f,first,last,lo-.288,lo+1.694,3.823);
      for(let j=0;j<3;j++){
        const u=first+j*pitch,x=u+pitch/2,opening=pitch-.435;
        for(const s of [-1,1])
          b.box(x+s*(pitch/2-.109),lo+.664,-.228,.218,1.328,.457,ash,concrete);
        for(let i=0;i<4;i++)sash(b,x+opening*((i+.5)/4-.5),lo,opening/4,-.203);
        b.box(x,lo+.005,-.059,opening+.164,.057,.463,0x91806a,tin,0,.11);
        b.box(x,lo-.062,.159,opening+.156,.053,.041,tarnish,oxide);
      }
    }
    // Deep vertical opening at the left edge of the service projection.
    const d=doorStart+1.045;
    panels(b,doorStart,doorStart+2.089,8.231,roof,1,1);
    b.box(d,4.459,-1.737,2.117,7.623,.241,0x5a4c40,worn);
    for(const s of [-1,1])b.box(d+s*.99,4.442,-.807,.126,7.598,1.606,0xbbb2a1,concrete);
    door(b,d,.187,-.787,1.708,2);
    b.box(d,2.767,-.305,3.967,.224,2.334,putty,concrete);
    b.box(d,2.838,.896,3.997,.117,.099,0x7d6a53,tin);
    for(let j=0;j<3;j++){
      const u=d+(j-1)*.606;
      pane(b,u,2.887,8.221,-.691,.597);
      b.box(u-.299,5.559,-.674,.045,5.341,.091,tarnish,tin);
    }
    for(const y of [2.928,4.181,5.485,6.814,8.182])
      b.box(d,y,-.691,1.824,.064,.135,putty,tin);
    // Deep grooved apron in the shadow of the secondary door.
    b.box(d,.084,-.383,1.988,.197,.846,0x74695b,worn);
    letters(b,3.716,20.914,true);
  }
  // Light wraps around the projected corner. All frame pieces have a
  // separate section. The middle rail is offset from the upper panes.
  function display(f,a,end,lo,hi,z,n,transom){
    const {b}=f,span=(end-a)/n;
    for(let i=0;i<=n;i++){
      const x=a+i*span;
      b.box(x,(lo+hi)/2,z,.085,hi-lo,.149,putty,tin);
      b.box(x,(lo+hi)/2,z+.091,.029,hi-lo,.046,0x948572,tin);
      if(i===n)break;
      const mid=x+span/2;
      for(const v of [lo+.068,transom,hi-.054])
        b.box(mid,v,z+.020,span-.032,.082,.126,putty,tin);
      pane(b,mid,lo+.091,transom-.031,z-.046,span-.061);
      pane(b,mid,transom+.03,hi-.088,z-.046,span-.061);
    }
    b.box((a+end)/2,lo+.045,z+.084,end-a+.161,.084,.368,0x93806a,tin,0,.071);
  }

  function displayFloor(f,n,corner=false){
    const {b,L}=f;
    b.box(L/2,4.604,-.168,L,.993,.65,0xa69b89,concrete);
    b.box(L/2,9.493,-.203,L,1.176,.731,0xbfb3a2,concrete);
    const step=L/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*step;
      for(const h of [4.594,9.514]){
        b.box(u,h,.168,step-.024,h>6?1.165:.942,.112,
          palette[(3*i)%palette.length],concrete);
        b.box(u,h-.497,.193,step-.012,.067,.117,0x8e8477,tin);
      }
    }
    display(f,0,L,5.082,8.936,-.19,corner?4:16,6.124);
    if(corner){
      display(f,0,L,.704,4.088,-.165,3,3.291);
      return;
    }
    display(f,L/4,L,.713,4.116,-.329,9,3.267);
    // Four glazed leaves are set back inside the first bay, based on the
    // standard elevation. The exact door recess is not visible in the photo.
    const u=L/8;
    for(const dir of [-1,1]){
      const x=u+dir*2.675;
      b.box(x,2.403,-.707,1.061,3.413,1.275,0xaea697,concrete);
      b.box(x,2.422,-.054,.973,3.273,.064,0xc0b6a2,concrete);
    }
    door(b,u,sill,-1.152,4.312,4);
    display(f,u-2.156,u+2.156,3.148,4.103,-1.152,4,3.82);
    b.box(u,4.016,-.639,L/4,.167,1.418,0x998474,'shopSoffit');
    b.box(u,sill-.022,-.613,4.497,.101,1.38,0xa39683,concrete);
    for(let j=0;j<=4;j++){
      const x=.136+(L-.272)*j/4;
      b.box(x,2.39,-.138,.283,3.462,.404,ash,concrete);
      b.box(x,.834,-.113,.318,.315,.448,0x897964,worn);
      b.box(x,7.006,-.436,.254,3.868,.268,putty,concrete);
      b.box(x,2.425,-2.576,.379,3.44,.379,0xa69584,concrete);
    }
    // A lateral sign frame is visible, but its full inscription is masked
    // by a pole and perspective. Do not silently duplicate the other text.
    letters(b,3.496,L-4.757,false);
  }

  function stoop(w,f){
    const {b,L,inverse,point}=f,x=L/8,width=5.998,depth=1.109,n=4,run=.313,end=depth+n*run;
    const ring=[[x-width/2-.121,0],[x+width/2+.121,0],[x+width/2+.121,end+.11],[x-width/2-.121,end+.11]]
      .map(([u,v])=>{const [a,,c]=point(u,0,v);return [a,c]});
    w.field.register(ring,'paving');
    b.box(x,sill/2-.038,depth/2,width,sill+.076,depth,0x968670,worn);
    b.box(x,sill-.04,depth/2,width+.041,.08,depth+.009,0xbab4a5,concrete);
    for(let i=0;i<n;i++){
      const top=sill*(1-i/n),mid=depth+(i+.5)*run;
      b.box(x,top/2-.052,mid,width,top+.087,run+.009,i%2?0xa69786:0xb4a492,worn);
      for(let j=0;j<4;j++)b.box(x+(j-1.5)*width/4,top-.037,mid+.014,width/4-.008,
        .074,run+.007,j%3?0xbdb6a4:0xafa796,concrete);
      b.box(x,top-.078,mid+run/2+.011,width-.081,.024,.024,0x74685b,tin);
    }
    for(const s of [-1,1]){
      const u=x+s*(width/2+.073);
      b.block(u,end/2,.132,end);
      b.box(u,sill/2-.021,depth/2,.13,sill+.06,depth,putty,concrete);
      for(let j=0;j<n;j++){
        const top=sill*(1-j/n);
        b.box(u,top/2-.023,depth+(j+.5)*run,.136,top+.067,run,putty,concrete);
      }
    }
    // Installed jointly with other retail steps after all town landmarks.
    (w.shopApproaches??=[]).push({x,width,y:sill,depth,n,run,end,point,inverse});
  }

  function plantRoom(f){
    // A long independent volume is visible from the adjacent tower. The
    // plan is projected onto the roof; its height is a drawing-based estimate.
    const {b}=f,x=17.749,z=-31.734,width=25.217,depth=9.697,base=roof-.072,h=3.979;
    b.box(x,base+h/2,z,width-.104,h,depth-.104,0xb7aa96,worn);
    for(const side of [-1,1]){
      const v=z+side*depth/2;
      for(let i=0;i<5;i++){
        const u=x+width*((i+.5)/5-.5);
        b.box(u,base+h/2,v,width/5-.019,h,.129,
          palette[(i+2+side)%6],concrete);
      }
      b.box(x,base+h-.012,v,width+.191,.133,.248,tarnish,tin);
      b.box(x+side*width/2,base+h/2,z,.117,h,depth,0xd4cbbc,concrete);
      b.box(x+side*width/2,base+h-.012,z,.192,.133,depth+.056,tarnish,tin);
    }
    b.box(x,base+h-.021,z,width,.148,depth,0x5b5350,'road');
    b.box(x,base+.073,z+depth/2+.101,width,.174,.168,tarnish,oxide);
    b.box(x-4.438,base+2.268,z+depth/2+.076,1.308,.94,.045,tarnish,tin);
    for(let k=0;k<8;k++)b.box(x-4.438,base+1.937+.098*k,z+depth/2+.118,
      1.118,.047,.119,0x857867,tin,0,.421);
  }

  window.nearKulttovaryGlass=(x,z)=>Math.hypot(x+580,z+442)<49;
  window.buildKulttovary=(w,a)=>{
    if(a.id!=='w84141649')return false;
    const p=a.points,faces=p.map((q,i)=>edge(w,q,p[(i+1)%p.length]));
    const [main,turn,recess,north,rear,south]=faces;
    w.field.register(p,'wall',a.holes);
    w.parcel(p,sill,'road',0x776b5a,3.8,a.holes);
    w.parcel(p,deck,'road',0x826b59,3.8,a.holes);
    w.parcel(p,roof-.015,'road',0x594e46,4.7,a.holes);
    for(const f of faces)cornice(f,f===north);
    windowFacade(north);
    for(const [f,n] of [[recess,2],[rear,6],[south,7]])panels(f.b,0,f.L,sill,roof,n,7);
    for(const [low,high] of [[sill,4.173],[4.998,8.982]]){
      room(main,0,main.L-3.448,low,high,5.982);
      room(turn,5.895,turn.L,low,high,3.522);
      main.b.box(main.L-1.703,high-.063,-2.961,3.542,.137,6.135,0x97846b,'shopSoffit');
    }
    displayFloor(main,4);
    displayFloor(turn,1,true);
    stoop(w,main);
    plantRoom(main);
    return true;
  };
})();
