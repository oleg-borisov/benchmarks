/* Operator's booth of the Prypiat Ferris wheel. Existing OSM footprint; structural
   interpretation from Hnapel's ground-level photo dated 2018, not a 2010 survey. */
(() => {
 'use strict';
 const T=THREE;
 window.wheelBoothMaterials=(m,pix)=>{
   for(const name of ['enamel','fascia','frame','desk','floor','beam']){
     const map=pix['wheel-'+name];
     map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=8;
     m['wheelPhoto'+name]=new T.MeshStandardMaterial({map,side:T.DoubleSide,
       roughness:name==='enamel'?.72:.90,metalness:name==='frame'?.17:.025});
   }
   m.boothIron=new T.MeshStandardMaterial({color:0xffffff,
     map:pix['wheel-frame'],roughness:.79,metalness:.22});
   m.boothDesk=new T.MeshStandardMaterial({color:0xffffff,
     map:pix['wheel-desk'],roughness:.89});
   m.boothRoof=new T.MeshStandardMaterial({color:0xffffff,
     map:pix['wheel-fascia'],roughness:.91,metalness:.16});
   m.wheelSteel=new T.MeshStandardMaterial({color:0xffffff,
     map:pix['wheel-beam'],roughness:.92,metalness:.18});
 };
 window.buildWheelBooth=(w)=>{
   const x0=-106.145,z0=-249.69,ang=.586,c=Math.cos(ang),s=Math.sin(ang);
   const b=w.builder(x0,z0,ang), iron=0xd4cac0,dark=0x5b4636;
   const point=([x,y,z])=>[x0+c*x+s*z,y,z0-s*x+c*z];
   const box=(x,y,z,dx,dy,dz,col=iron,mat='boothIron',ry=0,rx=0,rz=0)=>b.box(x,y,z,dx,dy,dz,col,mat,ry,rx,rz);
   const line=(a,d,r=.012,col=0x594238)=>b.rod(...a,...d,r,col,'metal',7);
   function quad(mat,p,col=0xffffff){
     const [a,d,e,f]=p.map(point);
     w.triangle(mat,a,d,e,[0,0],[1,0],[1,1],col);
     w.triangle(mat,a,e,f,[0,0],[1,1],[0,1],col);
   }
   function shards(p,poly){
     const [a,d,e,f]=p;
     const v=poly.map(([u,t])=>new T.Vector2(u,t));
     const xyz=([u,t])=>point(a.map((x,k)=>x+(d[k]-x)*u+(f[k]-x)*t));
     for(const [i,j,k] of T.ShapeUtils.triangulateShape(v,[]))
       w.triangle('vitre',xyz(poly[i]),xyz(poly[j]),xyz(poly[k]),poly[i],poly[j],poly[k]);
   }
   const x=.91,z=1.09,low=.205,top=2.24,mid=1.265;
   b.block(0,0,2.1,2.48);
   box(0,.085,0,1.98,.17,2.31,0x927c69,'concrete');
   box(0,.155,0,1.94,.09,2.26,0x8c8272,'stone');
   quad('wheelPhotofloor',[[-x,.206,z],[x,.206,z],[x,.206,-z],[-x,.206,-z]]);
   // Frame, not a tinted solid box. Glass holes reveal the other side.
   for(const k of [-1,1]){
     for(const q of [-1,1])box(k*x,(low+top)/2,q*z,.066,top-low,.064);
     for(const y of [low,mid,top]){
       if(y===mid&&k===1)box(.201,y,k*z,1.41,.046,.07);
       else box(0,y,k*z,1.88,y===mid?.046:.074,.07);
       box(k*x,y,0,.07,y===mid?.046:.074,2.23);
     }
   }
   // The wide, cream corner panel is sheet stock, not an array of louvers.
   const wallX=-.505, farX=.88, zFace=1.119;
   box(-.712,1.215,z,.38,1.985,.022,0xd1c9b9,'plain');
   box(wallX,1.224,z,.039,2.028,.051);
   quad('wheelPhotoenamel',[[-.906,.222,zFace],[wallX-.016,.222,zFace],[wallX-.016,2.207,zFace],[-.906,2.207,zFace]]);
   for(const yy of [.27,.795,1.51,2.17]){
     for(const xx of [-.886,wallX-.034]){
       b.ball(xx,yy,zFace+.003,.013,.012,.007,0x4c443c,'metal');
     }
   }
   // A narrow open service leaf sits a few degrees off its hang line.
   const hinge=-1.071, leafW=.62, az=.184, ds=Math.sin(az),dc=Math.cos(az);
   const door=(u,y)=>[-x-u*ds,y,hinge+u*dc];
   for(const u of [0,leafW])line(door(u,.234),door(u,2.18),.018,0x73554b);
   for(const yy of [.23,.83,2.18])line(door(0,yy),door(leafW,yy),.019,0x73554b);
   quad('wheelPhotoenamel',[door(.026,.255),door(leafW-.025,.255),door(leafW-.025,.81),door(.026,.81)],0x99978f);
   line(door(leafW-.057,1.005),door(leafW-.057,1.098),.009);
   const front=[ [wallX+.04,mid+.045,z],[farX,mid+.045,z],[farX,top-.044,z],[wallX+.04,top-.044,z] ];
   shards(front,[[0,1],[1,1],[1,.74],[.93,.61],[.965,.74],[.825,.57],[.71,.66],[.63,.88],[.49,.84],[.45,.71],[.31,.76],[.29,.49],[.18,.59],[.11,.79],[0,.69]]);
   const right=[[x,mid+.04,-1.03],[x,mid+.04,1.046],[x,2.19,1.046],[x,2.19,-1.03]];
   shards(right,[[0,1],[1,1],[1,.74],[.86,.64],[.79,.79],[.72,.69],[.63,.58],[.59,.78],[.37,.72],[.29,.89],[.17,.73],[.09,.46],[0,.53]]);
   shards([[-.87,mid+.024,-z],[.87,mid+.024,-z],[.87,2.19,-z],[-.87,2.19,-z]],
          [[0,0],[.23,0],[.15,.11],[.07,.15],[.1,.38],[0,.26]]);
   // Interior furniture is separate depth; broken glass lies around it and on the desk.
   box(.17,1.047,-.01,1.15,.038,.61,0xdcd0ad,'boothDesk',.027,-.123,.042);
   box(.14,.779,-.633,1.18,.035,.43,0xc1bba8,'boothDesk',-.022,.049,.028);
   box(.12,.611,-.833,1.03,.315,.041,0xb6ab99,'plain');
   box(-x+.043,.49,.598,.023,.55,.72,0x928979,'boothDesk',0,-.076,.125);
   box(x-.071,.397,-.784,.035,.43,.48,0xb5ab94,'plain',0,.12,-.093);
   for(const a of [-1,1])for(const q of [-1,1]){
     line([.17+a*.55,1.027,-.01+q*.272],[.17+a*.62,.23,-.01+q*.293],.017,0x6a4839);
     line([.16+a*.51,.77,-.633+q*.18],[.16+a*.53,.23,-.633+q*.19],.015,0x624f44);
   }
   box(.22,1.121,-.205,.34,.058,.157,0x3c3934,'metal',.12);
   box(.227,1.153,-.204,.21,.019,.106,0x8a8678,'plain',.12);
   for(let j=0;j<4;j++)b.ball(.166+j*.043,1.171,-.204,.012,.009,.012,j===1?0x784c3c:0x55554c,'metal');
   let seed=21;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let j=0;j<37;j++){
     const px=(rand()-.5)*(j<16?.97:1.55)+(j<16?.18:0),pz=(rand()-.5)*(j<16?.47:1.85);
     const y=j<16?1.071+.12*pz-.04*(px-.17):.21+(j%3)*.008;
     const dx=.025+rand()*.13,dz=.02+rand()*.105;
     const A=point([px,y,pz]),B=point([px+dx,y+.006,pz+dz*.22]),C=point([px+dx*.33,y+.004,pz+dz]);
     w.triangle(j%5===0?'dark':'vitre',A,B,C,[0,0],[1,0],[.3,1],0x819290);
   }
   box(0,2.244,0,1.943,.069,2.302,0x837266,'boothRoof');
   const rx=1.065,rz=1.24,bot=2.271,hi=2.389;
   box(0,2.329,0,2.12,.116,2.47,0xd1ccbf,'boothRoof');
   for(const k of [-1,1]){
     quad('wheelPhotofascia',[[-rx,bot,k*rz],[rx,bot,k*rz],[rx,hi,k*rz],[-rx,hi,k*rz]],k===1?0xffffff:0xd9d3d0);
     quad('wheelPhotofascia',[[k*rx,bot,-rz],[k*rx,bot,rz],[k*rx,hi,rz],[k*rx,hi,-rz]],0xece7e1);
     box(0,2.381,k*1.243,2.15,.019,.024,0x7d6856,'boothIron');
     box(k*1.069,2.381,0,.019,.019,2.49,0x7d6856,'boothIron');
   }
   const k=[[-.54,2.389,-.823],[-.54,2.443,-.823],[-.54,2.482,-.786],[-.54,2.475,-.753],[-.54,2.389,-.737]];
   for(let i=1;i<k.length;i++)line(k[i-1],k[i],.01,dark);
   for(let i=0;i<9;i++){
     const z=1.21+rand()*.5,x=.43+rand()*.88;
     box(x,.043,z,.13+rand()*.67,.016,.024+rand()*.048,0x664a3c,'metal',.18+rand()*2.9);
   }
 };
})();
