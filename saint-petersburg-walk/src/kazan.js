// Kazan Cathedral: a walk-through Pudost stone colonnade,
// cruciform temple, apsidal east end, ribbed sheet-metal cupola. See KAZAN.md.
// All coordinates in metres from the crossing, local +u towards the altar and +v south.
export function addKazan(T, scene, project, buildings) {
  const {sin, cos, atan, atan2, PI, hypot} = Math;
  const tau = 2*PI, angle = atan(.3035), ca = cos(angle), sa = sin(angle);
  const x0=489.48, z0=537.45, obstacles=[];
  const root = new T.Group();
  root.position.set(x0, 0, z0);
  root.rotation.y = -angle;
  root.name = 'Казанский собор · Невский проспект';
  // Only three small image surfaces use photographs; all files are local.
  // Projection, creators, source links and share-alike terms: public/kazan/credits.html.
  function relief(name, corners, uv, gain) {
    if(typeof document==='undefined')return;
    const texture=new T.TextureLoader().load('./kazan/'+name+'.jpg');
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.82,
      color:new T.Color().setRGB(gain,gain*.975,gain*.92)});
    const mesh=new T.Mesh(g,m);mesh.name='Казанский собор · '+name;
    mesh.receiveShadow=true;root.add(mesh);
  }
  function world(x,z) { return [x0+x*ca-z*sa,z0+x*sa+z*ca]; }

  const stone=0xc4bba9, pale=0xd8cfba, bone=0xede2ce, tan=0x9f907c,
        shade=0x776a57, dark=0x463f35, plinth=0x817469, bronze=0x4a4638,
        patina=0x518983, ridge=0x83a098, roof=0x5b7472, brass=0xe6b65b, gold=0xffdb77,
        glass=0x374443;
  const metal=new Set([patina,ridge,roof,bronze,gold,brass,glass]);
  const swatches = new Map();
  function batch() { return { xyz:[], rgb:[], uv:[], idx:[] }; }
  const main=[batch(),batch()], shaft=batch(), distant=batch();
  let instance=false;
  // Pairs of triangles share their corners, normals stay sharp over stone courses.
  function face(color,a,b,c,d,top=1,bottom=1) {
    const m=instance||main[+metal.has(color)];
    const idx=m.xyz.length/3;
    let col=swatches.get(color);
    if(!col){col=new T.Color(color);swatches.set(color,col);}
    const uvX=Math.abs(a[0]-b[0])>=Math.abs(a[2]-b[2])?0:2;
    const floor=Math.abs(a[1]-c[1])<.001;
    const write=(p,ao)=>{
      // Directional relief on shafts stays legible when the sun is behind the drum.
      if(instance) {
        const a=atan2(p[2],p[0]);
        const groove=.5+.5*cos(a*20);
        ao*=.57+.26*groove+.17*(.5+.5*cos(a-.35));
        if(p[1]>12.46)ao*=.76;
      } else if(!metal.has(color)){
        if (p[1]>13.8 && p[1]<15.3)ao*=.71;
        if (p[1]>1.61 && p[1]<2.1)ao*=.82;
      }
      m.xyz.push(...p);
      m.rgb.push(col.r*ao,col.g*ao,col.b*ao);
      m.uv.push(p[uvX]/3.5,(floor?p[2-uvX]:p[1])/3.5);
    };
    write(a,bottom);write(b,bottom);write(c,top);
    m.idx.push(idx,idx+1,idx+2);
    if(d){write(d,top);m.idx.push(idx,idx+2,idx+3);}
  }
  // Coordinates progress from back to front in clockwise order in the x,z plan.
  function extrusion(points,y,h,color,lo=.83,hi=1,cap=true) {
    const p0=points.map(([x,z])=>[x,y,z]),p1=points.map(([x,z])=>[x,y+h,z]);
    for(let i=0;i<points.length;i++){
      const n=(i+1)%points.length;
      face(color,p0[n],p0[i],p1[i],p1[n],hi,lo);
    }
    if(cap) {
      face(color,p1[3],p1[2],p1[1],p1[0],hi,hi);
      face(color,p0[0],p0[1],p0[2],p0[3],lo*.75,lo*.75);
    }
  }
  function frame(cx=0,cz=0,theta=0) {
    const c=cos(theta),s=sin(theta);
    function at(u,v){return [cx+c*u-s*v,cz+s*u+c*v];}
    function pt(x,y,z){const [a,b]=at(x,z);return [a,y,b];}
    function rect(x,z,w,d) {
      return [at(x-w/2,z-d/2),at(x+w/2,z-d/2),at(x+w/2,z+d/2),at(x-w/2,z+d/2)];
    }
    function box(x,y,z,w,h,d,m,lo,hi) {extrusion(rect(x,z,w,d),y,h,m,lo,hi);}
    function block(x,z,w,d) {obstacles.push(rect(x,z,w,d).map(([a,b])=>world(a,b)));}
    // Relief panel lying on the local -v face. Positive depth faces the viewer.
    function panel(x,y,v,w,h,m,lo=.8,hi=1) {
      face(m,pt(x+w/2,y,v),pt(x-w/2,y,v),pt(x-w/2,y+h,v),pt(x+w/2,y+h,v),hi,lo);
    }
    function trim(x,y,v,x2,y2,depth,width,m) {
      const l=hypot(x2-x,y2-y),nx=-(y2-y)/l*width/2,ny=(x2-x)/l*width/2;
      const a=pt(x-nx,y-ny,v),b=pt(x+nx,y+ny,v),c=pt(x2+nx,y2+ny,v),d=pt(x2-nx,y2-ny,v);
      face(m,a,b,c,d);
      if(depth>0) {
        face(m,b,pt(x+nx,y+ny,v+depth),pt(x2+nx,y2+ny,v+depth),c);
        face(m,a,d,pt(x2-nx,y2-ny,v+depth),pt(x-nx,y-ny,v+depth),.68,.68);
      }
    }
    return {at,pt,rect,box,block,panel,trim};
  }
  const centre=frame();
  // Open lathe sections with separate profiles for ridges and recesses.
  function lathe(profile,n,m,cx=0,cz=0,flute=0) {
    for(let k=0;k<n;k++){
      const a=tau*k/n,b=tau*(k+1)/n;
      function at(r,y,t,i){const radius=r-(i%2)*flute;return [cx+radius*cos(t),y,cz+radius*sin(t)];}
      for(let j=1;j<profile.length;j++){
        const [r,y,ao=.88]=profile[j-1], [R,Y,AO=1]=profile[j];
        face(m,at(r,y,b,k+1),at(r,y,a,k),at(R,Y,a,k),at(R,Y,b,k+1),AO,ao);
      }
    }
  }
  // One detailed column is shared by all three porticoes and both curving galleries.
  const columns=[];
  instance=shaft;
  centre.box(0,.12,0,1.92,.31,1.92,plinth,.66,.9);
  centre.box(0,.43,0,1.78,.23,1.78,pale);
  lathe([[.9,.65],[.9,.8],[.74,.94],[.79,1.05],[.725,1.15]],16,pale);
  lathe([[.725,1.12,.7],[.55,12.55,.97]],40,stone,0,0,.045); // 20 flutes
  for(let j=0;j<8;j++){
    const a=PI*j/4;
    const f=frame(.66*sin(a),-.66*cos(a),a);
    f.trim(-.22,13.15,-.085,-.33,13.39,.14,.12,bone);
    f.trim(.22,13.15,-.085,.33,13.39,.14,.12,bone);
    f.trim(-.28,13.37,-.09,.28,13.37,.13,.09,pale);
  }
  lathe([[.56,12.48],[.64,12.54],[.6,12.68],[.83,13.43],[.92,13.56]],16,pale);
  for(let i=0;i<12;i++){
    const t=i*tau/12;
    const at=(d,h,r)=>[cos(t+d)*r,h,sin(t+d)*r];
    face(pale,at(.2,12.72,.64),at(-.2,12.72,.64),at(-.12,13.19,.86),at(.12,13.19,.86),1,.55);
    face(bone,at(.12,13.19,.86),at(-.12,13.19,.86),at(0,13.36,.98));
  }
  centre.box(0,13.55,0,1.84,.25,1.84,pale);
  centre.box(0,13.8,0,1.97,.24,1.97,bone);
  // Preserve all 128 piers in the skyline. Beyond the colonnade's
  // approach the carved capitals and individual flutes are subpixel.
  instance=distant;
  lathe([[.9,.12],[.72,1.12],[.56,12.55],[.95,14.04]],8,stone);
  instance=false;
  function column(x,z,orientation=0,brightness=1) {
    columns.push([x,z,orientation,brightness]);
    frame(x,z,orientation).block(0,0,1.7,1.7);
  }

  // Colonnade chord endpoints are fitted to the two curved wings of OSM r11763697.
  // Leave the aisles and both pier archways open to the pedestrian camera.
  function arc(side) {
    const p=(a,r)=>[side*sin(a)*r,-72.8+cos(a)*r];
    const start=.240,end=1.171;
    for(let i=0;i<10;i++)for(let row=0;row<4;row++){
      const radius=44.4+3.33*row;
      const a=.344+(1.136-.344)*i/9;
      const [x,z]=p(a,radius);
      column(x,z,-side*a,row===1||row===2?.47:.95);
    }
    const profiles=[
      [42.45,56.15,0,.16,plinth],[43.0,55.8,14,1.55,stone],
      [42.85,55.94,14.2,.23,bone],[42.62,56.18,15.46,.27,pale],
      [42.35,56.45,15.79,.32,stone],[42.08,56.73,16.11,.25,bone],
      [42.88,55.95,16.35,1.35,tan],[42.62,56.2,17.7,.32,pale],
      [43.25,55.55,18.02,.08,roof],
    ];
    for(let j=0;j<20;j++){
      const a=start+(end-start)*j/20,b=start+(end-start)*(j+1)/20;
      for(const [inner,outer,y,h,color] of profiles) {
        const points=[p(a,inner),p(b,inner),p(b,outer),p(a,outer)];
        if(side<0)points.reverse();
        extrusion(points,y,h,color,.73,1);
      }
    }
    for(let i=0;i<36;i++){
      const a=start+(end-start)*(i+.5)/36;
      for(const r of [42.72,56.1]) {
        const [x,z]=p(a,r);
        frame(x,z,-side*a).box(0,15.55,0,.41,.42,.49,pale,.61,.92);
      }
    }
  }

  // End pavilions: round-headed, open arches looking across the forecourt.
  function pavilion(s) {
    const f=frame(s*51.75,-65.08,PI/2);
    const {box,pt,trim,panel}=f;
    for(const dir of [-1,1]){
      const x=dir>0?9.42:-7.68,w=dir>0?8.52:5.04;
      box(x,.01,0,w,16.18,15.5,stone,.55,.88);
      f.block(x,0,w,15.5);
      box(x,0,0,w+.4,1.26,15.96,plinth);
      box(x,1.25,0,w+.29,.32,15.86,pale);
      box(x,8.28,0,w+.34,.42,15.95,pale);
    }
    for(const [y,h,over,m] of [[14,1.65,0,stone],[15.51,.3,.28,pale],[15.93,.44,.7,bone],[16.36,1.72,.07,tan],[18.07,.27,.25,pale],[18.32,.08,0,roof]]){
      box(0,y,0,27.36+2*over,h,15.56+2*over,m);
    }
    const r=5.16, spring=8.5;
    for(let j=0;j<24;j++){
      const a=PI*j/24,b=PI*(j+1)/24;
      const x=r*cos(a),X=r*cos(b),y=spring+r*sin(a),Y=spring+r*sin(b);
      face(tan,pt(x,y,-7.75),pt(X,Y,-7.75),pt(X,Y,7.75),pt(x,y,7.75),.7,.6);
      for(const t of [-1,1]){
        const v=7.75*t;
        face(stone,pt(x,y,v),pt(X,Y,v),pt(X,14.1,v),pt(x,14.1,v));
        for(const [dr,base,m] of [[.24,7.82,pale],[.13,7.9,bone]]){
          const q=r+(base>7.85?.37:.16);
          face(m,pt(q*cos(a),spring+q*sin(a),t*base),pt(q*cos(b),spring+q*sin(b),t*base),
            pt((q+dr)*cos(b),spring+(q+dr)*sin(b),t*base),pt((q+dr)*cos(a),spring+(q+dr)*sin(a),t*base));
        }
      }
    }
    for(const v of [-1,1])for(const dir of [-1,1]) {
      for(const x of dir<0?[6.6,9.52]:[6.9,12.39]){
        box(dir*x,1.4,v*7.84,1.2,12.0,.38,pale);
        box(dir*x,13.14,v*7.94,1.84,.86,.55,bone);
        box(dir*x,1.38,v*7.94,1.84,.47,.54,bone);
      }
      if(dir<0)continue;
      panel(dir*9.64,3.8,v*7.79,3.0,6.32,shade);
      panel(dir*9.64,4.0,v*7.81,2.4,5.91,tan);
      panel(dir*9.64,10.6,v*7.80,3.5,2.1,pale);
      box(dir*9.6,3.5,v*7.95,3.25,.36,.67,stone);
    }
    // Street-facing end: paired pilasters and a deep, blind central recess.
    const g=frame(s*51.75,-75.30);
    for(const x of [-6.13,-2.04,2.04,6.13])column(s*51.75+x,-77.51,0,.98);
    const nv=-78.948;
    relief(s>0?'left':'right',[
      [s*51.75+6.49,16.36,nv],[s*51.75-6.49,16.36,nv],
      [s*51.75-6.49,18.05,nv],[s*51.75+6.49,18.05,nv]],
      [0,0,1,0,1,1,0,1],1.45);
    for(const x of [-6.68,6.68])centre.box(s*51.75+x,16.36,nv,.28,1.71,.32,pale);
    for(let n=0;n<3;n++)centre.box(s*51.75,n*.07,-77.2,16.12-.27*n,.08,4.9-.3*n,plinth);
    for(let n=0;n<18;n++)centre.box(s*51.75+(n-8.5)*.84,15.68,-79.04,.45,.37,.45,bone,.46,.88);
    for(let n=0;n<6;n++)g.panel(0,3.12+n*.74,-.08,14.56,.027,shade);
    for(const a of [-1,1]) {
      const wall=frame(s*51.75+7.82*a,-65.08,a*PI/2);
      for(let j=0;j<20;j++){
        wall.box((j-9.5)*1.24,15.7,-.17,.54,.36,.48,bone,.48,.96);
      }
    }
    for(const x of [-6.25,-3.85,3.85,6.25]){
      g.box(x,1.25,0,1.2,12.6,.59,pale);
      g.box(x,13.25,0,1.77,.76,.89,bone);
      g.box(x,1.23,0,1.82,.47,.87,bone);
    }
    g.panel(0,1.7,-.07,5.65,10.93,shade);g.panel(0,1.93,-.09,5.10,10.32,tan);
    g.box(0,7.97,-.21,6.1,.49,.65,pale);
    g.box(0,2.55,-.24,6.12,.34,.72,pale);
  }
  for(const s of [-1,1]){arc(s);pavilion(s);}

  // Cross-shaped shell. The second ground-level portal leads to Kazanskaya St.
  function mass(x,z,w,d,h) {
    const {box,block}=centre;
    block(x,z,w,d);
    box(x,.02,z,w,h,d,stone,.61,.97);
    for(const [y,height,extra,color] of [[0,1.14,.42,plinth],[1.14,.26,.56,pale],
      [6.22,.21,.25,tan],[13.93,.31,.38,pale],[15.83,.57,1.12,bone],
      [16.4,1.6,.38,tan],[18,.41,.69,pale],[18.4,h-18.36,.12,stone],
      [h-.22,.34,.8,pale],[h+.12,.19,.53,roof]]){
      box(x,y,z,w+extra,height,d+extra,color,.78,.95);
    }
  }
  mass(-9.36,1.1,69.27,30.75,21.46);
  mass(.02,-.6,29.24,55.2,22);
  mass(-44.6,1.19,6,37.5,18.9);
  lathe([[8.5,0,.7],[8.5,1.35],[8.21,1.6],[8.2,16.32],[8.72,16.45],[8.72,16.95],[8.23,17.02],[8.23,18.23],[8.5,18.35],[0,20.85]],40,stone,23.04,1.65);
  obstacles.push(Array.from({length:16},(_,i)=>world(23.04+cos(i*tau/16)*8.4,1.65+sin(i*tau/16)*8.4)));
  function windowAt(f,u,base,v,w,h){
    const {panel,box}=f;
    panel(u,base,v,w+.55,h+.4,shade);
    panel(u,base+.14,v-.05,w,h-.04,glass);
    box(u,base-.17,v-.12,w+.95,.26,.58,pale);
    box(u,base+h+.18,v-.13,w+.82,.31,.57,pale);
    panel(u,base+.17,v-.09,.105,h-.15,tan);
    for(let j=1;j<4;j++)panel(u,base+h*j/4,v-.088,w,.10,tan);
  }
  for(const side of [-1,1]){
    const f=frame(-28.45,1.1+side*15.42,side<0?0:PI);
    for(let j=0;j<6;j++){
      const x=-10.64+j*4.27;
      windowAt(f,x,2.45,-.03,1.72,3.35);
      windowAt(f,x,8.01,-.03,1.72,4.54);
      f.box(x+2.1,1.32,-.13,.77,12.5,.4,pale);
      f.box(x+2.1,13.31,-.23,1.29,.61,.54,bone);
    }
    const apse=frame(20.1,1.1+side*15.42,side<0?0:PI);
    for(const u of [-2.4,2.4]){
      windowAt(apse,u,2.45,-.03,1.72,3.35);windowAt(apse,u,8.01,-.03,1.72,4.54);
    }
  }
  for(let j=-2;j<=2;j++){
    const a=j*.45;
    const f=frame(23.04+8.22*cos(a),1.65+8.22*sin(a),a+PI/2);
    windowAt(f,0,7.96,-.05,1.65,4.65);
    f.box(1.59,1.4,-.01,.72,12.51,.55,pale);
  }
  // Portico, dentils, pediment, bronze entrance. Portico exits remain unobstructed.
  function porch(f,w,depth,n,rows,ornament) {
    const {box,panel,pt,trim}=f;
    for(let k=0;k<rows;k++)for(let j=0;j<n;j++){
      const x=(j/(n-1)-.5)*(w-3.05);
      column(...f.at(x,-depth+1.57+k*(depth-3.1)/Math.max(1,rows-1)),0,k===0?1:.78);
    }
    for(let i=0;i<3;i++)box(0,i*.085,-depth/2-.16,w+1.7-.58*i,.093,depth+1.64-.55*i,plinth);
    for(const [y,h,r,m] of [[14,1.55,0,stone],[14.16,.22,.21,pale],[15.49,.29,.4,bone],[15.79,.37,.5,stone],[16.16,.35,.74,bone],[16.5,.41,.28,tan]]){
      box(0,y,-depth/2,w+2*r,h,depth+r*2,m);
    }
    const v=-depth-.44, half=w/2+.5;
    face(stone,pt(half,16.87,v),pt(-half,16.87,v),pt(0,21.70,v));
    face(tan,pt(half-1.6,17.23,v-.07),pt(-half+1.6,17.23,v-.07),pt(0,21.21,v-.07));
    for(const s of [-1,1]){
      trim(0,21.85,v-.45,s*half,16.9,.92,.57,bone);
      trim(0,21.48,v-.19,s*(half-.6),16.87,.67,.23,pale);
      face(roof,pt(0,22.07,v),pt(half*s,17,v),pt(half*s,17,.4),pt(0,22.07,.4));
    }
    for(let i=0;i<32;i++)box((i-15.5)*w/32,15.74,v-.07,.42,.41,.39,pale,.62,.92);
    if(ornament) {
      for(let i=0;i<58;i++){
        const a=tau*i/58,l=1.1+1.4*Math.abs(cos(a))+(i%2)*.24;
        trim(cos(a)*.58,18.88+sin(a)*.47,v-.18,cos(a)*l,18.88+sin(a)*l*.69,0,.059,brass);
      }
      face(gold,pt(1,18.4,v-.21),pt(-1,18.4,v-.21),pt(0,19.86,v-.21));
      panel(0,18.83,v-.25,.44,.13,dark);
    }
    panel(0,.32,-.28,6.4,10.45,shade);
    if(ornament) {
      // The portal is projected directly from the open photograph; geometry conceals
      // the image perimeter behind mouldings. No partial people or neighbouring bays.
      const z=-.76;
      relief('gate',[pt(2.42,.29,z),pt(-2.42,.29,z),pt(-2.42,13.43,z),pt(2.42,13.43,z)],
        [404/960,61/641,552/960,61/641,545/960,508/641,410/960,508/641],1.36);
      for(const dir of [-1,1]){
        box(dir*2.52,.27,-.67,.27,13.41,.4,pale,.61,.90);
        for(const x of [4.1,7.53,11.44]) {
          box(dir*x,1.28,-.38,.99,12.47,.72,stone,.42,.71);
          box(dir*x,12.82,-.36,1.58,1.12,.99,pale,.48,.85);
          box(dir*x,.32,-.35,1.55,1.08,.88,plinth,.62,.94);
        }
        // Paired recessed niches, bronze-toned sculptural masses. These are forms,
        // not reproductions of individual likenesses.
        for(const [x,h] of [[5.83,1.12],[9.48,1]]) {
          const u=dir*x;
          panel(u,2.17,-.37,2.63,7.83,shade,.45,.64);
          panel(u,2.37,-.39,2.33,7.30,dark,.72,.92);
          box(u,2.16,-.51,2.53,.39,.78,pale);
          box(u,2.54,-.54,1.9,.56,.77,bronze);
          const [a,b]=f.at(u,-.57);
          lathe([[.77,3.08],[.63,3.54],[.46,4.93],[.76,5.93],[.48,6.41],[.26,6.56],[.34,6.81],[.22,7.21],[0,7.31]],10,bronze,a,b,.088);
          box(u,10.26,-.37,2.97,.41,.88,pale);
          for(let j=0;j<8;j++)box(u+(j-3.5)*.26,11.14+.26*sin(j*h),-.33,.24,.8+.22*cos(j),.25,tan,.51,.76);
        }
      }
      for(let i=0;i<29;i++)box((i-14)*.92,13.33,-.28,.6,.51,.86,bone,.51,.84);
      return;
    }
    for(const dir of [-1,1]){
      box(dir*3.06,.27,-.32,.6,10.19,.46,pale);
      box(dir*1.35,.27,-.38,2.67,9.33,.16,bronze);
      for(let j=0;j<5;j++){
        panel(dir*1.35,.58+j*1.79,-.49,2.16,1.48,tan);
        panel(dir*1.35,.67+j*1.79,-.52,2.0,1.31,bronze);
      }
    }
    box(0,10.42,-.28,7.14,.57,.97,bone);
    box(0,11.02,-.15,6.28,1.65,.53,tan);
    for(const side of [-1,1]){
      panel(side*w*.34,2.62,-.13,3.7,7.24,shade);
      panel(side*w*.34,2.8,-.17,3.16,6.83,tan);
      box(side*w*.34,2.03,-.25,3.81,.47,.78,pale);
      box(side*w*.34,10.15,-.27,4.1,.41,.73,pale);
    }
  }
  porch(frame(.4,-28.20),28.9,11.54,8,1,true);
  porch(frame(-.4,26.99,PI),25.2,9.21,10,2,false);
  porch(frame(-47.6,1.1,-PI/2),27.52,5.79,6,2,false);
  // A sixteen-windowed drum over a stepped transition and ribbed green dome.
  lathe([[16.8,21.75],[16.8,22.34],[15.9,22.44],[15.9,23.72],[16.2,23.84],[16.2,24.3]],48,pale);
  lathe([[16.22,24.23],[11.3,29.27],[11.32,29.48]],48,roof);
  lathe([[11.47,29.25],[11.47,30.25],[10.84,30.4],[10.84,31.42],[11.1,31.6],[11.1,32.27],[10.4,32.4],
         [10.4,43.84],[11.0,43.9],[11.0,44.38],[11.5,44.55],[11.5,45],[10.86,45.21],[10.86,46.6],[11.23,46.7],[11.23,47.02]],64,stone);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    const f=frame(10.43*sin(a),-10.43*cos(a),a);
    windowAt(f,0,33.44,-.03,2.15,8.64);
    for(const u of [-1.56,1.56]){
      f.box(u,32.31,.05,.54,10.93,.54,pale);
      f.box(u,42.71,-.08,.82,.95,.76,bone);
    }
    const g=frame(10.95*sin(a),-10.95*cos(a),a);
    g.box(0,45.26,-.1,3.41,1.07,.42,tan);
    for(const u of [-1.39,-.93,-.47,0,.47,.93,1.39])g.panel(u,45.38,-.37,.23,.81,shade);
  }
  const dome=[[11.18,47.0],[11.18,47.27],[10.7,47.69],[10.7,48.48],[10.47,50.48],[9.95,52.51],
    [9.06,54.64],[7.94,56.61],[6.55,58.26],[4.92,59.42],[3.57,60.09],[2.12,60.54]];
  lathe(dome,64,patina);
  for(let i=0;i<32;i++){
    const t=i*tau/32;
    const point=(r,y,w)=>[(r+.065)*sin(t)+w*cos(t),y+.033,-(r+.065)*cos(t)+w*sin(t)];
    for(let j=1;j<dome.length;j++){
      const [r,y]=dome[j-1],[R,Y]=dome[j];
      face(ridge,point(r,y,.073),point(r,y,-.073),point(R,Y,-.07),point(R,Y,.07));
    }
  }
  lathe([[2.52,60.34],[2.52,60.71],[2.03,60.85],[2.03,63.36],[2.26,63.4],[2.26,63.79]],32,pale);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    frame(2.07*sin(a),-2.07*cos(a),a).panel(0,61.13,-.04,.61,1.97,glass);
  }
  lathe([[2.24,63.77],[1.87,64.63],[1.56,65.11],[.82,65.44],[.49,65.74],[.21,66.1]],32,patina);
  lathe([[.28,65.8],[.55,66.09],[.56,66.62],[.25,66.93]],16,gold);
  centre.box(0,66.57,0,.25,5.03,.22,gold);
  centre.box(0,69.86,0,.25,.23,2.72,gold);
  centre.box(0,70.89,0,.23,.17,1.52,gold);

  // A tileable original procedural limestone grain. No imagery is downloaded at runtime.
  const pixels=new Uint8Array(128*128*4);
  let seed=1801;
  for(let j=0;j<128*128;j++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=j%128,v=Math.floor(j/128);
    const grain=(sin(u*.09817+v*.04909)*.55+cos(u*.24544)*.35+sin(v*.19635+u*.04909)*.52);
    const value=seed%26===0?138:Math.min(255,201+seed%48+12*grain);
    pixels.set([value,value,value,255],j*4);
  }
  const map=new T.DataTexture(pixels,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter; map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const stoneMaterial=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.041,vertexColors:true,side:T.DoubleSide,roughness:.89});
  const metalMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.22,roughness:.47});
  const geo=({xyz,rgb,uv,idx})=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
  };
  const portico=new T.InstancedMesh(geo(shaft),stoneMaterial,columns.length);
  const matrix=new T.Matrix4(),light=new T.Color();
  columns.forEach(([x,z,a,v],i)=>{
    portico.setMatrixAt(i,matrix.makeRotationY(-a).setPosition(x,0,z));
    portico.setColorAt(i,light.setRGB(v,v,v));
  });
  portico.computeBoundingSphere();
  portico.userData.lod={at:275,far:geo(distant)};
  portico.name='Колоннады и портики';
  for(const mesh of [new T.Mesh(geo(main[0]),stoneMaterial),new T.Mesh(geo(main[1]),metalMaterial),portico]){
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
  scene.add(root);
  return {obstacles,exclude:['r11763697']};
}
