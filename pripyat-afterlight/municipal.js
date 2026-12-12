/*
 * Pripyat civic extensions, measured OSM plan in metres, reconstructed heights.
 * © OpenStreetMap contributors (ODbL): w84141252 and w84141435.
 * Full image credits, measured/assumed distinctions and QA: tools/MUNICIPAL.md.
 */
(() => {
  'use strict';
  const chalk=0xe6e1d3, grey=0x9d9586, rust=0x925332, rail=0x544736;
  const frame=0x93928a, shade=0x4d4640, tar=0x403c37;
  const stone='civicMasonry', worn='civicGrime';
  function rng(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
  function at(w,x,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    const point=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
    const face=(u,v,a=0)=>w.builder(x+c*u+s*v,z-s*u+c*v,angle+a);
    const tri=(A,B,C,col)=>{
      const uv=([u,y,v])=>[(u+v*.63)*.691,y*.686];
      w.triangle('terrazzo',point(...A),point(...B),point(...C),uv(A),uv(B),uv(C),col);
    };
    function quad(A,B,C,D,col){tri(A,B,C,col);tri(A,C,D,col)}
    return {b:face(0,0),point,face,quad};
  }
  function debris(b,r,x,y,z,n,w,d){
    b.plane(x,y+.009,z,w*1.1,d*1.12,0x765a42,'contact',0,-Math.PI/2);
    for(let i=0;i<n;i++){
      const a=.033+r()**3*.244,h=.015+r()*.044;
      b.box(x+w*(r()-.5),y+h*.5,z+d*(r()-.5),a,h,a*(.44+r()*.43),
        [0x836950,0xbfab8e,0x968974,0xc0ad9b][i%4],stone,Math.PI*r(),r()*.19,r()*.28);
    }
  }
  function snag(b,r,x,y,z,h,lean){
    let u=x,v=y,t=z;
    const turn=r()*.4-.2;
    for(let j=0;j<9;j++){
      const a=x+lean*(j+1)/9+(r()-.5)*.136,k=v+h/9,q=t+turn+(r()-.5)*.188;
      b.rod(u,v,t,a,k,q,(.061-.0058*j)*h/6.1,j%3?0x635340:0x867760,'wood');
      if(j>=2) {
        const sd=j%2?1:-1;
        const x1=a+sd*(r()*.83+.302),y1=k+r()*.719+.354,z1=q+(r()-.43)*.84;
        b.rod(a,k,q,x1,y1,z1,.016,0x694e37,'wood');
        for(let l=0;l<3;l++){
          const x2=x1+(r()-.37)*sd*.97,y2=y1+.213+r()*.56,z2=z1+(r()-.46)*.84;
          b.rod(x1,y1,z1,x2,y2,z2,.008,0x72583e,'wood');
          if(r()>.35)b.rod(x2,y2,z2,x2+.189*sd,y2+.291,z2-.114,.005,0x6f5842,'wood');
        }
      }
      u=a;v=k;t=q;
    }
  }

  // Local z=0 is the plane of the exterior pier. The aperture has no hidden
  // black backing: independent sashes look into the surrounding three walls.
  function sash(b,r,x,y,z,width,height,transom=false,third=false,empty=false){
    const wood=r()>.56?0xb5b6b0:r()>.42?0x828a89:0x796c59;
    for(const d of [-1,1]){
      b.box(x+d*(width*.5-.041),y,z,.083,height,.122,wood,'wood');
      b.box(x,y+d*(height*.5-.039),z,width,.078,.131,wood,'wood');
    }
    const split=third?width*.319:width*(.406+r()*.081);
    const bar=x-width*.5+split,top=y+height*.5-.079;
    const cut=transom?top-(height*.22):top;
    const bottom=y-height*.5+.074,cy=(cut+bottom)/2;
    b.box(bar,y,z,.082,height-.08,.117,wood,'wood');
    if(third) b.box(x+width*.163,y,z,.078,height-.089,.117,wood,'wood');
    if(transom){
      b.box(x,cut,z,width-.073,.066,.132,wood,'wood');
      if(r()>.261)b.plane(x,(top+cut)*.5,z-.025,width-.12,top-cut,0xffffff,'vitre');
    }
    b.box(x,bottom-.101,z+.113,width+.082,.051,.445,0xa3a398,'metal',0,.068);
    b.box(x,bottom-.147,z+.335,width+.082,.068,.024,0x625441,'rust');
    const left=x-width/2+.065,right=x+width/2-.065;
    const edges=third?[left,bar,x+width*.163,right]:[left,bar,right];
    for(let i=0;i<edges.length-1;i++){
      const a=edges[i],w=edges[i+1]-a;
      if(empty||r()<.267)continue;
      if(i===0&&r()<.259){
        const alpha=1.09+r()*.3,dx=w*.5*Math.cos(alpha),dz=w*.5*Math.sin(alpha);
        b.plane(a+dx,cy,z-dz,w-.028,cut-bottom,0xffffff,'vitre',alpha);
        b.box(a+2*dx,cy,z-2*dz,.073,cut-bottom,.092,wood,'wood',alpha);
        for(const py of [bottom,cut])b.box(a+dx,py,z-dz,w,.069,.083,wood,'wood',alpha);
      }else b.plane(a+w*.5,cy,z-.009,w-.034,cut-bottom,0xffffff,'vitre');
    }
  }
  // Returns with a single exposed opening or a continuous row of windows.
  function row(b,r,lo,hi,num,levels,opening,mat,style={}){
    const pitch=(hi-lo)/num;
    for(let i=0;i<num;i++){
      const u=lo+(i+.5)*pitch;
      for(let j=0;j<levels.length-1;j++){
        const bot=levels[j],top=levels[j+1],h=top-bot;
        const offset=style.ledge??.808;
        const hole=h-offset-(style.header??.427);
        const base=bot+offset;
        const w=(pitch-opening)/2;
        for(const d of [-1,1]){
          b.box(u+d*(opening+w)/2,(bot+top)/2,-.234,w,h-.014,.463,mat,stone);
        }
        b.box(u,(bot+base)/2,-.234,opening,offset-.012,.463,mat,stone);
        b.box(u,(base+hole+top)/2,-.234,opening,top-base-hole-.011,.463,mat,stone);
        sash(b,r,u,base+hole/2,-.228,opening,hole,j===levels.length-2,false,style.empty&&r()>.29);
        if(i>0) b.box(u-pitch/2,(top+bot)*.5,-1.741,.113,h-.021,2.973,0x766c61,worn);
        if((i+j)%3===1) b.box(u+.347,bot+1.246,-2.681,.848,2.292,.093,0x453731,'wood',.66);
      }
    }
  }

  function hallCanopy(f,r){
    const {b,quad}=f, y=4.467,z=11.608;
    // The broken ribbed fascia has two separate remnants. A continuous intact
    // "КОМПЛЕКС" word or a reconstructed Soviet slogan would be anachronistic.
    b.box(0,y,9.112,13.348,.247,5.024,0xbfb8a7,'shopSoffit');
    b.box(0,y+.275,9.112,13.367,.306,5.012,0x514b38,'rust');
    b.box(0,y+.446,9.112,13.396,.061,5.083,0x6a684d,'stone');
    for(let i=0;i<36;i++) {
      const px=-6.472+.371*i;
      b.box(px,y-.133,9.071,.029,.035,4.984,0x776b5a,'metal');
    }
    for(const side of [-1,1]){
      const x=side*6.676;
      b.box(x,y+.711,9.11,.082,.094,5.042,0x6a4836,'rust');
      for(const k of [6.74,7.99,9.299,10.452,z]){
        b.box(x,y+.302,k,.098,.882,.072,0x916045,'rust');
      }
      b.box(x,y-.072,9.11,.105,.093,5.052,0x83533d,'rust');
    }
    b.box(0,y+.731,z+.014,13.392,.085,.093,0x65463a,'rust');
    b.box(0,y-.044,z+.017,13.414,.056,.105,0x7d6142,'rust');
    for(let i=0;i<13;i++){
      const x=-6.62+i*1.107;
      b.box(x,y+.336,z+.033,.066,.813,.076,0x79523e,'rust');
      if(i<11) b.box(x+.32,y+.495,z-.075,.41+r()*.45,.084+r()*.107,.309,
        i%2?0x635c35:0x564f2c,'stone',.026,.018,r()*.127);
    }
    for(const [a,d] of [[-3.63,-1.92],[2.143,6.69]]){
      const n=Math.round((d-a)/.119);
      b.box((a+d)/2,y+.313,z+.082,d-a,.958,.075,0xb2b5ae,'metal');
      for(let j=0;j<n;j++){
        const px=a+(j+.5)*(d-a)/n;
        b.box(px,y+.313,z+.135,.074,.955,.052,j%7===0?0xc0b8ae:0xcacbc6,'metal');
        if(j%3===0)for(const h of [y-.018,y+.64])b.rod(px,h,z+.152,px,h,z+.169,.016,rail,'rust');
      }
    }
    const letters={
      'П':'00096960','Л':'00296960','Е':'69090060 0555','К':'0009 690460','С':'6959190801105061'
    };
    for(let j=0;j<5;j++){
      const start=1.377+j*.986,base=y+.805;
      for(const path of letters['ПЛЕКС'[j]].split(' ')){
        for(let i=2;i<path.length;i+=2){
          const x1=start+Number(path[i-2])*.108,x2=start+Number(path[i])*.108;
          const y1=base+Number(path[i-1])*.099,y2=base+Number(path[i+1])*.099;
          b.box((x1+x2)/2,(y1+y2)/2,z+.045,Math.hypot(x2-x1,y2-y1)+.065,.149,.246,
            j===0?0x839d98:0xc4d2cb,'metal',0,0,Math.atan2(y2-y1,x2-x1));
        }
      }
      b.box(start+.36,y+.684,z,.062,.27,.078,rail,'rust');
    }
    b.box(-2.611,y+1.126,z+.061,.183,.674,.19,0xaabeba,'metal',0,0,.082);
    b.box(-2.42,y+.97,z+.039,.43,.128,.203,0x8e9e9c,'metal',0,0,-.969);
    // Flat enamel circle with three independent rusted sectors and a centre
    // boss. This is the surviving historical sign over the entrance.
    const cx=-4.504,cy=y+1.625;
    b.rod(cx,cy,z-.121,cx,cy,z+.035,.769,0xe0b448,'metal',36);
    b.rod(cx,cy,z+.032,cx,cy,z+.122,.677,0x403935,'metal',36);
    b.rod(cx,cy,z+.101,cx,cy,z+.219,.154,0x823c2a,'rust',18);
    const polar=(t,r,d)=>[cx+r*Math.cos(t),cy+r*Math.sin(t),z+d];
    for(let j=0;j<3;j++){
      const alpha=.015+j*2*Math.PI/3;
      for(let i=0;i<12;i++){
        const t=alpha+i*Math.PI/36,u=t+Math.PI/36;
        quad(polar(t,.196,.221),polar(t,.727,.221),polar(u,.727,.221),polar(u,.196,.221),
          i%4===0?0x955032:0x883b29);
        quad(polar(t,.727,.119),polar(t,.727,.221),polar(u,.727,.221),polar(u,.727,.119),0x652e24);
      }
    }
    for(const x of [cx-.218,cx+.218])b.box(x,cy-.732,z-.086,.074,.681,.094,rail,'rust');
  }

  function hallEntry(f,r){
    const {b}=f;
    // Vestibule and recessed door are separate from the canopy footprint.
    // The two large front panes are missing; upper lights and side frames stay.
    b.box(0,.655,8.324,13.423,1.31,4.716,0x7d5042,'shopBrick');
    b.box(0,1.304,8.511,13.434,.142,4.521,0xaf9e88,stone);
    b.block(0,8.74,13.44,4.096);
    for(const s of [-1,1]){
      const u=s*5.31;
      b.box(u,2.822,7.789,.124,3.019,3.063,0x705749,'metal');
      b.box(u,2.831,7.779,.135,2.881,2.887,0x637370,worn);
      b.box(s*5.494,2.87,8.86,.091,3.117,.108,0x5c5145,'metal');
      b.box(s*5.488,2.19,8.796,.088,1.741,1.648,0x776454,'civicMasonry');
      for(const v of [6.746,7.94,9.264])b.box(s*5.357,2.818,v,.108,3.062,.121,frame,'metal');
      for(const h of [1.759,2.447,3.167,4.248]) b.box(s*5.357,h,8.049,.101,.063,2.687,frame,'metal');
      for(let j=0;j<3;j++){
        const x=s*(1.412+1.315*j);
        b.box(x,2.839,9.252,.096,3.061,.12,0x9b9d92,'metal');
        b.box(x+s*.661,1.566,9.251,1.269,.434,.166,j===1?0x8b6550:0xa27567,stone);
        if(j!==1)b.plane(x+s*.665,3.742,9.215,1.224,1.003,0xffffff,'vitre');
        if(j===0&&s<0)b.plane(x+s*.665,2.397,9.22,1.203,1.219,0xffffff,'vitre');
      }
      for(const h of [1.788,2.453,3.148,4.222]){
        b.box(s*3.395,h,9.246,3.978,.061,.099,0xaea99c,'metal');
      }
      b.box(s*1.391,2.518,7.578,.145,2.44,3.36,0x9f907c,stone);
      b.box(s*1.432,2.549,9.28,.177,2.457,.216,0x8e8576,'metal');
      b.box(s*1.101,2.587,5.991,.654,2.362,.089,0x563e31,'wood',s*.919);
      b.box(s*3.407,2.148,6.451,1.811,1.418,.192,0xb1a78f,worn);
      debris(b,r,s*4.716,1.381,9.824,26,2.761,1.626);
    }
    b.box(0,3.736,9.279,3.042,.239,.23,0xb4aea3,'metal');
    b.box(0,2.626,2.743,6.477,2.768,.381,0x352f26,worn);
    b.box(-.61,2.521,3.042,1.541,2.443,.098,0x211c18,'dark');
    b.box(-3.188,1.967,9.527,1.443,1.319,.093,0xa9a796,stone,-.08,-.29,-.093);
    b.box(3.783,1.746,9.531,1.063,.961,.076,0xb1a489,stone,.34,-.577,.238);
    b.box(4.671,1.639,9.796,.761,.528,.667,0x947758,'shopBrick');
    // Eight uneven risers, detached edge stones and spalled stretches.
    for(let step=0;step<8;step++){
      const top=1.344-step*.168, z=10.95+.383*step;
      b.box(0,top*.5,z,13.361,top,.385,0x8d7e69,worn);
      for(let j=0;j<14;j++){
        const x=(j-6.5)*.954;
        const lost=r()<.17;
        b.box(x,top+.018,z+(lost?.074:0),lost?.716:.943,.074,lost?.218:.425,
          j%3?0xb7af9c:0x998c79,stone,(r()-.5)*(lost?.41:.021),(r()-.5)*.082,(r()-.5)*.085);
        if(lost) debris(b,r,x,top+.063,z+.021,6,.86,.297);
      }
    }
    b.block(0,12.31,13.429,3.141);
    for(const side of [-1,1]){
      b.box(side*6.813,.713,11.337,.302,1.429,4.243,0x9d8b72,'shopBrick');
      b.block(side*6.813,11.337,.308,4.251);
      debris(b,r,side*6.208,.09,14.116,23,1.713,.462);
    }
    for(let j=0;j<12;j++){
      b.box(-4.44+r()*2.94,.991+r()*.048,11.966,.106,.056,1.624+r()*.79,
        j%3?0x60513b:0x847564,'wood',-.29+r()*.591,.389+r()*.07,r()*.291);
    }
    snag(b,r,-5.666,.881,11.882,6.55,-.823);
    snag(b,r,4.982,.542,12.82,5.842,.73);
    snag(b,r,6.348,.398,13.109,4.87,.272);
    hallCanopy(f,r);
  }

  function council(w,a){
    const p=a.points, x=p.reduce((q,v)=>q+v[0]/4,0),z=p.reduce((q,v)=>q+v[1]/4,0);
    const yaw=Math.atan2(p[3][1]-p[0][1],p[0][0]-p[3][0]);
    const f=at(w,x,z,yaw), {b}=f,r=rng(84141252);
    const X=24.165,Z=6.89,top=19.769, pitch=2.755;
    const floor=[1.28,4.519,8.31,12.074,16.059];
    w.field.register(p,'wall',a.holes);
    b.box(0,.609,0,2*X,1.217,2*Z,0x86544a,'shopBrick');
    b.box(0,10.36,0,39.347,18.652,1.39,0x534c43,worn);
    for(const y of floor)b.box(0,y,0,2*X-.408,.143,2*Z-1.026,0x726655,worn);
    b.box(0,(floor[4]+top)/2,0,2*X,top-floor[4],2*Z,0xd3cbbd,stone);
    b.box(0,top+.063,0,2*X+.16,.162,2*Z+.16,0x594a40,'metal');
    b.box(0,top+.192,0,2*X-.295,.112,2*Z-.296,0x4c4945,'metal');
    for(let j=0;j<11;j++){
      const u=-20.8+j*4.031;
      b.box(u,top+.38,-2.047,.653,.395,.568,0x8d6a53,'rust');
      b.box(u,top+.64,-2.047,.758,.119,.672,0x745a48,'metal');
    }
    for(let i=0;i<40;i++){
      b.box((i-19.5)*1.204,17.893,Z+.015,1.193,3.697,.057,
        i%4?0xddd8c9:0xd9d3c7,stone);
    }
    for(const k of [-8,-6,-4,-2,2,4,6,8]){
      b.box(k*pitch,17.953,Z+.073,.247,.752,.081,0x443c32,'dark');
      b.box(k*pitch,17.569,Z+.119,.297,.049,.097,0x785b42,'rust');
    }
    // Thirteen visible principal axes: pale stone blades in front of three
    // recessed rows of pink spandrels. The upper windows are noticeably taller.
    const faceZ=Z-.731;
    for(let i=0;i<13;i++){
      const x=(i-6)*pitch;
      b.box(x,4.562,Z-.374,pitch+.001,.194,.958,0x85745f,'metal');
      for(let j=0;j<4;j++){
        const bottom=floor[j], high=floor[j+1], h=high-bottom;
        if(j===0&&i>=4&&i<=8)continue;
        const opening=j===3?3.264:j===0?2.395:2.332;
        const side=j===0?.493:.384;
        const width=pitch-side;
        const sill=bottom+h-opening-.089;
        const band=sill-bottom;
        b.box(x,bottom+band*.5,faceZ-.181,width,band,.362,
          j===0?0xb3a99b:0xd4b9b1,stone);
        if(j>0)for(let q=0;q<3;q++){
          b.box(x+(q-1)*width/3,bottom+band*.5,faceZ+.01,width/3-.016,band-.021,.042,
            q===0?0xedd4cd:q===1?0xe4c7bf:0xe9cfc5,stone);
        }
        for(const d of [-1,1]){
          b.box(x+d*(pitch/2-side/4),bottom+h*.5,faceZ-.137,side*.5,h,.394,0xd3c7b5,stone);
        }
        sash(b,r,x,sill+opening/2,faceZ-.131,width,opening,true,j===3,j===0&&i%3===1);
        b.box(x,high-.044,faceZ-.145,width,.091,.33,0x887967,'metal');
        b.box(x+pitch/2,bottom+h*.5,3.411,.118,h-.122,5.375,0x756852,worn);
        b.box(x-.332,bottom+1.224,.816,.863,2.304,.086,0x2d2722,'dark');
        if(r()>.625)b.box(x-.72,bottom+1.231,1.151,.816,2.22,.114,0x543b2c,'wood',.978);
      }
    }
    for(let j=0;j<=13;j++){
      const x=(j-6.5)*pitch;
      b.box(x,10.283,Z-.364,.473,11.553,1.36,0xe3dbcd,stone);
      b.box(x-.185,10.291,Z+.326,.071,11.539,.055,0xaca89e,'metal');
      b.box(x+.218,10.291,Z+.327,.037,11.539,.053,0xb1a997,'metal');
      if(j<5||j>8)b.box(x,2.857,Z-.67,.532,3.337,1.127,0xd9cbb4,stone);
    }
    for(const side of [-1,1]){
      const from=6.5*pitch+.226;
      const span=X-from;
      b.box(side*(from+span*.5),8.187,Z-.574,span,15.711,1.112,0xd5ccbc,stone);
      for(let j=0;j<5;j++){
        b.box(side*(from+(j+.5)*span/5),8.191,Z+.029,span/5-.019,15.715,.061,
          j%2?0xdedacc:0xd2cbbb,stone);
      }
      b.box(side*(from+.416),2.889,Z+.04,.914,3.116,.134,0x958672,stone);
      const end=f.face(side*X,0,side*Math.PI/2);
      row(end,r,-2.104,2.104,1,floor,2.436,0xcec4b0,{ledge:.873,header:.428});
      for(const d of [-1,1]){
        end.box(d*4.516,8.542,-.294,4.827,14.932,.578,0xd0c7b6,stone);
        end.box(d*3.292,8.549,.087,.212,15.079,.226,0xd9d3c5,stone);
      }
      end.box(0,8.471,-3.66,12.87,14.82,.169,0x685d4b,worn);
      end.rod(-4.057,.466,.224,-4.057,19.848,.224,.057,0x827469,'rust');
    }
    const back=f.face(0,-Z,Math.PI);
    row(back,r,-20.47,20.47,15,floor,1.842,0xcec3ae);
    for(const side of [-1,1])back.box(side*22.294,8.569,-.238,3.765,15.002,.479,0xd0c9b9,stone);
    for(let j=0;j<14;j++)back.box((j-6.5)*2.739,9.544,.073,.098,16.479,.132,0xaea99d,'metal');
    b.rod(-4.667,top+.081,-.316,-4.667,top+2.039,-.316,.033,rail,'rust');
    for(let j=0;j<3;j++)b.rod(-5.146,top+1.72+j*.15,-.316,-4.211,top+1.72+j*.15,-.316,.014,rail,'rust');
    for(const side of [-1,1]){
      b.box(side*14.906,.791,7.591,16.197,1.546,1.416,0x895548,'shopBrick');
      b.box(side*14.906,1.599,7.591,16.268,.079,1.476,0xbdb298,stone);
      b.block(side*14.906,7.591,16.197,1.416);
      b.plane(side*14.906,.089,8.263,16.847,1.41,0x685843,'contact',0,-Math.PI/2);
    }
    hallEntry(f,r);
  }

  function medallion(f){
    // Separate enamel tessera faces, not a single photograph or an impostor
    // facade. Colours alone were sampled on the source plane. Relief and
    // joints are approximated; see tools/communications_panel.py.
    const data=atob(window.COMMUNICATIONS_RGB), {quad}=f;
    if(data.length!==3*80*96)throw Error('Missing communications colour grid');
    const r=rng(278081);let offset=0;
    for(let j=0;j<96;j++)for(let i=0;i<80;i++){
      const colour=(data.charCodeAt(offset++)<<16)|(data.charCodeAt(offset++)<<8)|data.charCodeAt(offset++);
      if(!colour)continue;
      const x=-19.487+i*.07,y=10.63-j*.0685,z=41.501+.008*r();
      const p=r()*.003,q=r()*.002;
      const a=[x,y-.066,z],d=[x+.068,y-.066,z+p],c=[x+.068,y,z+p+q],e=[x,y,z+q];
      quad(a,d,c,e,colour);
      // The occasional eroded side catches oblique light.
      if((j+2*i)%5===0)quad(a,[x,y-.066,z-.022],[x+.068,y-.066,z-.022],d,0x4c4136);
    }
  }

  function postEntry(b,r,mid,span){
    // The entrance position and footprint of the projecting canopy can be
    // read in the western view; its underside and glazing are interpreted.
    b.box(mid,.28,.718,span,.58,2.411,0x947963,'shopBrick');
    b.box(mid,.638,.718,span+.036,.132,2.441,0xb5ab9a,stone);
    b.box(mid,3.586,.848,span+.27,.192,2.571,0x695a4d,'shopSoffit');
    b.box(mid,3.718,.853,span+.283,.075,2.644,tar,'metal');
    b.box(mid,3.611,2.153,span+.165,.233,.125,0x70472e,'rust');
    b.block(mid,.946,span+.047,2.036);
    for(let j=0;j<14;j++){
      const u=mid+span*((j+.5)/14-.5);
      b.box(u,3.6332,2.229,span/14-.019,.178,.044,j%4?0x86715e:0x534135,'rust');
      b.box(u,3.454,.961,.049,.097,2.33,0x5e4937,'rust');
      if([2,4,10].includes(j)) b.box(u+.089,3.329,2.015,.082,.483,.088,0x664737,'rust',.058,.221,.199);
      if(j%3===0)b.box(u,3.477,.796,.584,.061,.17,0x8e8674,'metal');
    }
    b.box(mid,2.127,-3.266,span,2.96,.14,0x615748,worn);
    b.box(mid,1.533,-2.16,span*.48,1.67,.82,0x483a27,'wood');
    b.box(mid,2.394,-2.157,span*.488,.08,.898,0xa69b85,stone);
    for(let j=0;j<10;j++){
      const step=span/10,u=mid+(j-4.5)*step;
      b.box(u-step/2,2.135,-.238,.084,2.842,.124,0x715741,'wood');
      b.box(u,2.881,-.227,step,.069,.113,0x745a48,'wood');
      if(j%4===0)b.plane(u,3.174,-.234,step-.097,.539,0xffffff,'vitre');
      if(j<4||j>5){
        b.box(u,1.027,-.252,step,.631,.152,j%3?0x8d7e69:0xa5917c,stone);
        if(j%3===0)b.plane(u,2.102,-.236,step-.095,1.484,0xffffff,'vitre');
        if(j%4===1)b.box(u,2.13,-.031,.109,1.747,.077,0x72583e,'wood',.138,0,-.644);
      }else{
        const a=j===4?.96:-.341;
        const px=u+(j===4?1:-1)*step*(Math.cos(a)-1)*.5,pz=-.24-step*.48*Math.abs(Math.sin(a));
        for(const d of [-1,1]){
          b.box(px+step*.446*d*Math.cos(a),1.796,pz-step*.446*d*Math.sin(a),.101,2.112,.084,0x644d36,'wood',a);
          b.box(px,1.795+d*1.013,pz,step-.05,.109,.089,0x7e6246,'wood',a);
        }
      }
      debris(b,r,u,.713,.591,8,.996,1.242);
    }
    for(let k=0;k<4;k++){
      const y=.68-.17*k,z=2.122+.373*k;
      b.box(mid,y/2,z,span+.014,y,.379,0x8d765b,worn);
      for(let j=0;j<8;j++){
        b.box(mid+(j-3.5)*span/8,y+.019,z,span/8-.014,.045,.396,0xbcb19c,stone,0,.011,(r()-.5)*.021);
      }
    }
    b.block(mid,2.679,span,1.507);
    for(const side of [-1,1]){
      const x=mid+side*(span*.5-.057);
      for(const d of [1.874,2.591,3.341]){
        const y=.674-(d-1.874)*.394;
        b.rod(x,y,d,x,y+.916,d,.024,rail,'rust');
      }
      b.rod(x,1.593,1.874,x,1.015,3.341,.038,0xa06c44,'rust');
      b.rod(x,1.204,1.874,x,.627,3.341,.023,0x775236,'rust');
    }
  }

  function communications(w,a){
    const p=a.points,yaw=Math.atan2(p[4][1]-p[5][1],p[5][0]-p[4][0]);
    const cx=p.reduce((q,v)=>q+v[0]/10,0),cz=p.reduce((q,v)=>q+v[1]/10,0);
    const f=at(w,cx,cz,yaw),{b}=f,r=rng(84141435);
    const floor=[.659,3.694,7.067,10.513], height=11.94;
    const west=f.face(-20.646,11.851,-Math.PI/2),east=f.face(-7.687,17.955,Math.PI/2);
    const north=f.face(15.013,-15.655,Math.PI),court=f.face(17.817,-2.569,0);
    w.field.register(p,'wall',a.holes);

    // Independent long wing and short wing with a narrow dogleg. The roof,
    // service stair head and link each have their own offset.
    for(const [x,z,width,depth,axis] of [[-14.169,11.851,13.016,59.044,0],[17.841,-9.116,39.064,13.086,1]]){
      const w1=width-(axis?0:1.04),d1=depth-(axis?1.04:0);
      b.box(x,.306,z,width,.611,depth,0x976f57,'shopBrick');
      for(const h of floor)b.box(x,h,z,w1,.121,d1,0x796f63,worn);
      b.box(x,11.208,z,width,1.398,depth,0xd3cbbd,stone);
      b.box(x,height,z,width+.166,.123,depth+.172,0x665b4f,'metal');
      b.box(x,height+.069,z,width-.382,.055,depth-.362,0x473d35,'metal');
      b.box(x,5.605,z,axis?width-5.8:1.731,10.037,axis?1.603:depth-2.42,0x524a42,worn);
      for(const side of [-1,1]){
        b.box(x+(axis?0:side*(width/2-.133)),height+.182,z+(axis?side*(depth/2-.13):0),
          axis?width:.244,.295,axis?.254:depth,0x8c7c69,stone);
      }
    }
    b.box(-7.499,5.901,-10.567,.719,11.83,10.199,0xc0ad94,stone);
    b.box(-4.537,5.864,-5.631,6.135,11.672,.336,0xb09c87,stone);
    b.box(-1.819,5.864,-4.039,.323,11.673,2.966,0xb9a892,stone);
    for(const h of floor)b.box(-4.537,h,-10.575,5.957,.125,9.643,0x776a57,worn);
    b.box(-4.537,11.223,-10.575,5.957,1.426,10.177,0xcac0ac,stone);
    b.box(-4.528,11.953,-10.578,6.032,.113,10.24,0x6f5842,'metal');
    b.box(-5.644,12.929,-8.056,6.057,2.022,5.284,0xcbbda9,stone);
    b.box(-5.644,13.999,-8.056,6.29,.136,5.604,tar,'metal');
    for(const x of [-7.51,-4.41]){
      b.box(x,12.908,-5.382,.758,.989,.13,0x372c25,'dark');
      b.box(x,12.897,-5.271,.06,1.002,.071,rail,'metal');
    }
    for(let k=0;k<5;k++){
      const z=4.07+k*3.31;
      b.box(-11.411,12.269,z,.692,.476,.538,0x8a674e,'rust');
      b.box(-11.411,12.544,z,.719,.083,.614,0x6f5846,'metal');
    }
    b.rod(-13.366,12.05,35.824,-13.366,14.578,35.824,.036,0x6d5b48,'rust');

    // Recesses in the outward-facing long wing (20-bay interpretation).
    // Top two courses sit behind slab fins, lower window line is flush.
    const span=58.761, pitch=span/20;
    for(let i=0;i<=20;i++){
      const x=(i-10)*pitch;
      west.box(x,7.117,-.289,.302,6.823,.781,0xe3d9c6,stone);
      west.box(x,7.131,.109,.251,6.737,.039,0xbfb8ab,stone);
      if(i===20)break;
      const u=x+pitch*.5;
      for(let j=0;j<3;j++){
        if(j===0&&i>=11&&i<15)continue;
        const bot=floor[j],hi=floor[j+1],h=hi-bot;
        const setback=j===0?.139:.653, width=j===0?2.394:2.331;
        const opening=j===0?1.996:2.143, low=j===0?.789:1.091;
        for(const d of [-1,1]){
          west.box(u+d*(pitch+width)/4,bot+h*.5,-setback-.139,(pitch-width)/2,h,.28,0xd4c9b8,stone);
        }
        west.box(u,bot+low*.5,-setback-.136,width,low,.281,j===0?0xc0ad95:0xe1d6c6,stone);
        west.box(u,bot+low+opening+(h-low-opening)*.5,-setback-.13,width,h-low-opening,.277,0x98866e,stone);
        sash(west,r,u,bot+low+opening*.5,-setback-.139,width,opening,false,false,r()>.291);
        west.box(x,bot+h/2,-2.58,.133,h-.063,4.087,0x887663,worn);
        if((i+j)%3===1)west.box(u+.288,bot+1.151,-4.697,.783,2.176,.062,0x65513f,'wood',.46);
      }
      west.box(u,3.696,-.103,pitch,.181,.423,0x998e7b,stone);
      west.box(u,11.174,.013,pitch-.019,1.276,.053,i%3?0xcec6b7:0xd9d3c7,stone);
      if([5,12,13,16].includes(i))west.box(u+.499,11.404,.058,1.431,.406,.054,0x9b7756,'shopBrick',.027,0,-.08);
    }
    postEntry(west,r,3*pitch,4*pitch);

    // South end: the blue mosaic is left of two superposed stair slots.
    // These are actual openings; the face has no sign texture or blue disk.
    const end=f.face(-14.163,41.389,0);
    end.box(-2.852,5.62,-.146,7.323,9.992,.351,0xd2c7b5,stone);
    end.box(4.131,5.62,-.142,4.737,9.992,.346,0xddd2c3,stone);
    end.box(1.284,2.348,-.172,1.067,3.521,.393,0xcec4b8,stone);
    row(end,r,.774,1.812,1,[4.051,7.189,10.55],.944,0xd3c9b6,{ledge:.61,header:.479,empty:true});
    end.box(1.301,7.006,-2.716,3.917,8.314,.181,shade,worn);
    end.box(1.899,6.101,.043,.039,11.581,.07,0x8b7f70,'metal');
    medallion(f);

    // Courtyard elevations visible in the August 2019 aerial. More even
    // openings with shallower jambs; service-side damage is inferred.
    row(east,r,-23.401,23.401,16,floor,2.246,0xd2c8b7,{empty:true});
    row(north,r,-22.298,22.298,15,floor,2.23,0xd8cebc,{empty:true});
    row(court,r,-19.534,19.534,13,floor,2.239,0xd8d1c2,{empty:true});
    for(const [face,limit] of [[east,23.404],[north,22.321],[court,19.534]]){
      for(const side of [-1,1]){
        face.rod(side*(limit-.219),.316,.214,side*(limit-.219),11.966,.214,.067,rail,'rust');
        for(const h of [.88,4.272,7.826,11.421])face.box(side*(limit-.219),h,.158,.216,.062,.268,rust,'metal');
      }
    }
    const outer=f.face(37.375,-9.112,Math.PI/2),back=f.face(-14.129,-17.682,Math.PI);
    for(const face of [outer,back]){
      for(const side of [-1,1])face.box(side*3.921,5.69,-.172,5.459,10.17,.392,0xcec2ad,stone);
      row(face,r,-1.23,1.23,1,floor,1.427,0xccc0ab,{ledge:.871,header:.711});
      face.box(0,5.18,-2.481,6.217,10.341,.121,shade,worn);
    }
    for(const [x,z,h] of [[-21.62,36.211,5.69],[-21.74,32.877,4.93],[-22.717,8.591,6.833],[-5.976,20.54,5.176]]){
      snag(b,r,x,.071,z,h,.821);
      b.block(x,z,.138,.138);
    }
  }

  window.buildMunicipal = (w,a) => {
    if(a.id==='w84141252'){council(w,a);return true;}
    if(a.id==='w84141435'){communications(w,a);return true;}
    return false;
  };
  window.nearMunicipalGlass=(x,z)=>Math.hypot(x-123.19,z+126.72)<31||Math.hypot(x+175.617,z-14.146)<46;
})();
