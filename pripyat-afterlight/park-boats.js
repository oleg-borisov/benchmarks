/* Prypiat: the dismantled swing boats, photo study. No hanging boats are
 * invented under the empty hooks. See tools/PARK-BOATS.md for limitations. */
(()=>{
 'use strict';
 const {sin,cos,PI}=Math,turn=PI*2,two=[-1,1],iron=0x8e5032,old=0x5b3e31;
 window.parkBoatMaterials=(m,pix)=>{
   const map=pix['boat-yellow'];
   map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;
   m.boatYellow=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.72,
     vertexColors:true,bumpMap:map,bumpScale:.0018});
 };
 window.buildSwing=function(b,w,x0,z0,yaw){
   const H=4.552,gap=2.14,L=6.57;
   const rod=(a,e,r,c=iron,n=6,m='rust')=>b.rod(...a,...e,r,c,m,n);
   const path=(points,r,c,n,m)=>points.slice(1).forEach((p,i)=>rod(points[i],p,r,c,n,m));
   const world=([x,h,z])=>[x0+cos(yaw)*x+sin(yaw)*z,h,z0-sin(yaw)*x+cos(yaw)*z];
   const box=(x,y,z,a,h,d,c,mat='rust',ry=0,rx=0,rz=0)=>b.box(x,y,z,a,h,d,c,mat,ry,rx,rz);
   const ring=(x,y,z,r,thick,c,n=18)=>path(Array.from({length:n+1},(_,k)=>
     [x+r*cos(k*turn/n),y+r*sin(k*turn/n),z]),thick,c,5);
   // One header, end yokes and diverging braces, plus paired empty forks.
   rod([-L-.085,H,0],[L+.085,H,0],.081,iron,10);
   for(const t of two){
     const x=t*L;
     box(x,.133,0,.087,.234,3.54,old);b.block(x,0,.096,3.58);
     rod([x,1.33,0],[x,H,.004],.062,iron,8);
     rod([x+.862*t,.078,0],[x,H-.19,0],.043,iron,8);
     b.block(x+.411*t,0,.998,.098);
     for(const q of two){
       rod([x,.061,q*1.651],[x,H-.046,0],.046,q<0?old:iron,8);
       rod([x,.093,q*.957],[x,1.33,0],.036,iron);
       box(x,.102,1.651*q,.164,.125,.213,0x948b7c,'concrete');
       box(x,4.412,q*.043,.19,.211,.075,old);
     }
     box(0,.134,1.747*t,2*L,.233,.06,0x726856,'metal');
     box(0,.308,t*1.52,2*L,.121,.046,old);
     b.block(0,t*1.734,L*2,.083);
   }
   for(let j=0;j<6;j++){
     const x=(j-2.5)*gap;
     // Six bent-strip petals around a pierced annular centre and gear teeth.
     const y=H+.573;
     for(let k=0;k<6;k++){
       const a=k*turn/6,dx=x+.371*cos(a),dy=y+.371*sin(a);
       const arc=Array.from({length:13},(_,l)=>{
         const phi=a-1.752+3.504*l/12;
         return [dx+.183*cos(phi),dy+.183*sin(phi),0];
       });
       path(arc,.018,j%2?old:iron,5);
     }
     for(const r of [.174,.229,.278])ring(x,y,0,r,.032,old,24);
     for(let k=0;k<16;k++){
       const a=k*turn/16;
       box(x+.324*cos(a),y+.324*sin(a),0,.085,.064,.061,iron,'rust',0,0,a);
     }
     for(const t of two){
       const u=x+t*.519;
       rod([u,H,0],[x+t*.317,H+.401,0],.022,old);
       rod([u-.082,H,0],[u+.082,H,0],.109,old,10);
       for(const q of two)box(u+q*.067,H-.161,0,.019,.269,.153,iron);
       rod([u-.084,H-.249,0],[u+.084,H-.249,0],.021,0x645c4f);
     }
     box(x,.288,0,.063,.1,3.029,old);
     for(const t of two){
       box(x+t*.677,.315,0,.056,.055,3.29,old);
       box(x,.19,t*1.295,.073,.289,.083,iron);
     }
     b.block(x,0,1.964,3.102);
   }
   // Gaps reveal a frame, rotten joists and exposed soil, not a solid slab.
   for(let k=0;k<24;k++){
     if(k%7===0)continue;
     const x=6.15*sin(87.49*k),z=1.149*cos(52.73*k);
     box(x,.339+.043*sin(k*22),z,.128,.045,1.18+.41*cos(k*72),
      k%2?0x635846:0x786d56,'wood',.477*cos(k*43),.128*sin(k*12),0);
   }
   // Broken fibreglass shells. Each has a rolled contour, a curved underside,
   // dark inner lining, and an independent skeleton for the seat.
   function shell(x,z,a,y,roll){
     const p=(u,h,v)=>[x+cos(a)*u+sin(a)*v,y+h+v*roll,z-sin(a)*u+cos(a)*v];
     const mesh=(u,v,t)=>{
       const f=.24+.733*v+.087*sin(v*PI);
       return p(t*(.182+.248*u)*f,.522*u+.125*v+.049*sin(v*PI),v*.885-.449+.248*u*v);
     };
     const uv=(u,v)=>[(74+v*(326+206*u))/760,1-(398+70*v-u*(244+178*v))/560];
     for(const t of two){
       const shore=Array.from({length:12},(_,k)=>mesh(1,k/11,t));
       path(shore,.019,0xcda135,6,'metal');
       for(let j=0;j<10;j++)for(let k=0;k<8;k++){
         const q=[[j,k],[j+1,k],[j+1,k+1],[j,k+1]].map(([l,m])=>[
           world(mesh(m/8,l/10,t)),uv(m/8,l/10)]);
         for(const [u,v,r] of [[0,1,2],[0,2,3]])
           w.triangle('boatYellow',q[u][0],q[v][0],q[r][0],q[u][1],q[v][1],q[r][1],0xfff9ea);
       }
       rod(mesh(0,.07,t),mesh(0,1,t),.022,old);
       rod(p(t*.283,.101,.129),p(t*.305,.661,.444),.022,iron);
     }
     for(let k=0;k<10;k++){
       const v=k/10,v2=v+.1,q=[mesh(0,v,1),mesh(0,v2,1),mesh(0,v2,-1),mesh(0,v,-1)].map(world);
       const uv=[[.18,.38],[.25,.36],[.38,.42],[.34,.38]];
       for(const [u,w1,r] of [[0,1,2],[0,2,3]])
         w.triangle('boatYellow',q[u],q[w1],q[r],uv[u],uv[w1],uv[r],0x725743);
     }
     box(...p(0,.196,.146),.615,.053,.29,0x50322c,'rust',a,-roll);
     box(...p(0,.386,.371),.56,.36,.034,0x72463b,'rust',a,.284-roll);
     rod(p(-.324,.66,.432),p(.324,.66,.432),.023,old);
     rod(mesh(1,1,-1),mesh(1,1,1),.023,0xb68729);
   }
   shell(5.77,-.959,PI-.432,.392,.113);
   shell(5.49,.649,.127,.472,.423);
   shell(-3.52,-.65,-2.61,.376,.098);
   path([[5.8,.494,-.128],[5.41,.63,.03],[5.21,.766,.32],[5.327,.996,.932]],.02,iron);
   box(5.537,.76,.018,.172,.051,.618,0x764035,'rust',-.73,-.505);
   for(const [u,v,h] of [[-5,-.4,6.83],[-3.13,.96,4.98],[1.08,-1.34,6.163],[-.44,2.4,5.19],[2,.54,4.334],
        [3.39,-1.927,3.57],[-2.36,-1.72,2.771],[2.5,2.59,1.72],[6.282,-2.57,2.211]]){
     const [x,,z]=world([u,0,v]);
     w.trees.push({x,z,h,type:1,yaw:u*.57,shade:.865,variant:Math.abs(Math.floor(u))%3});
     if(h>3)b.block(u,v,.16,.16);
   }
   return {width:14.97,depth:3.58,height:5.68};
 };
})();
