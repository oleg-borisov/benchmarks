/* Procedural stand of deciduous trees. One deterministic scaffold drives all
 * distances; leaf clusters are local to shoots, never view-facing crowns. */
(() => {
  'use strict';
  const T=THREE, V=T.Vector3, TAU=2*Math.PI;
  const {sin,cos,pow,min,max}=Math;
  const rgb=hex=>new T.Color(hex);
  function random(seed){
    let s=(seed|0)^0x592f3a5b;
    return ()=>{
      s=(s+0x6d2b79f5)|0;
      let t=Math.imul(s^(s>>>15),1|s);
      t^=t+Math.imul(t^(t>>>7),61|t);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  // 0..3 broadleaf sprays, 4..7 drooping catkins/branchlets, 8..11
  // longer sprays for distance, 12..13 bare twigs, 14..15 single leaves.
  const tileSize=384;
  function sheet(w,h=w){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c;
  }
  function leafMasks(source){
    // Isolate three single CC0 leaves. Preserve veins and tears; neutralise
    // colour so one alpha sheet can support a range of autumn pigments.
    return [[20,18,318,466],[365,10,276,457],[655,42,335,451]].map(([x,y,w,h],i)=>{
      const el=sheet(208,304),c=el.getContext('2d',{willReadFrequently:true});
      if(source && source.width){
        c.drawImage(source,x,y,w,h,0,0,208,304);
        const im=c.getImageData(0,0,208,304),data=im.data;
        for(let j=0;j<data.length;j+=4){
          const value=min(255,max(76,(data[j]*.52+data[j+1]*.36+data[j+2]*.12)*1.17+(i===2?91:53)));
          data[j]=value;data[j+1]=value;data[j+2]=value;
        }
        c.putImageData(im,0,0);
      }else{
        const r=random(i+294);
        c.beginPath();c.moveTo(104,297);
        for (const side of [-1,1]) for(let j=0;j<=27;j++){
          const t=side<0 ? j/27 : 1-j/27;
          const radius=sin(Math.PI*pow(t,.83))*(87+9*(j%2)+5*r());
          c.lineTo(104+side*radius,282-274*t);
        }
        c.fillStyle='#dedede';c.fill();
        c.beginPath();c.moveTo(104,303);c.lineTo(104,16);
        c.lineWidth=3.2;c.strokeStyle='#a1a1a1';c.stroke();
      }
      return el;
    });
  }
  window.makeBranchTexture=function makeBranchTexture(pix={}){
    const out=sheet(4*tileSize),c=out.getContext('2d');
    const masks=leafMasks(pix?.leaves?.image),r=random(91372);
    const line=(x,y,u,v,w,light)=>{
      c.lineWidth=w;c.lineCap='round';c.strokeStyle='rgb('+light+','+light+','+light+')';
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    };
    function leaf(x,y,a,s,dark){
      // Drop occasional outer leaves rather than trimming silhouettes at the
      // edge of a cell. The atlas has gutters for minification.
      if(x<12+s*.75||x>372-s*.75||y<12+s*.82||y>367)return;
      c.save();c.translate(x,y);c.rotate(a);
      const width=s*(.55+r()*.29);
      c.drawImage(masks[(r()*3)|0],-width*.49,-s*.96,width,s);
      if(dark>0){
        c.globalCompositeOperation='source-atop';
        c.fillStyle='rgba(29,25,17,'+dark+')';
        c.beginPath();c.ellipse(0,-s*.49,width*.33,s*.356,0,0,TAU);c.fill();
      }
      c.restore();
    }
    for (let tile=0;tile<16;tile++){
      c.save();c.translate(tile%4*tileSize,(tile>>2)*tileSize);
      if(tile>=14){
        c.drawImage(masks[tile===14?1:2],6,6,372,372);
        c.restore();continue;
      }
      const hanging=tile>=4&&tile<8,distant=tile>=8&&tile<12,bare=tile>=12;
      const n=distant?14:11, turn=(r()-.5)*.24;
      const trunk=(t)=>[192+sin(t*3.86)*turn*187+18*t,376-327*t];
      const twigs=[],leaves=[];
      for(let j=0;j<n;j++){
        const [x,y]=trunk(j/n),[u,v]=trunk((j+1)/n);
        line(x,y,u,v,(distant?5:bare?6.25:3.75)*(1-j/n)+1.4,78);
        const sign=j%2 ? 1 : -1;
        const t=(j+.25+r()*.62)/n;
        const [bx,by]=trunk(t);
        const spread=(.67+.34*r())*(.59+.42*sin(t*4.06));
        const extent=(hanging ? 112 : 149)*spread;
        let x0=bx,y0=by;
        const segs=distant?8:6;
        for (let k=1;k<=segs;k++){
          const f=k/segs;
          const x1=bx+sign*extent*f+7*r()-3.5;
          const y1=by-f*min(by-38,extent*(hanging?1.26:.73)) - 6*sin(f*3.14)+8*r()-4;
          twigs.push([x0,y0,x1,y1,(1.8-1.11*f)*(distant?1.75:bare?2.16:1.26),85]);
          const count=bare?(tile===12&&r()<.058?1:0):distant?3:2;
          for(let q=0;q<count;q++){
            const angle=sign*(.09+1.83*r())+(q===1?-sign*1.21:0);
            const length=(bare?19:distant?22:hanging?35:41)*(.66+.62*r());
            const xx=x1+sin(angle)*length*.3,yy=y1-cos(angle)*length*.3;
            twigs.push([x1,y1,xx,yy,1.13,94]);
            leaves.push([xx,yy,angle,length,r()*.31]);
          }
          if(!bare && k%2===0)leaves.push([x0,y0,sign*1.58,18+r()*12,r()*.23]);
          x0=x1;y0=y1;
        }
      }
      for(const row of twigs)line(...row);
      for(const row of leaves)leaf(...row);
      c.restore();
    }
    const texture=new T.CanvasTexture(out);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    texture.name='Autumn / shoot atlas';
    return texture;
  };


  // Indexed, separate wood and leaf batches, shared by every instance.
  class Surface {
    constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.ix=[]}
    vertex(pos,nor,col,u,v,k=1){
      this.p.push(pos.x,pos.y,pos.z);this.n.push(nor.x,nor.y,nor.z);
      this.c.push(col.r*k,col.g*k,col.b*k);this.uv.push(u,v);
      return this.p.length/3-1;
    }
    finish(){
      const g=new T.BufferGeometry();
      for(const [name,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]]){
        g.setAttribute(name,new T.Float32BufferAttribute(data,size));
      }
      g.setIndex(this.ix);
      g.computeBoundingSphere();
      return g;
    }
  }
  const up=new V(0,1,0),east=new V(1,0,0);
  const direction=(a,h=0)=>new V(cos(a),h,sin(a));
  const offset=(p,d,t)=>p.clone().addScaledVector(d,t);
  const lerp=(p,q,t)=>p.clone().lerp(q,t);
  function frame(axis,spin=0){
    const u=new V().crossVectors(axis,Math.abs(axis.y)>.96?east:up).normalize();
    return spin?u.applyAxisAngle(axis,spin):u;
  }
  // When reducing the number of segments, keep the sockets ON the
  // simplified wood. Tips retain the same canonical coordinates at all LODs.
  function socket(path,index,step){
    const from=index-index%step;
    if(index===from)return path[index];
    const to=min(path.length-1,from+step);
    return lerp(path[from],path[to],(index-from)/(to-from));
  }
  function twigRibbon(wood,from,to,roll,radius,color){
    const axis=to.clone().sub(from),length=axis.length();
    const u=frame(axis.normalize(),roll);
    const n=new V().crossVectors(u,axis);
    const index=wood.vertex(offset(from,u,radius),n,color,0,0);
    wood.vertex(offset(from,u,-radius),n,color,radius*2,0);
    wood.vertex(to,n,color,radius,length);
    wood.ix.push(index+1,index,index+2,index,index+1,index+2);
  }
  // Parallel transport along each actual bough. Ring UVs use travelled
  // distance and circumference in metres, not normalised tree height.
  function tube(mesh,points,base,end,sides,color,skip=1,flare=false){
    let u,prev,dist=0;
    for(let i=0;;i=min(points.length-1,i+skip)){
      const center=points[i],f=i/(points.length-1);
      const axis=points[min(points.length-1,i+1)].clone().sub(points[max(0,i-1)]).normalize();
      if(i===0)u=frame(axis);
      else {
        u.addScaledVector(axis,-u.dot(axis)).normalize();
        dist+=points[prev].distanceTo(center);
      }
      const v=new V().crossVectors(axis,u);
      const radius=end+(base-end)*pow(1-f,.81);
      const root=flare?1+max(0,1-center.y/.87)*.55:1;
      for(let j=0;j<=sides;j++){
        const a=j/sides*TAU;
        const normal=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
        const bump=1+.069*sin(3*a+1.3*f)+.047*cos(a*5+2*f);
        const point=offset(center,normal,radius*root*bump);
        const lit=(flare ? .43+.57*min(1,max(0,center.y*.73)):1)*(.92+.08*bump);
        const id=mesh.vertex(point,normal,color,j/sides*radius*TAU,dist,lit);
        if(i>0&&j>0)mesh.ix.push(id-sides-2,id-sides-1,id-1,id-1,id-sides-1,id);
      }
      prev=i;
      if(i===points.length-1)break;
    }
  }
  // A local leaf spray starts at the terminal bud. Near geometry folds
  // along its direction, giving thickness and parallax at grazing angles.
  function spray(mesh,start,delta,width,tile,col,roll,fold,leaf=false){
    const axis=delta.clone().normalize(),u=frame(axis,roll);
    const normal=new V().crossVectors(u,axis);
    const bend=leaf ? .156:.096;
    const cols=leaf?2:1,rows=fold&&!leaf?2:1;
    for(let j=0;j<=rows;j++){
      const y=j/rows;
      for(let k=0;k<=cols;k++){
        const x=k/cols;
        const p=offset(start,delta,y).addScaledVector(u,(x-.5)*width);
        p.addScaledVector(normal,bend*width*(leaf ? (k===1?1:0) : 4*y*(1-y)));
        const n=normal.clone().addScaledVector(u,(2*x-1)*.25).addScaledVector(up,.17).normalize();
        const id=mesh.vertex(p,n,col,(tile%4+.012+.976*x)*.25,(3-(tile>>2)+.012+.976*y)*.25,.78+.22*y);
        if(j>0&&k>0)mesh.ix.push(id-cols-2,id-cols-1,id-1,id-1,id-cols-1,id);
      }
    }
  }
  function grow(from,reach,az,rise,sag,segs,noise,r){
    const end=direction(az).multiplyScalar(reach);end.y=rise;
    const cross=direction(az+1.571),kink=(r()-.5)*reach*.43;
    const points=[from];
    for(let j=1;j<=segs;j++){
      const t=j/segs;
      const wave=sin(t*Math.PI);
      const p=offset(from,end,t).addScaledVector(cross,kink*wave);
      p.y+=sag*wave+(r()-.5)*noise;
      p.x+=(r()-.5)*noise;p.z+=(r()-.5)*noise;
      points.push(p);
    }
    return points;
  }
  const palettes=[
    [0xba963a,0xd89534,0xb68729,0x93a044,0xb3a13f,0x9b742d],
    [0xf8cb43,0xe6b334,0xf6d246,0xcfa03a,0xa5ad55,0xd4bc49],
    [0x9b9f4d,0xc7ab47,0xd4ac3a,0x9a8b3c,0xccac3b,0x7d8c46],
    [0x9c692f,0xdb8d42,0xba7a38,0xc66c2b,0x936237]
  ];
  window.createTreePrototype=function createTreePrototype(type,seed,lod,pix,breeze){
    const wood=new Surface(),leaves=new Surface();
    const r=random(seed),detail=random(seed^92027),leafR=random(seed^26857),far=lod===2,near=lod===0;
    const birch=type===1,poplar=type===2,bare=type===3;
    const palette=palettes[type],tone=rgb(palette[(r()*palette.length)|0]);
    const height=(poplar?10.52:birch?11.60:11.09)+r()*.63;
    const radius=(birch ? .162:poplar ? .231:.264)*(.86+.26*r());
    const bark=rgb(birch?0xe0dcd2:poplar?0x827561:bare?0x665649:0x705541);
    const branches=rgb(birch?0x817462:bare?0x634d3d:0x6d523a);
    const tips=rgb(0x563e28);
    const phase=r()*TAU,tilt=(poplar ? .48:bare?1.4:1)*(.32+r());
    const trunk=[];
    for(let j=0;j<=21;j++){
      const t=j/21;
      const p=direction(phase).multiplyScalar(tilt*t*t);
      p.y=t*height-.13;
      p.x+=sin(7.7*t+phase)*t*.26+t*(r()-.5)*.121;
      p.z+=cos(6.6*t+phase)*t*.29+t*(r()-.5)*.121;
      trunk.push(p);
    }
    tube(wood,trunk,radius,.022,[10,6,4][lod],bark,far?3:1,true);
    if(near){
      for (let i=0;i<7;i++){
        const a=i/7*TAU+leafR()*.31;
        const root=[new V(0,.35+leafR()*.16,0)];
        for (let j=1;j<=3;j++){
          const p=direction(a+leafR()*.18).multiplyScalar(radius*(1.15*j));
          p.y=.19-j*.078;
          root.push(p);
        }
        tube(wood,root,.125,.027,5,bark.clone().multiplyScalar(.45));
      }
    }
    // Phyllotaxis is deliberately disrupted. Varying crown extent and
    // gravity allow the four species to share topology, not a silhouette.
    const count=poplar?21:birch?19:18;
    const density=.84+.26*r();
    const spread=(poplar ? .43:birch ? .94:1.04)*(.88+.21*r());
    const start=poplar?3:4+Math.floor(2*r());
    for (let i=0;i<count;i++){
      const t=i/(count-1),index=Math.round(start+t*(21-start));
      const origin=trunk[index],az=phase+i*2.39996+(r()-.5)*.89;
      const profile=(.71+.30*sin((t+.03)*Math.PI)-.47*t*t);
      const reach=spread*profile*(2.45+.91*r());
      const rise=(poplar?3.21:birch?1.08:1.72)*(1-.67*t)+r()*(poplar?1.4:1.58);
      const limb=grow(origin,reach,az,rise,birch ? .42:-.37,6,.214,r);
      if(far)limb[0]=socket(trunk,index,3);
      const girth=radius*(.29+r()*.18)*(1-t*.76);
      tube(wood,limb,girth,.014,[5,4,3][lod],branches.clone().lerp(bark,birch ? .78:.51),near?1:far?3:2);
      const tint=tone.clone().lerp(rgb(palette[(r()*palette.length)|0]),.21+r()*.54);
      for(let j=0;j<5;j++){
        const base=limb[j+2],ang=az+(j%2?1:-1)*(.48+1.01*r());
        const length=spread*(1.06+r()*.74)*(.79+.21*profile);
        const rise2=(poplar?1.62:birch ? .81:.94)*(.47+1.21*r())-.44*t;
        const arm=grow(base,length,ang,rise2,birch ? .31:-.136,4,.162,r);
        if(!near)arm[0]=socket(limb,j+2,far?3:2);
        const side=tint.clone().multiplyScalar((.9+.3*r())*(.73+.49*t+.049*j));
        if(!far)tube(wood,arm,girth*(.47-.049*j),.006,near?4:3,branches,near?1:2);
        // Emit the same terminal shoots for each LOD. At distance two
        // small sprays span each side arm instead of drawing twigs.
        if(far){
          const axis=arm[4].clone().sub(arm[0]);
          if(bare)twigRibbon(wood,arm[0],arm[4],ang,.025,branches);
          const roll=detail()*TAU;
          for(let k=0;k<2;k++){
            const d=axis.clone().multiplyScalar(poplar?1.35:1.38);
            d.addScaledVector(direction(ang+(k?1:-1)*1.14),.54*spread);
            d.y+=birch?-.46:.42;
            const size=(poplar?1.44:birch?2.17:bare?2.41:2.55)*density;
            spray(leaves,arm[0],d,size,bare?12+k:8+(detail()*4|0),side,roll+k*1.52,false);
          }
        }
        for(let k=0;k<4;k++){
          const a=ang+(k%2?1:-1)*(.48+r()*1.28);
          const len=spread*(.43+.447*r());
          const dy=(birch?-.37:poplar ? .61:.24)+.77*r()-.22;
          const twig=grow(arm[k+1],len,a,dy,birch ? .19:.05,3,.134,r);
          const shade=side.clone().multiplyScalar(.87+.34*r());
          if(far)continue;
          if(near)tube(wood,twig,.015,.0038,3,tips);
          else{
            twig[0]=socket(arm,k+1,2);
            twigRibbon(wood,twig[0],twig[3],.87*k,.017,tips);
          }
          for(let q=0;q<3;q++){
            const turn=a+((q%2?1:-1)*(.3+detail()*1.61));
            const delta=direction(turn).multiplyScalar((.34+.42*detail())*(poplar ? .57:1));
            delta.y=(birch?-.715:poplar ? .497:.115)+(detail()-.5)*.67;
            if(delta.length()<.39)delta.setLength(.4);
            const width=(birch ? .68:poplar ? .71:1.05)*density*(.71+.57*detail());
            const tile=bare?12+(detail()*2|0):(birch?4:0)+(detail()*4|0);
            spray(leaves,near?twig[q+1]:socket(twig,q+1,3),delta,width,tile,shade,detail()*TAU,near);
          }
          if(near){
            // Distinct folded leaves, not floating particles: each petiole
            // attaches to an interpolated position on the real twig.
            const leafCount=bare?(leafR()<.36?2:0):6;
            for(let s=0;s<leafCount;s++){
              const j=s%3;
              const p=lerp(twig[j],twig[j+1],.11+leafR()*.89);
              const leaf=direction(a+(s%2?1:-1)*(.35+leafR()*1.22),leafR()-.68);
              const size=(birch ? .114:.152)*(.7+.59*leafR());
              leaf.setLength(size);
              spray(leaves,p,leaf,size*(.58+leafR()*.23),14+(leafR()*2|0),shade,TAU*leafR(),false,true);
            }
          }
        }
      }
    }
    return {wood:wood.finish(),leaves:leaves.finish()};
  };
})();

