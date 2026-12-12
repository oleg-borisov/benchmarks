/*
 * One surveyed map relation, NOT an extra shop plus a restaurant:
 * https://www.openstreetmap.org/relation/4122139 © OpenStreetMap contributors.
 * See tools/MARKET.md for the photographic control points and limitations.
 */
(()=>{
  'use strict';
  const ash=0xe0d9ca, band=0xa3937f, rail=0x65523d, iron=0x875032, tar=0x3e3734;
  const stone='civicMasonry',worn='civicGrime';
  const eave=9.79, underside=3.63;
  function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}

  // A local, right-handed frame per polygon edge: positive d is outdoors.
  // The actual edges are not exactly orthogonal and are NOT replaced by a box.
  function edge(w,a,b) {
    const theta=Math.atan2(a[1]-b[1],b[0]-a[0]),c=Math.cos(theta),s=Math.sin(theta);
    const point=(u,y,v)=>[a[0]+u*c+v*s,y,a[1]-u*s+v*c];
    const tri=(A,B,C,color,material='terrazzo')=>{
      const uv=([u,y,v])=>[.67*u,.78*v+.31*y];
      w.triangle(material,point(...A),point(...B),point(...C),uv(A),uv(B),uv(C),color);
    };
    return {b:w.builder(a[0],a[1],theta),L:Math.hypot(b[0]-a[0],b[1]-a[1]),point,tri};
  }

  // An opening is a hole through a thick spandrel assembly, never a black
  // rectangle stuck on a solid wall. No intact panes are assumed here.
  function course(f,lo,hi,pattern,start=0,end=f.L,opts={}){
    const {b}=f;
    const {sill=5.56,head=7.56,width=1.987,colour=ash,depth=.435,trim=true}=opts;
    const pitch=(end-start)/pattern.length,side=(pitch-width)/2;
    const slab=(x,y,w,h,tint)=>b.box(x,y,-depth/2,w,h,depth,tint,stone);
    const tone=[colour,0xdbd1bf,0xe3dacb,0xe4ddcd,colour,0xddd4c6];
    for(let i=0;i<pattern.length;i++){
      const left=start+i*pitch,x=left+pitch/2,sh=tone[i%tone.length];
      if(pattern[i]==='0')slab(x,(lo+hi)/2,pitch-.012,hi-lo,sh);
      else{
        slab(x,(sill+lo)/2,pitch-.012,sill-lo,sh);
        slab(x,(head+hi)/2,pitch-.012,hi-head,sh);
        for(const s of [-1,1]){
          slab(x+s*(side+width)/2,(sill+head)/2,side-.006,head-sill,sh);
          if(trim)b.box(x+s*(width/2-.021),(sill+head)/2,-.311,.038,head-sill,.11,rail,'metal');
        }
        b.box(x,sill+.017,-.136,width+.06,.059,depth+.193,band,'metal');
        if(trim)b.box(x,head-.016,-.278,width,.046,.069,iron,'rust');
      }
      b.box(left+.002,(lo+hi)/2,-.031,.017,hi-lo,.035,0x827665,worn);
      if(hi>9&&i%3!==1){
        const h=[.587,.782,.329,.49][i%4];
        b.box(left+.065,hi-h/2,.006,.056,h,.015,0x978978,worn,.007,0,.033);
      }
    }
  }

  function backing(f,lo,hi,from,to,offset){
    const {b}=f,len=to-from,mid=(to+from)/2;
    b.box(mid,(lo+hi)/2,-offset,len,hi-lo,.164,0x5e5143,worn);
    b.box(mid,hi-.048,-offset/2,len,.098,offset,0x5a4f42,'shopSoffit');
    b.box(mid,lo+.045,-offset/2,len,.093,offset,0x7d695b,worn);
    for(let i=from+3.1;i<to-.65;i+=6.08)
      b.box(i,(lo+hi)/2,-offset+.717,.384,hi-lo,1.33,0x80715f,worn);
  }

  function blind(f,lo,hi,start=0,end=f.L,step=2.98,col=ash){
    const {b}=f,n=Math.max(1,Math.round((end-start)/step)),pitch=(end-start)/n;
    b.box((start+end)/2,(lo+hi)/2,-.24,end-start,hi-lo,.386,band,worn);
    for(let i=0;i<n;i++)b.box(start+(i+.5)*pitch,(lo+hi)/2,-.022,
      pitch-.018,hi-lo,.068,i%4?col:0xd9d2c2,stone);
  }

  // The edge above the supermarket is an exposed girder. Rusted ceiling
  // remnants are visible among the crates and the blue category boards.
  function ceiling(b,r,width,depth){
    b.box(width/2,3.669,-depth/2,width,.154,depth,0x706354,'shopSoffit');
    const n=Math.floor(width/.62);
    for(let i=0;i<=n;i++){
      const x=.119+i*(width-.238)/n;
      b.box(x,3.478,-depth/2,.048,.095,depth,i%3?iron:rail,'rust');
      if(i%5===1){
        const z=-(1+r()*3);
        b.rod(x,3.47,z,x-.044,3.019,z-.037,.008,rail,'rust');
        b.rod(x-.044,3.019,z-.037,x+.099,2.739,z-.131,.008,rail,'rust');
      }
    }
    for(let j=0;j<depth/.695;j++){
      const z=-(.185+j*.69);
      b.box(width/2,3.406,z,width,.061,.047,j%2?rail:iron,'rust');
      if(j%4===0)b.box(width/2,3.504,z,width,.081,.109,0xb7ac94,'metal');
    }
    for(let i=0;i<9;i++){
      const x=.55+r()*(width-1.11);
      b.box(x,3.302,-.804,.061,.072,1.36,rail,'rust',.064,r()*.298,.117);
    }
  }

  function post(b,r,x,z,clad=false){
    b.box(x,1.962,z,.451,3.428,.463,clad?0xc59070:0xc2b7a4,clad?'tile':stone);
    b.box(x,.359,z,.506,.19,.512,0x806752,worn);
    if(clad){
      // Missing sections follow the columns in Franganillo 37746771745.
      for(let j=0;j<7;j++){
        const w=.051+r()*.115, h=.091+r()*.295;
        b.box(x+r()*.24-.114,1.02+2.18*r(),z+.237,w,h,.017,
          j%3?0x8e8162:0xbba589,worn,0,0,(r()-.5)*.81);
      }
    }
    b.plane(x,.302,z,1.14,1.01,0x533d33,'contact',0,-Math.PI/2);
  }

  // Repeated paired spirals in the iron barrier. The curves are small-gauge
  // rods in depth, interrupted at the two broken sections seen from outside.
  function barrier(b,start,end,z) {
    const n=Math.max(1,Math.round((end-start)/1.998)),pitch=(end-start)/n;
    for(let j=0;j<=n;j++){
      const x=start+j*pitch;
      b.rod(x,.281,z,x,1.39,z,.022,0xbd9671,'rust',7);
      if(j===n)break;
      for(const h of [.319,1.338])b.rod(x,h,z,x+pitch,h,z,.016,0xbda280,'rust');
      for(const sign of [-1,1]){
        const mid=x+.5*pitch,at=(u,h)=>[mid+u*sign,h,z+.014*sign];
        const pts=[at(.91,1.34),at(.91,.935),at(.45,.455)];
        for(let i=0;i<=13;i++){
          const a=Math.PI*(-.71+i*.145),radius=.379-i*.0145;
          pts.push(at(.32+radius*Math.cos(a),.739+radius*Math.sin(a)));
        }
        for(let i=1;i<pts.length;i++)b.rod(...pts[i-1],...pts[i],.011,
          i%6===0?0xc79962:0x996949,'rust');
        b.rod(...at(.86,.344),...at(.1,1.319),.012,0xb0814b,'rust');
      }
    }
  }

  function suspendedBoards(b){
    // Wording and paired magnolia-coloured light boxes, not invented brands.
    const words=[['ЖИРЫ','ЖИВОТНЫЕ'],['СЫРЫ','ТВОРОГ'],['СОКИ','ФРУКТОВЫЕ'],['КОНСЕРВЫ','ОВОЩНЫЕ']];
    for(let i=0;i<4;i++){
      const x=6.602+i*5.122,z=-6.107,y=2.896-i*.007;
      b.box(x,y,z,3.94,.684,.112,0x277590,'metal');
      for(const s of [-1,1]){
        b.rod(x+s*1.38,3.195,z,x+s*1.38,3.53,z,.012,rail,'rust');
        b.box(x,y+s*.326,z+.016,3.956,.031,.128,0x386077,'metal');
      }
      const offset=i&1?.85:-.85;
      b.box(x+offset,y,z+.092,.887,.851,.235,0x958667,'metal');
      b.box(x+offset,y,z+.219,.802,.785,.056,0xe2d6ae,'plain');
      for(let j=0;j<2;j++) {
        const txt=words[i][j];
        b.label(txt,x-offset*.66,y+.109-j*.216,z+.064,txt.length*.151,.157,0xffefcf,0,'bold');
      }
      for(let j=0;j<6;j++){
        const a=Math.PI*j/3;
        b.box(x-offset*1.913+.059*Math.cos(a),y+.059*Math.sin(a),z+.061,.037,.026,.014,0xf8e4b7,'plain',0,0,a);
      }
    }
  }

  function cabinet(b,x,y,z,width,height,depth,ry,rz,tint){
    const c=Math.cos(ry),s=Math.sin(ry),ca=Math.cos(rz),sa=Math.sin(rz);
    function piece(u,h,t,l,v,d,col,mat){
      const a=ca*u-sa*h;
      b.box(x+a*c+t*s,y+sa*u+ca*h,z-a*s+t*c,l,v,d,col,mat,ry,0,rz);
    }
    piece(0,0,-depth/2,width,height,.041,tint,'wood');
    for(const sign of [-1,1]){
      piece(sign*width/2,0,0,.038,height,depth,sign<0?tint:0x946951,'wood');
      piece(0,sign*height/2,0,width,.038,depth,tint,'wood');
    }
    piece(0,0,-.041,width,.037,depth*.81,0xa9987f,'wood');
    piece(0,height*.5,depth*.504,width+.033,.063,.029,0x925c45,'rust');
    b.plane(x,.3,z,width*1.27,depth*1.68,0x644333,'contact',ry,-Math.PI/2);
  }

  function threshold(f,r){
    const {b,L,tri}=f;
    b.box(L/2,.135,-6.436,L,.271,13.07,0x886a4e,worn);
    // Geometric ochre diamonds and broken green glass at the open frontage.
    const pitch=L/29;
    for(let i=0;i<29;i++)for(let j=0;j<4;j++){
      const x=i*pitch,z=.117-j*pitch,h=.284;
      const A=[x,h,z],B=[x+pitch,h,z],C=[x+pitch,h,z-pitch],D=[x,h,z-pitch];
      const dark=i%3?0x896044:0x8f6c55,light=0xd7b47d;
      if((j+i)%2){tri(A,B,C,light);tri(A,C,D,dark)}
      else{tri(A,B,D,dark);tri(B,C,D,light)}
    }
    b.box(L/2,.116,.318,L,.235,.427,0x81705f,worn);
    b.block(L/2,.294,L,.604);
    for(let i=0;i<38;i++){
      const x=(i+.5)*L/38;
      if(i%12!==3)b.box(x,.242,.311,L/38-.022,.061,.413,
        i%2?0xa29889:0xbeaf9a,stone,.01*r(),.02,(r()-.5)*.084);
    }
    for(let i=0;i<103;i++){
      const x=r()*L,z=.092-r()**2*2.88,w=.031+r()**3*.288,d=.027+r()*.143;
      const y=.302+r()*.018;
      tri([x,y,z],[x+w,y+.014,z+r()*.06],[x+w*.624,y+.008,z-d],0xffffff,'vitre');
      if(i%4===0)b.box(x,.336,z+.033,w,.032,d*.64,0x467872,'metal',r()*Math.PI,.17,.1);
    }
    for(let i=0;i<15;i++){
      const x=r()*(L-1.7)+.75,z=-r()*2.75;
      b.plane(x,.298,z,.713+r(),.73,0x5e4731,'contact',r(),-Math.PI/2);
      for(let j=0;j<8;j++){
        const u=x+(r()-.5)*1.32,v=z+(r()-.5)*.66,h=.017+r()*.058;
        b.box(u,.287+h/2,v,.042+r()*.228,h,.032+r()*.086,j%2?0xa58460:0xc0ad97,worn,r()*3.14,.109,r()*.206);
      }
    }
  }

  function debris(f,w){
    // Reuse the scene's measured Poly Haven debris relief, in small patches
    // around piles of displaced furniture; no scene photograph is projected.
    const material=w.materials?.chips;
    if(!material)return;
    const source=material.userData;
    if(!source.heights){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(source.height,0,0,256,256);
      source.heights=ctx.getImageData(0,0,256,256).data;
    }
    const n=19;
    for(const [cx,cz,d,h,a] of [[3.71,-1.58,3.83,1.83,-.41],[8.49,-.844,3.861,1.28,.197],
      [12.294,-2.61,4.931,2.81,.18],[16.378,-1.226,3.414,1.284,.124],
      [17.277,-2.91,2.672,1.677,.45],[21.98,-1.81,5.183,2.351,-.21],[27.453,-.796,3.21,1.674,.117]]){
      const {tri}=f,grid=[];
      for(let j=0;j<=n;j++){
        const row=[];
        grid.push(row);
        for(let i=0;i<=n;i++){
          const u=i/n,v=j/n;
          const variance=source.heights[(Math.round(255*u)+256*Math.round(255*v))*4]/255;
          const fade=Math.min(1,Math.max(0,5*(.53-Math.hypot(u-.5,v-.5))));
          const y=.257+fade*(.031+.138*variance);
          const x=(u-.5)*d,z=(v-.5)*h;
          row.push([cx+x*Math.cos(a)+z*Math.sin(a),y,cz+z*Math.cos(a)-x*Math.sin(a)]);
        }
      }
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const p=grid[j],q=grid[j+1];
        tri(p[i],q[i],p[i+1],0xcbbca3,'chips');tri(q[i],q[i+1],p[i+1],0xcbbca3,'chips');
      }
    }
  }

  function shop(f,r,w){
    const {b,L}=f;
    threshold(f,r);
    debris(f,w);
    ceiling(b,r,L,12.41);
    // Only the visible first strip behind the vanished storefront is staged.
    // The setback wall is a sight stop, NOT a traced interior floor plan.
    b.box(L/2,1.988,-12.355,L,3.369,.219,0x806553,worn);
    // Visually quiet larger ceramic courses behind the oxidised counters.
    for(let i=0;i<78;i++)b.box(i*L/78,1.988,-12.225,.021,3.368,.045,0x634534,worn);
    for(let j=0;j<9;j++)b.box(L/2,.397+j*.373,-12.219,L,.015,.045,0x634534,worn);
    for(const x of [6.8,16.9,23.02])b.box(x,1.394,-12.217,1.11,2.215,.096,0x29251f,'dark');
    for(const x of [.102,L-.121])b.box(x,1.919,-6.287,.208,3.411,12.36,0x8b7b63,worn);
    for(let i=0;i<5;i++){
      post(b,r,(i+.5)*L/5,-.553);
      post(b,r,(i+.5)*L/5,-5.329,true);
      post(b,r,(i+.5)*L/5,-10.318,true);
    }
    barrier(b,1.311,7.284,-2.61);
    barrier(b,9.12,19.213,-2.63);
    barrier(b,21.344,27.853,-2.656);
    suspendedBoards(b);
    for(const x of [3.3,8.19,12.878,18.742,24.371]){
      b.box(x,2.756,-10.387,3.597,.477,.083,0x366980,'metal');
      b.box(x-.332,2.722,-10.24,.81,.826,.151,0xd7c8a9,'metal');
      for(const s of [-1,1])b.rod(x+s*1.03,3.053,-10.391,x+s*1.03,3.546,-10.389,.01,rail,'rust');
    }
    // Casings lying askew beneath the unglazed openings.
    for(const x of [5.257,10.899,15.151,19.829,24.431]){
      b.box(x,.995,-7.77,2.026,1.379,.705,0xa29076,'rust',.14,.051,.056);
      b.box(x,1.727,-7.764,2.121,.095,.734,0xe5ddcb,'metal',.154,.095,.049);
      b.box(x+.112,1.195,-7.29,1.73,.672,.061,0x795141,'rust',.141,.105,.122);
    }
    for(let j=0;j<17;j++){
      const x=1.694+r()*(L-3.42),z=-4.247-r()*7.523;
      const h=.535+r()*.731,w=.715+r()*1.162;
      cabinet(b,x,.295+h/2,z,w,h,.449+r()*.457,(r()-.5)*1.603,(r()-.5)*.431,
        [0x864f33,0x9b785c,0x8a6c45,0x876b5c,0xc0aaa0][j%5]);
    }
    cabinet(b,14.689,.731,-2.001,1.751,.872,.682,-.34,.073,0xb0784d);
    cabinet(b,9.165,.861,-3.412,1.116,1.149,.607,-.332,.217,0xab9d80);
    cabinet(b,20.724,.698,-1.617,2.265,.754,.75,.19,-.122,0xb5a98b);
    // A fallen counter front and separate crumpled frame nest in the rubble.
    for(const x of [4.23,13.212,22.559,26.017]){
      b.box(x,.592,-1.285,2.04,.68,.093,0x9c5c37,'rust',-.239,-.796,.04);
      for(const side of [-1,1]) {
        b.rod(x+side*.851,.731,-1.253+side*.203,x+side*.809,.293,-.788+side*.197,.033,rail,'rust');
      }
    }
    for(let j=0;j<52;j++){
      const x=.81+r()*(L-2), z=-.639-r()*9.7;
      b.box(x,.358+r()*.233,z,.479+r()*.881,.048,.135+r()*.305,
        j%3?0x9f8460:0xc6b898,j%4?'wood':'rust',r()*Math.PI,r()*.457,r()*.531);
    }
  }

  // Two PERPENDICULAR freestanding signs. Each letter is outlined in wire
  // on a corroded channel, including the serifs in Stahlman's 2006 photograph.
  const strokes={
    Р:'1019 09195968655414 0020',Е:'69090060 0545 6967 6260',С:'6859190801105061 6967 6260',
    Т:'0969 3930 0709 6967 2050',О:'100108195968615010',А:'003960 1454 0010 5060',
    Н:'1019 5950 1555 0020 0929 4060 4969'
  };
  function letters(f,centre,width){
    const {b}=f,y=eave+.549,z=-.327,str='РЕСТОРАН',pitch=width/str.length;
    for(const h of [y-.349,y-.151]){
      b.box(centre,h,z,width+.336,.089,.129,0x684d3c,'rust');
    }
    for(let i=0;i<str.length;i++){
      const left=centre+(i-4+.089)*pitch,mid=centre+(i-3.5)*pitch;
      b.rod(mid,eave-.107,z-.052,mid,y+.683,z-.052,.039,0x754933,'rust');
      if(i%2===0)b.rod(mid,eave-.091,z-1.355,mid,y+.857,z-.052,.041,rail,'rust');
      const drift=([0,.021,-.006,.019,-.048,.033,-.006,.017])[i];
      for(const path of strokes[str[i]].split(' ')){
        let last;
        for(let j=0;j<path.length;j+=2){
          const sy=Number(path[j+1])*.128;
          const x=left+Number(path[j])*pitch*.135+sy*drift;
          if(last){
            const [u,h]=last,d=Math.hypot(x-u,sy-h),a=Math.atan2(sy-h,x-u);
            if(d>.0001){
              b.box((x+u)/2,y+(sy+h)/2,z,d+.073,.173,.181,i%3?0x8c4a35:0x633f32,'rust',0,0,a);
              if((i+j)%7!==1)b.rod(u,y+h,z+.102,x,y+sy,z+.102,.023,i%2?0xa99878:0xc2b086,'metal');
            }
          }
          last=[x,sy];
        }
      }
    }
  }

  function arcade(f,r,start,end,cols,depth){
    const {b}=f,len=end-start,mid=(start+end)/2;
    b.box(mid,.15,-depth*.5,len,.309,depth,0x8b7b62,worn);
    b.box(mid,3.664,-depth*.5,len,.223,depth,0x8d7f67,'shopSoffit');
    b.box(mid,1.96,-depth,len,3.31,.31,0x665344,worn);
    for(const x of cols)post(b,r,x,-.599);
    const n=Math.round(len/1.065);
    for(let i=0;i<n;i++){
      const x=start+len*(i+.5)/n;
      b.box(x,.193,.079,len/n-.016,.274,.251,i%3?0x8f826b:0xa29780,stone);
      b.box(x,3.476,-depth*.5,.056,.099,depth-.068,rail,'rust');
      if(i%3===0)b.box(x,3.442,-1.69,.184,.078,1.485,0xaaa18d,'metal');
      if(i%4===0){
        b.box(x,1.956,-depth+.229,.604,3.332,.399,0x9a8b75,worn);
        b.box(x-.793,1.452,-depth+.19,.811,2.284,.128,0x342e26,'dark');
      }
    }
    for(let i=0;i<Math.floor(len*2.85);i++){
      const x=start+.193+r()*(len-.386),z=-.21-r()*1.7;
      b.box(x,.352,z,.04+r()*.25,.036+r()*.059,.082+r()*.074,
        i%3?0x967454:0xbdae9a,i%2?'wood':worn,r()*3.12,.11,.08);
    }
    b.block(mid,.097,len,.246);
  }

  function foodWing(f,r){
    // South face: four square openings, solid corner; long side: eight.
    // 2017 frame 38464376986 corrects the former seven blocked-up bays.
    const short=f[12],long=f[13],A=short.b,B=long.b;
    blind(short,.021,eave+.221,0,2.624,1.36);
    blind(short,.021,eave+.221,short.L-2.37,short.L,.595);
    course(short,underside,eave,'1111',2.621,short.L-2.362);
    backing(short,3.83,eave-.147,2.373,short.L-1.61,5.346);
    arcade(short,r,2.623,short.L-2.367,[8.386],5.194);
    letters(short,8.52,14.864);
    A.box(1.87,8.314,.062,.541,.287,.18,0x6a5945,'rust');
    A.box(short.L-1.747,8.31,.117,.503,.276,.209,0x645343,'metal');

    blind(long,.021,eave+.224,0,.849,.447);
    blind(long,.021,eave+.217,long.L-.801,long.L,.448);
    course(long,underside,eave,'11111111',.84,long.L-.789);
    backing(long,3.839,eave-.139,.807,long.L-.711,5.361);
    arcade(long,r,.85,long.L-.808,[3.79,9.757,15.711,21.671],5.169);
    letters(long,12.722,20.79);
    for(const u of [.82,long.L-.78])B.box(u,5.113,.041,.218,10.116,.199,0xcac1af,stone);
  }

  function serviceSide(f){
    // South gable: the 2010 IAEA photograph resolves four, two and three
    // openings with solid infills in between them. The ground level is NOT
    // a second open storefront. Door and high vents read at this scale.
    const g=f[4],{b,L}=g;
    course(g,underside,eave,'11110110111');
    backing(g,3.85,eave-.12,.15,L-.13,4.981);
    blind(g,.046,underside,0,L,.913,0xd7ccbb);
    b.box(L/2,3.609,.024,L,.123,.229,0x705840,'rust');
    const door=L*.61;
    b.box(door,1.204,.043,1.083,2.267,.101,0x322f2c,'dark');
    b.box(door-.721,1.147,.286,.942,2.138,.118,0x805a46,'rust',.651);
    for(let j=0;j<3;j++){
      const x=L-(j+2)*1.522;
      b.box(x,2.897,.022,1.228,.585,.129,0x554633,'metal');
      for(let k=0;k<6;k++)b.box(x,2.68+k*.084,.121,1.226,.053,.066,0x795b3f,'rust',0,-.453);
    }
    for(const x of [.143,L-.167])b.box(x,5.02,.068,.296,10.03,.474,0xdcd6c7,stone);
    b.block(door-.64,.258,1.066,.62);
    course(f[6],underside,eave,'1',0,f[6].L,{width:2.026});
    arcade(f[6],seed(6),0,f[6].L,[],4.423);
    // Ends not resolved in street photographs get only a plain shell.
    for(const i of [0,1,2,3,5,8,10,14,15,17,19])blind(f[i],.023,eave);
    for(const i of [16,18]){
      const face=f[i],sequence=i===16?'11011010101':'001011';
      course(face,.054,4.722,sequence,0,face.L,{width:1.079,sill:1.231,head:3.076});
      course(face,4.722,eave,sequence,0,face.L,{width:1.079,sill:5.683,head:7.493});
      backing(face,.133,eave-.102,0,face.L,3.03);
    }
  }

  function squareSide(f,r,w){
    const g=f[7],stair=f[9],left=f[11];
    course(g,underside,eave,'1111111111');
    backing(g,3.861,eave-.188,0,g.L,5.991);
    shop(g,r,w);
    course(stair,underside,eave+.077,'1',0,stair.L,{width:1.029,sill:5.873,head:7.597});
    blind(stair,.032,underside,0,stair.L,1.204);
    backing(stair,3.791,eave-.11,0,stair.L,2.237);
    for(const x of [.092,stair.L-.091])stair.b.box(x,4.978,.657,.23,9.975,1.744,ash,stone);
    const joint=left.L-5.374;
    course(left,underside,eave,'1111',0,joint);
    backing(left,3.856,eave-.152,0,joint,4.527);
    arcade(left,r,0,joint,[6.22],4.253);
    const x=joint+2.25;
    blind(left,.025,eave,joint,x-1.071,1.09);
    blind(left,.025,eave,x+1.071,left.L,1.09);
    left.b.box(joint,4.94,.101,.344,9.875,.56,ash,stone);
    left.b.box(0,4.941,.108,.381,9.877,.545,ash,stone);
    // Two narrow stair lights on the joint with the taller block.
    for(const [lo,hi,y] of [[.025,6.18,4.74],[6.18,eave,7.927]]){
      course(left,lo,hi,'1',x-1.071,x+1.071,{width:1.101,sill:y-.794,head:y+.794});
    }
    backing(left,.04,eave-.07,x-1.073,x+1.073,2.447);
  }

  function parapets(f,top){
    for(const {b,L} of f){
      b.box(L/2,top+.035,-.071,L+.057,.136,.398,0x554941,'metal');
      b.box(L/2,top-.109,-.081,L-.012,.16,.234,0x958875,stone);
    }
  }

  function volunteers(w,f) {
    // Vegetation clusters on the 2017 shopping-centre approach and along the
    // planted edge in the 2019 aerial. Positions are illustrative, not surveyed.
    if(!w.trees)return;
    const r=seed(4122140);
    for(const [i,u,v,h,type] of [
      [7,3.14,3.91,7.52,2],[7,4.9,5.346,4.538,0],[7,5.41,4.078,2.11,1],
      [7,22.17,6.276,5.184,0],[7,21.78,5.52,2.381,1],[7,23.3,7.456,8.143,3],
      [11,3.987,7.055,2.56,0],[11,4.72,7.32,3.487,3],[11,12.43,4.767,4.384,2],
      [12,2.163,2.981,3.516,1],[12,3.34,2.746,1.526,0],
      [13,7.64,5.113,8.92,2],[13,7.21,4.918,2.581,1],[13,19.87,4.92,9.13,3],
      [13,19.514,4.294,5.381,0],[13,21.08,3.714,3.283,1],
      [4,2.208,3.06,9.77,2],[4,24.35,2.614,7.493,2],[4,25.812,2.97,2.56,1]
    ]){
      const [x,,z]=f[i].point(u,0,v);
      if(!w.field.free(x,z,.55)||w.field.ground(x,z)==='road')continue;
      w.trees.push({x,z,h,type,yaw:r()*6.28,variant:Math.floor(r()*3),shade:.69+r()*.21});
      if(h>=3.3)f[i].b.block(u,v,.167,.167);
      f[i].b.plane(u,.084,v,h*.386,h*.329,0x554536,'contact',0,-Math.PI/2);
    }
  }

  function upperVolumes(w,a){
    // Recovered independently from the equirectangular view; the two roofs
    // are not a complete third storey. See tools/market_survey.py.
    const c=Math.cos(.59695),s=Math.sin(.59695);
    const loc=(x,z)=>[-96.795+c*x+s*z,51.7445-s*x+c*z];
    const b=w.builder(...loc(0,0),.59695);
    const high=13.08;
    function build(ring,openings){
      const p=ring.map(q=>loc(...q)),f=p.map((q,i)=>edge(w,q,p[(i+1)%p.length]));
      w.parcel(p,high,'road',0x584e45,4.34);
      parapets(f,high);
      for(let i=0;i<f.length;i++){
        const face=f[i],mask=openings[i];
        if(!mask)blind(face,eave-.08,high);
        else{
          course(face,eave-.068,high,mask,0,face.L,{sill:10.086,head:11.817,width:.969,trim:false});
          backing(face,eave,high-.146,0,face.L,2.094);
        }
      }
    }
    // West/east transverse rooftop room; stand clear of the 14 m courtyard.
    build([[-24.32,14.21],[2.219,14.21],[2.219,.793],[-24.32,.793]],
          {2:'1001101010',3:'010'});
    for(const x of [-21.11,-13.02,-9.41]){
      b.box(x,11.419,14.278,1.81,.673,.136,0x6c4235,'rust');
    }
    const gap=a.holes[0];
    const zLimit=Math.min(...gap.map(([x,z])=>(x+96.795)*s+(z-51.7445)*c))-.13;
    build([[-15.04,zLimit],[12.69,zLimit],[12.69,-40.543],[-7.61,-40.543],[-7.61,-33.925],[-15.04,-33.925]],
          {0:'111010111',1:'011111111100',2:'00010000'});
    b.box(2.07,13.352,-29.112,3.344,.553,12.538,0x574236,'rust');
    b.box(2.04,13.691,-29.121,3.403,.13,12.635,0x55463c,'metal');
    for(const [x,z,y] of [[-2.52,11.23,high],[-5.48,10.767,high],[-.71,-18.54,high],[-3.23,-21.67,high],
      [-9.36,-29.07,high],[-7.6,29.52,eave],[-3.91,24.85,eave],[-5.4,32.11,eave],
      [-18.65,33.042,eave],[-20.734,29.72,eave],[-14.45,17.892,eave],[-22.4,35.87,eave]]){
      b.rod(x,y-.07,z,x,y+.55,z,.233,0x885d49,'rust',9);
      b.rod(x,y+.537,z,x,y+.636,z,.327,rail,'metal',9);
    }
  }

  window.buildMarket=(w,a)=>{
    if(a.id!=='r4122139')return false;
    const r=seed(4122139),p=a.points,holes=a.holes;
    w.field.register(p,'wall',holes);
    // Do not fill the inner ring with a roof, a floor or a collision box.
    for(const [y,col] of [[.263,0x65554a],[3.846,0x786952],[eave,0x53463b]]){
      w.parcel(p,y,'road',col,4.1,holes);
    }
    const ring=path=>path.map((A,i)=>edge(w,A,path[(i+1)%path.length]));
    const f=ring(p);
    parapets(f,eave);
    serviceSide(f);
    squareSide(f,r,w);
    foodWing(f,r);
    for(const path of holes){
      const courtyard=ring(path);
      parapets(courtyard,eave);
      for(let i=0;i<courtyard.length;i++){
        const col=courtyard[i];
        if(i===2){
          course(col,underside,eave,'111111',0,col.L,{width:.968});
          backing(col,3.824,eave-.127,0,col.L,3.427);
          arcade(col,r,0,col.L,[],2.91);
        }else blind(col,.018,eave);
      }
    }
    upperVolumes(w,a);
    volunteers(w,f);
    return true;
  };
  window.nearMarketGlass=(x,z)=>{
    const dx=x+96.795,dz=z-51.7445,c=Math.cos(.59695),s=Math.sin(.59695);
    const u=dx*c-dz*s,v=dz*c+dx*s;
    // The only surviving glass here is debris at the supermarket threshold.
    return u>10&&u<22&&v>6&&v<42;
  };
})();
