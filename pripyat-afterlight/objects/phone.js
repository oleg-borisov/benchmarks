/* Hand-built reconstruction based on the CC0 Raduga photograph by
 * Wendelin Jacober. The apparatus and paper remnants are interpretation,
 * not archival claims. Materials, dimensions and credits: tools/PHONE.md.
 */
(() => {
  'use strict';
  const T=THREE, TAU=2*Math.PI;
  const {sin,cos}=Math;
  const faded=0xba4b49,oxide=0x8e482d,iron=0x644030,dark=0x34362f;
  const yellow=0xfffbee,ivory=0xd5cfb6;
  function noise(){
    let seed=197706;
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }

  // Distinct small transparent overlays leave the original plate finish
  // visible between the rust islands. No external images or fonts.
  function overlays(m){
    if(m.phoneScars)return;
    const r=noise();
    function decal(name,w,h,draw){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const c=canvas.getContext('2d');
      draw(c,w,h);
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      m[name]=new T.MeshStandardMaterial({map,alphaTest:.49,roughness:.89,
        side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    }
    function blot(c,x,y,rx,ry,rgb){
      c.beginPath();
      for(let j=0;j<20;j++){
        const a=TAU*j/20,d=.63+.56*r();
        c.lineTo(x+rx*cos(a)*d,y+ry*sin(a)*d);
      }
      c.closePath();c.fillStyle=rgb;c.fill();
    }
    decal('phoneScars',768,384,(c,w,h)=>{
      for(let i=0;i<1250;i++){
        const x=r()*w,edge=r()>.5?0:h;
        const radius=(.8+r()**4*19)*(.32+Math.abs(x/w-.53)*1.02);
        const y=edge+(edge?-1:1)*r()**3*radius*3.1;
        blot(c,x,y,radius*1.35,radius,'#ba8542');
        blot(c,x+1,y,radius,radius*.75,r()>.46?'#6c4026':'#463327');
        if(r()>.84){
          c.fillStyle='#965127';
          c.fillRect(x,y,1+r()*2,r()**3*74);
        }
      }
      for(let j=0;j<90;j++)blot(c,r()*w,r()*h,1+r()**3*7,1+r()**3*5,r()>.7?'#44302a':'#ae7338');
    });
    decal('phoneWear',96,768,(c,w,h)=>{
      for(let i=0;i<270;i++){
        const x=r()>.5?r()**3*32:w-r()**3*32,y=r()*h,sz=.77+r()**3*9;
        blot(c,x,y,sz*.87,sz*1.55,r()>.5?'#673925':'#a37445');
      }
    });
    decal('phoneTransfer',384,384,(c)=>{
      c.translate(194,193);c.rotate(2.51);
      c.fillStyle='#233132';c.beginPath();c.arc(0,0,180,0,TAU);c.fill();
      c.fillStyle='#9fbab5';c.beginPath();c.arc(0,0,171,0,TAU);c.fill();
      c.fillStyle='#253232';c.font='bold 265px Arial, sans-serif';c.textAlign='center';c.fillText('В',-7,91);
      c.globalCompositeOperation='destination-out';
      for(let j=0;j<96;j++)blot(c,r()*360-180,r()*360-180,r()**2*8,r()**2*6,'#fff');
    });
    decal('phoneDial',448,448,(c)=>{
      c.translate(224,224);
      c.fillStyle='#bcad84';c.beginPath();c.arc(0,0,221,0,TAU);c.fill();
      c.fillStyle='#524632';c.beginPath();c.arc(0,0,208,0,TAU);c.fill();
      c.fillStyle='#827660';c.beginPath();c.arc(0,0,195,0,TAU);c.fill();
      for(let j=0;j<800;j++)blot(c,r()*448-224,r()*448-224,1+r()*3,1+r()*2,r()>.52?'#82765b':'#93815d');
      c.globalCompositeOperation='destination-in';c.beginPath();c.arc(0,0,221,0,TAU);c.fill();
      c.globalCompositeOperation='source-over';c.textAlign='center';c.textBaseline='middle';
      for(let i=0;i<10;i++){
        const a=i*.538-.3,xx=128*cos(a),yy=-128*sin(a);
        c.fillStyle='#d9c898';c.beginPath();c.arc(xx,yy,21,0,TAU);c.fill();
        c.fillStyle='#312518';c.font='bold 34px Arial, sans-serif';c.fillText(String((i+1)%10),xx,yy+1);
      }
    });
    decal('phonePaper',640,444,(c,w,h)=>{
      c.fillStyle='#d2c8a9';c.fillRect(4,4,w-8,h-8);
      for(let j=0;j<2400;j++){
        c.fillStyle=r()>.5?'#bfb18f':'#e6d9bb';c.fillRect(r()*w,r()*h,2+r()*4,1+r()*2);
      }
      c.fillStyle='#655a40';
      c.font='bold 55px Arial, sans-serif';c.fillText('ТЕЛЕФОН',46,84);
      c.fillRect(46,102,522,3);c.font='bold 34px Arial, sans-serif';c.fillText('ОПЛАТА  ·  2 КОП.',46,158);
      c.font='27px Arial, sans-serif';
      ['Набирайте номер после гудка.','Говорите прямо в микрофон.','Окончив разговор, повесьте','трубку на рычаг.'].forEach((line,i)=>c.fillText(line,46,235+40*i));
      c.globalCompositeOperation='destination-out';
      for(let j=0;j<210;j++)blot(c,j%2?w*r():0,h*r(),r()**6*18,r()**6*18,'white');
      blot(c,w,0,118,92,'white');blot(c,w,h,126,60,'white');
    });
    decal('phonePeel',384,248,(c,w,h)=>{
      c.fillStyle='#c9c4b5';c.fillRect(0,0,w,h);
      for(let j=0;j<84;j++)blot(c,w*r(),h*r(),4+11*r(),4+6*r(),r()>.5?'#ddd7c1':'#aea695');
      c.globalCompositeOperation='destination-out';
      for(let j=0;j<240;j++)blot(c,j%2?r()*w:(r()>.5?0:w),j%2?(r()>.5?0:h):r()*h,20*r(),28*r(),'white');
      blot(c,0,h,74,87,'white');blot(c,w,0,119,63,'white');
    });
  }

  // Original wall-mounted rotary set. All surfaces have depth, including
  // the dial, projecting cradle and the sagging cord, visible from the side.
  function instrument(b,y0){
    const x=-.025,z=-.304,y=y0+1.489;
    const box=(u,v,d,w,h,l,c,m='metal',angle=0)=>b.box(x+u,y+v,z+d,w,h,l,c,m,0,angle);
    const line=(u,v,f,a,bh,g,r,c,m='metal',n=8)=>b.rod(x+u,y+v,z+f,x+a,y+bh,z+g,r,c,m,n);
    const face=(u,v,d,len,r,col,mat='metal',sides=16)=>line(u,v,d,u,v,d+len,r,col,mat,sides);
    const body=0x6a847f, bakelite=0x383731;
    box(0,.01,-.092,.328,.476,.016,0x483e30,'rust');
    box(0,0,-.021,.285,.431,.135,body);
    box(0,.021,.051,.267,.343,.023,0x879a8c);
    box(.007,.188,.052,.259,.045,.024,0x87998b);
    box(0,.206,-.023,.285,.016,.143,0x7f9488,'metal',.05);
    box(0,-.19,.054,.262,.064,.022,0x65746d);
    for(const s of [-1,1]){
      box(.135*s,0,.045,.016,.409,.022,0x5d746e);
      for(const h of [-.189,.177])face(.122*s,h,.062,.007,.0048,0x423e31,'rust');
    }
    // Top coin slot, access hatch and small lower return recess.
    box(.055,.175,.072,.089,.03,.021,0xb0a788);
    box(.055,.175,.084,.064,.005,.006,0x241e1a,'dark');
    box(-.061,.164,.073,.064,.037,.023,0x62584a);
    box(.016,-.132,.066,.102,.069,.014,0x535748);
    box(.016,-.127,.075,.09,.04,.011,0x1e211c,'dark');
    box(.016,-.151,.084,.103,.015,.028,0x888170,'metal',.16);
    face(.099,-.13,.061,.012,.013,0x988571);
    box(.099,-.13,.075,.011,.002,.003,0x302a1d);
    face(.013,.031,.061,.012,.096,0x4c4a3f,'metal',32);
    face(.013,.031,.073,.012,.09,0xd1c9a9,'metal',32);
    b.plane(x+.013,y+.031,z+.086,.18,.18,0xfffef2,'phoneDial');
    face(.013,.031,.087,.013,.031,0xe2d6af,'metal',28);
    face(.013,.031,.101,.006,.008,0x53472d);
    for(let i=0;i<10;i++){
      const a=i*.538-.3;
      face(.013+.073*cos(a),.031+.073*sin(a),.087,.006,.0126,0x272621,'dark',14);
      face(.013+.073*cos(a),.031+.073*sin(a),.094,.002,.008,0x72654d,'metal',12);
    }
    box(.068,-.018,.103,.043,.012,.018,0xa7a085);
    box(-.165,.112,.029,.068,.025,.063,body);
    box(-.184,.128,.057,.024,.044,.019,body);
    for(const s of [-1,1]){
      const h=s*.123;
      line(-.181,h,.093,-.159,h,.035,.038,bakelite,'dark',12);
      line(-.159,h,.03,-.155,h,.014,.044,0x322d25,'dark',12);
      line(-.199,.056*s,.091,-.181,h,.088,.022,bakelite,'dark',10);
      line(-.191,h,.107,-.186,h,.076,.033,bakelite,'dark',16);
      b.ball(x-.191,y+h,z+.104,.034,.036,.012,0x3e3b32,'metal');
    }
    line(-.199,-.062,.091,-.199,.062,.091,.022,bakelite,'dark',12);
    // Cloth/rubber cord. Alternating weathered sleeves catch the sun.
    const curve=new T.CatmullRomCurve3([
      new T.Vector3(-.182,-.151,.083),new T.Vector3(-.212,-.37,.1),
      new T.Vector3(-.207,-.693,.079),new T.Vector3(-.181,-.783,.106),
      new T.Vector3(-.124,-.746,.076),new T.Vector3(-.076,-.50,.036),
      new T.Vector3(-.064,-.194,.036)
    ]);
    const pts=curve.getPoints(44);
    for(let j=1;j<pts.length;j++){
      const a=pts[j-1],e=pts[j];
      line(a.x,a.y,a.z,e.x,e.y,e.z,.0051,j%3?0x49453b:0x7d7159,'metal',5);
    }
    b.plane(x+.05,y+.344,z-.082,.248,.17,0xf5ebd7,'phonePaper',0,0,-.037);
  }

  window.addPhone=function addPhone(w,x,z,yaw=0,y=w.field.surfaceY(x,z,w.field.ground(x,z))){
    const b=w.builder(x,z,yaw),r=noise();
    const c=cos(yaw),s=sin(yaw);
    const world=([u,h,v])=>[x+c*u+s*v,h,z-s*u+c*v];
    overlays(w.materials);
    b.block(0,0,.92,.88);
    if(w.materials.contact)b.plane(0,y+.021,0,1.52,1.54,0x6a5841,'contact',0,-Math.PI/2);
    b.box(0,y+.024,0,.91,.059,.88,0x73594b,'rust');
    b.box(0,y+.06,0,.838,.029,.81,0x4b4840,'metal');
    // Galvanised rear wall. Alternate shaded channels and raised seams.
    b.box(0,y+1.106,-.418,.86,2.166,.026,0x74827d,'metal');
    for(let i=0;i<27;i++){
      const u=(i-13)*.031;
      b.box(u,y+1.093,-.4,.007,2.112,.014,i%4?0x687976:0x545e5d,'metal');
    }
    for(const t of [-1,1]){
      for(const f of [-1,1]){
        const u=.427*t,v=.406*f;
        b.box(u,y+1.093,v,.066,2.186,.066,yellow,'shopYellow');
        b.plane(u,y+1.09,v+.034,.066,2.171,0xeee3d7,'phoneWear');
        b.plane(u+.034*t,y+1.09,v,.066,2.171,0xe9ddd4,'phoneWear',t*Math.PI/2);
        b.box(u,y+.08,v,.07,.092,.069,iron,'rust');
      }
      b.rod(.382*t,y+.108,-.39,.382*t,y+2.163,-.39,.012,iron,'rust');
      b.rod(.361*t,y+2.162,.39,.361*t,y+2.162,-.39,.012,0x68665c,'metal');
    }
    b.box(0,y+2.174,0,.917,.056,.884,yellow,'shopYellow');
    b.box(0,y+2.208,0,.93,.018,.90,0x766253,'rust');
    b.box(0,y+2.221,0,.886,.015,.871,0x686359,'metal');
    b.box(0,y+2.131,0,.321,.042,.174,0x827965,'metal');
    b.box(0,y+2.106,0,.261,.027,.101,0xb5b39a,'plain');

    const hinge=.188,doorW=.797;
    const dx=.399-.5*doorW*cos(hinge),dz=.463+.5*doorW*sin(hinge);
    b.block(dx,dz,doorW,.046,hinge);
    // Each facade is a frame with its own local basis. The front pivots
    // around its right-hand hinge, exposing a gap along the opposite edge.
    function panel(ox,oz,angle,width,door=false){
      const C=cos(angle),S=sin(angle);
      const p=(u,h,v=0)=>[ox+C*u+S*v,y+h,oz-S*u+C*v];
      const box=(u,h,v,a,bh,d,col,mat,roll=0)=>b.box(...p(u,h,v),a,bh,d,col,mat,angle,0,roll);
      const plane=(u,h,v,a,bh,mat,roll=0)=>b.plane(...p(u,h,v),a,bh,0xffffff,mat,angle,0,roll);
      const line=(u,h,v,xx,yy,zz,rad,col,mat='rust',n=6)=>b.rod(...p(u,h,v),...p(xx,yy,zz),rad,col,mat,n);
      const half=width*.5,edge=half-(door?.046:.007);
      const bottom=door?.049:.058;
      const borders=[.394,.821,1.278,1.747,2.148];
      const lowH=.39-bottom;
      box(0,bottom+lowH/2,0,width,lowH,.028,0xfef5e0,'shopYellow');
      plane(0,bottom+lowH/2,.016,width,lowH,'phoneScars');
      box(0,bottom+.013,.009,width,.019,.016,iron,'rust');
      for(const t of [-1,1]){
        if(door){
          box(t*(half-.023),1.103,.006,.046,2.11,.044,yellow,'shopYellow');
          plane(t*(half-.023),1.103,.029,.046,2.11,'phoneWear');
          box(t*(edge-.004),1.277,-.003,.009,1.74,.01,0x64544b,'rust');
        }
        for(const h of borders){
          line(t*(edge-.019),h,.017,t*(edge-.019),h,.024,.0043,0x775331,'metal',7);
        }
      }
      for(let j=0;j<borders.length;j++){
        const h=borders[j],red=j!==4;
        box(0,h,0,edge*2+.007,red?.038:.043,.037,red?faded:yellow,red?'metal':'shopYellow');
        box(0,h-.016,.018,edge*2,.006,.005,j===0?0x513627:0x794139,'rust');
        box(0,h-.022,-.007,edge*2,.011,.014,0x413b32,'dark');
        for(let l=0;l<11;l++){
          if(r()<.37)continue;
          box((r()-.5)*edge*1.95,h+(r()-.5)*.021,.0193,.005+.036*r(),.003+.003*r(),.0016,
            r()>.55?0x723a2b:0xc49165,'rust',.16*r()-.08);
        }
      }
      function glass(row,voidKind){
        const lo=borders[row]+.018,hi=borders[row+1]-.02,H=hi-lo;
        if(!voidKind){
          plane(0,(lo+hi)*.5,-.001,2*edge,H,'vitre');
          return;
        }
        const outer=[[-edge,lo],[edge,lo],[edge,hi],[-edge,hi]];
        const holes=[];
        if(voidKind==='cut'){
          // Long detached central area; shards still trapped in the seals.
          outer.length=0;
          outer.push([-edge,hi],[-edge,hi-H*.32],[-edge*.91,hi-H*.26],[-edge*.86,hi-H*.47],
            [-edge*.58,hi-H*.12],[-edge*.36,hi-H*.22],[edge*.41,hi-H*.05],
            [edge*.82,hi-H*.15],[edge*.94,hi-H*.07],[edge,hi-H*.19],[edge,hi]);
          if(row===0){
            outer.length=0;
            outer.push([-edge,hi],[-edge,hi-H*.104],[-edge*.63,hi-H*.061],[-edge*.48,hi-H*.173],
              [-edge*.25,hi-H*.083],[edge*.044,hi-H*.241],[edge*.15,hi-H*.129],
              [edge*.21,hi-H*.156],[edge*.47,hi-H*.081],[edge*.63,hi-H*.20],
              [edge,hi-H*.056],[edge,hi]);
          }
        }else{
          const n=voidKind==='break'?16:12;
          const cx=voidKind==='break'?-.067:.031,cy=lo+H*(voidKind==='break'?.54:.64);
          const radius=voidKind==='break'?.106:.031;
          const cut=[];
          for(let j=0;j<n;j++){
            const a=j*TAU/n,k=radius*(.67+.45*r());
            cut.push([cx+k*cos(a),cy+k*sin(a)*1.14]);
          }
          holes.push(cut);
          for(let j=0;j<n;j+=3){
            const [u,h]=cut[j],a=j*TAU/n;
            const tx=Math.max(-edge,Math.min(edge,u+cos(a)*(.068+r()*.099)));
            const ty=Math.max(lo,Math.min(hi,h+sin(a)*(.07+r()*.073)));
            const mx=.5*(tx+u)+.007,my=.5*(ty+h)-.004;
            line(u,h,0,mx,my,0,.00097,0xbecac8,'plain',3);
            line(mx,my,0,tx,ty,0,.00056,0xccd0c8,'plain',3);
          }
        }
        const contour=points=>points.map(([u,h])=>new T.Vector2(u,h));
        const faces=T.ShapeUtils.triangulateShape(contour(outer),holes.map(contour));
        const local=outer.concat(...holes);
        const coords=local.map(([u,h])=>world(p(u,h,-.001)));
        const uv=local.map(([u,h])=>[u/(2*edge)+.5,(h-lo)/H]);
        for(const [a,d,e] of faces)w.triangle('vitre',coords[a],coords[d],coords[e],uv[a],uv[d],uv[e]);
        const rim=holes[0]||outer;
        for(let j=0;j<rim.length;j++){
          const [u,h]=rim[j],[v,k]=rim[(j+1)%rim.length];
          if(k===hi&&h===hi)continue;
          line(u,h,0,v,k,0,.00115,r()>.4?0xb7c5c2:0x7d9089,'metal',4);
        }
      }
      if(door){
        glass(0,'cut');glass(1,null);glass(2,'cut');glass(3,'nick');
        plane(-.111,1.058,.003,.198,.198,'phoneTransfer',-.16);
        plane(-.277,1.137,.004,.079,.062,'phonePeel',-.13);
        plane(-.143,1.912,.003,.182,.075,'phonePeel',.23);
        plane(.257,2.023,.003,.099,.063,'phonePaper',.15);
        for(const h of [.17,.637,1.427,2.051]){
          box(.407,h,.002,.058,.086,.029,oxide,'rust');
          line(.41,h-.053,.025,.41,h+.053,.025,.014,0x7d5c36,'rust',9);
          for(const d of [-1,1])line(.393,h+d*.027,.013,.393,h+d*.027,.021,.005,0x5d452f);
        }
        for(const h of [.93,1.124]){
          box(-.369,h,.04,.046,.054,.03,iron,'rust');
          line(-.369,h,.036,-.357,h,.095,.013,oxide);
        }
        line(-.357,.928,.095,-.357,1.123,.095,.018,0x76472f);
        // Original photo has a skewed interior brace visible through a gap.
        line(-.355,1.754,-.024,.356,.41,-.024,.014,iron);
      }else{
        glass(0,null);glass(1,ox<0?'cut':null);
        glass(2,null);glass(3,ox>0?'break':null);
        if(ox>0)plane(.231,.697,.002,.079,.116,'phonePeel',-.24);
      }
    }
    panel(-.43,0,-Math.PI/2,.75);
    panel(.43,0,Math.PI/2,.75);
    panel(dx,dz,hinge,doorW,true);
    instrument(b,y);
    // A few uneven chips and fragments trapped in the tray.
    for(let i=0;i<35;i++){
      const px=.735*(r()-.5),pz=.704*(r()-.5);
      b.box(px,y+.077+r()*.009,pz,.019+.062*r(),.006,.014+.024*r(),
        [0x726449,0x8c8774,0x464336,0x989d90][i%4],'stone',r()*TAU,r()*.12,r()*.13);
    }
    return {width:.92,depth:.88,height:2.23};
  };
})();

