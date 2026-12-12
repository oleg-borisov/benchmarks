/*
 * Кінотеатр «Прометей». Original 3D interpretation, no photographic decals.
 * Footprint: © OpenStreetMap contributors w84141486, ODbL 1.0.
 * https://www.openstreetmap.org/copyright — sources and unknowns: tools/PROMETEY.md
 */
(() => {
  'use strict';
  const ochre=0xc9976b, metal=0x594a40, iron=0x844c32, tiles=0xc18978;
  const rear=0x897d6a, dark=0x32322b, chalk=0xd6c9b0;
  // Both letter heights, the gap between words and the worn sign channel
  // are read from the archive view. The casing and braces remain visible
  // from the rear and from underneath.
  const strokes={
    'К':'0009 690460', 'І':'3930 2050 2959', 'Н':'0009 6069 0565',
    'О':'0119596861501001', 'Т':'0969 3930', 'Е':'69090060 0555',
    'А':'003960 1454', 'Р':'00095968655404', 'П':'00096960',
    'М':'0009346960', 'Й':'09006960'
  };
  function lettering(b,text,x,y,z,width,height){
    const dx=width/text.length;
    b.box(x,y-.126,z-.09,width+.826,.187,.178,0x956435,'rust');
    for(let i=0;i<text.length;i++) {
      const px=x+(i+.154)*dx-width/2, py=y+.021*Math.sin(i*17);
      function stroke(a,h,u,v){
        const lx=px+(a+u)/12*dx*.678, ly=py+(h+v)/18*height;
        const w=(u-a)/6*dx*.678, d=(v-h)/9*height;
        const rz=Math.atan2(d,w);
        b.box(lx,ly,z,Math.hypot(w,d)+.04,height*.138,.145,0xa0593b,'rust',0,0,rz);
        b.box(lx,ly,z+.078,Math.hypot(w,d)+.033,height*.078,.025,0x754128,'metal',0,0,rz);
      }
      for(const path of strokes[text[i]].split(' ')){
        for(let k=2;k<path.length;k+=2) stroke(+path[k-2],+path[k-1],+path[k],+path[k+1]);
      }
      if(text[i]==='Й'){stroke(1,11,3,10);stroke(3,10,5,11)}
      b.rod(px+.27,y-.18,z-.06,px+.27,y+.15,z-.06,.032,metal,'rust');
      if(i%2===0)b.rod(px+.32,y-.39,z-.93,px+.32,y+height*.74,z-.09,.029,metal,'rust');
    }
  }

  // Sculpted end wall. The shell, relief and its colour bands are not a flat
  // reproduction of the mural: every vertex has depth. Proportions and the
  // simplified tessera motifs are a visual interpretation of the corner view.
  function relief(w,b,point){
    const T=THREE;
    if(!w.materials.cinemaCeramic) {
      const mat=w.materials.cinemaCeramic=new T.MeshStandardMaterial({
        vertexColors:true, side:T.DoubleSide, roughness:.74, map:w.materials.terrazzo.map,
        normalMap:w.materials.terrazzo.normalMap, normalScale:new T.Vector2(.29,.29)
      });
      mat.customProgramCacheKey=()=> 'cinema-ceramic-v1';
      mat.onBeforeCompile=shader=>{
        shader.uniforms.pKnock={value:w.materials.civicGrime.map};
        shader.fragmentShader='uniform sampler2D pKnock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 worn=texture2D(map,vMapUv).rgb;
          float shade=dot(worn,vec3(.30,.57,.13));
          vec2 tc=vMapUv*41.;
          vec2 aa=fwidth(tc);
          vec2 edge=abs(fract(tc)-.5);
          float seam=smoothstep(.403,.498,max(edge.x,edge.y))*
                     (1.-smoothstep(.17,.61,max(aa.x,aa.y)));
          vec3 speckle=texture2D(pKnock,vMapUv*vec2(1.05,1.43)).rgb;
          float water=texture2D(pKnock,vMapUv*vec2(2.568,.174)).g;
          float mottled=.62+.46*smoothstep(.04,.18,speckle.g+.19*water);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.31,.234),.113);
          diffuseColor.rgb*=clamp(.57+shade*1.31,.64,1.30)*(1.-.44*seam)*mottled;
        `);
      };
    }
    const cx=-6.66,cy=3.76;
    // u increases toward the front corner; q is distance from the left wall.
    const pos=(u,v,q)=>[-.063-q,cy+v,cx+u];
    function tri(a,b,c,colour){
      const uv=([x,y,z])=>[(z-x*.38)*.631,y*.675];
      w.triangle('cinemaCeramic',point(...a),point(...b),point(...c),uv(a),uv(b),uv(c),colour);
    }
    function quad(a,b,c,d,colour){tri(a,b,c,colour);tri(a,c,d,colour)}
    function circle(phi,r,q,xscale=1){
      return pos(Math.cos(phi)*r*xscale,Math.sin(phi)*r,q);
    }
    function ring(r0,r1,q0,q1,col,n=80,a=0,d=2*Math.PI,xscale=1){
      for(let k=0;k<n;k++){
        const s=a+(d-a)*k/n,t=a+(d-a)*(k+1)/n;
        quad(circle(s,r0,q0,xscale),circle(s,r1,q1,xscale),
          circle(t,r1,q1,xscale),circle(t,r0,q0,xscale),Array.isArray(col)?col[k%col.length]:col);
      }
    }
    b.box(.013,cy,cx,.207,5.97,12.79,0x995f48,'civicMasonry');
    const rust=[0xb76140,0xb97758,0xb56545,0x944f35];
    const blue=[0x436980,0x365466,0x406984,0x3d576e];
    for(const d of [-1,1]){
      // Eight receding, concave bays in each flank of the relief.
      for(let k=0;k<4;k++){
        const y=k*1.468-2.866;
        const corner=(u,v)=>{
          const lobe=Math.sin(Math.PI*v);
          return pos(d*(4.137+u*2.013+.13*lobe),y+v*1.438,
            .143+.311*(1-lobe)*(1-u*.48)+.067*Math.cos(u*2*Math.PI));
        };
        for(let j=0;j<14;j++)for(let m=0;m<8;m++){
          const a=m/8,c=(m+1)/8,p=j/14,q=(j+1)/14;
          const col=j===0||j===13?0x834b36:m===7?blue[k]:j>3&&j<10?0xd4c3a9:0xab684b;
          quad(corner(a,p),corner(c,p),corner(c,q),corner(a,q),col);
        }
      }
      for(let j=0;j<4;j++) {
        const a=d===1?-.762:Math.PI-.762,t=a+1.524;
        ring(2.79+j*.256,3.048+j*.256,.142+j*.029,.198+j*.041,
          [0xb57451,0xd7cbb0,0x9a543b,0x6a7280][j],38,a,t,1.245);
      }
      for(let j=0;j<4;j++){
        const u=(j-1.5)*.24;
        b.box(-.398,cy+d*2.105,cx+u,.268,1.621,.221,blue[j],'civicMasonry');
      }
    }
    ring(.001,.268,.557,.515,blue,56);
    ring(.268,.49,.515,.475,[0x777d70,0x7d8f85],64);
    ring(.49,1.246,.475,.363,[0xc9603b,0xd7c6a5,0xb95031,0xb7aa86],96);
    ring(1.246,1.38,.363,.245,0x8c4936,84);
    ring(1.38,1.672,.245,.111,rust,84);
    for(let i=0;i<16;i++){
      const lo=(i+.05)*Math.PI/8,hi=(i+.96)*Math.PI/8;
      ring(1.544,1.947,.218,.348,rust[i%4],8,lo,hi,1.07);
      ring(1.947,2.214,.348,.067,0x824934,8,lo,hi,1.07);
    }
    for(const s of [-1,1]){
      const a=s===1?-1.28:Math.PI-1.28;
      ring(2.019,2.33,.102,.254,0xd7c9b6,48,a,a+2.56,1.15);
      ring(2.33,2.677,.254,.265,s===1?blue:rust,48,a,a+2.56,1.15);
      ring(2.677,2.867,.265,.133,0xd9c8ac,48,a,a+2.56,1.15);
    }
    b.block(-.201,cx,.732,12.79);
  }

  window.buildPrometey=function(w,a){
    // CAD axes in metres: x along the 37.88 m mapped plaza edge; negative
    // z into the foyer. Do not orient the sign towards the longest side wall.
    const origin=a.points[1], end=a.points[2];
    const yaw=Math.atan2(origin[1]-end[1],end[0]-origin[0]);
    const b=w.builder(...origin,yaw), c=Math.cos(yaw), s=Math.sin(yaw);
    const point=(x,y,z)=>[origin[0]+x*c+z*s,y,origin[1]-x*s+z*c];
    let seed=41486;
    const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(arr.length*r())];
    const width=37.883, floor=.903, front=7.186, bay=(width-front-.346)/5;
    const roof=6.922, high=10.964;
    w.field.register(a.points,'wall',a.holes);
    w.parcel(a.points,floor-.031,'paving',0xc3b7a3,3.41,a.holes);

    // High auditorium, central projection box, rear stair and low side return
    // are separate volumes. Exact plan kinks are retained in the collision map.
    b.box(16.74,5.449,-25.114,18.26,10.898,30.18,0xd1b391,'tile');
    b.box(16.74,7.764,-7.254,18.26,6.268,5.438,0xd1b391,'tile');
    for(const x of [7.782,25.701]){
      b.box(x,2.822,-7.274,.323,4.217,5.598,0x6d6053,'civicGrime');
    }
    for(const x of [9.44,12.063,16.523,20.54,24.73,29.609,33.922]){
      b.box(x,2.417,-8.179,1.43,2.984,.248,0x241e1b,'dark');
      b.box(x+.695,2.443,-8.013,.129,2.99,.186,0x604e41,'wood');
      b.box(x,3.98,-8.007,1.59,.138,.211,0x9c8b7b,'wood');
      if(x<18)b.box(x-.316,2.422,-7.741,.843,2.88,.124,0x593e30,'wood',.983);
      b.box(x+1.414,2.91,-6.848,.322,4.153,.372,0x6a635b,'civicMasonry');
    }
    b.box(17.372,1.492,-5.921,3.271,1.134,.677,0x6e5138,'wood');
    b.box(17.372,2.099,-5.921,3.446,.088,.805,0x828075,'civicMasonry');
    b.box(16.74,high,-22.37,18.47,.172,35.83,0x635748,'metal');
    b.box(16.74,high+.122,-4.58,18.62,.159,.299,0x8d6650,'rust');
    b.box(16.74,high+.305,-4.78,18.81,.069,.154,metal,'rust');
    b.box(17.214,11.551,-32.83,5.83,1.121,5.731,0xb9a584,'civicMasonry');
    b.box(17.214,12.172,-32.83,6.193,.179,5.922,metal,'metal');
    b.box(4.034,2.387,-22.22,7.36,4.774,17.42,0xba9e80,'civicMasonry');
    b.box(4.034,4.852,-22.22,7.61,.156,17.53,0x584d41,'metal');
    b.box(31.87,3.326,-11.95,12.011,6.652,5.25,0xbcaa94,'civicMasonry');
    b.box(37.652,3.335,-6.943,.452,6.67,13.844,0x927966,'shopBrick');
    b.box(18.943,.424,-7.274,width,.848,14.54,0x815e47,'shopBrick');
    b.box(18.943,6.809,-7.274,width+.042,.236,14.59,0x6e5f4b,'metal');
    b.box(18.943,6.966,-7.274,width+.18,.089,14.72,metal,'metal');
    b.box(3.606,3.449,-6.913,7.212,6.868,13.752,0xc3a88a,'shopBrick');
    b.box(18.943,5.941,-.39,width,1.842,.716,0xcdbb93,'shopBrick');
    b.box(21.987,5.123,-2.61,30.73,.246,5.24,0xb2a28a,'shopSoffit');
    b.box(21.987,5.81,-4.57,30.73,1.735,.378,0x64594e,'civicGrime');
    relief(w,b,point);

    // Exposed brick behind missing rose cladding. Each tile has a joint and
    // thickness, no flat reproduction of the archival entrance.
    const rose=[0xc08c79,0xd39a82,0xdaaa95,0xc99682,0xbc8472];
    const amber=[0xdec289,0xc9a676,0xd4ad76,0xe4c995];
    const green=[0x3f5844,0x3c5143,0x496453,0x354736];
    for(let col=0;col<156;col++) {
      const x=(col+.5)*width/156;
      for(let row=0;row<23;row++){
        const y=floor+(row+.5)*.256;
        if(y<5.077&&x>front)continue;
        if(y>6.04 && (x<2.8+.41*r()||x>31.8&&x<34.27))continue;
        if(r()<.022 || (x<1.53&&y<1.39))continue;
        const brass=y<5.146&&x>front-.818;
        b.box(x,y,.067+r()*.006,.234,.248,.076,brass?pick(amber):pick(rose),'civicMasonry');
      }
    }
    b.box(18.946,6.886,.084,width+.16,.094,.267,0x957452,'rust');
    for(let i=0;i<5;i++){
      const left=front+i*bay,mid=left+bay*.5;
      const pillar=left+bay-.189;
      b.box(pillar,3.957,-.11,.694,6.201,.75,0x8f775c,'shopBrick');
      b.box(pillar,7.074,-.134,.779,.124,.824,0x856548,'metal');
      b.box(pillar,3.952,.302,.155,6.108,.114,0x403730,'civicMasonry');
      b.box(pillar+.241,3.941,.283,.302,6.128,.061,0x675441,'civicMasonry');
      b.box(pillar-.027,3.003,-1.272,.499,4.152,2.219,0x938264,'shopBrick');
      b.box(mid,4.946,-.009,bay-.38,.284,.212,0xd9b78c,'civicMasonry');
      b.box(mid,4.864,-2.022,1.369,.08,.28,metal,'rust');
      b.box(mid,4.823,-2.035,1.196,.026,.148,0xb7ac94,'metal');
      b.box(mid,2.91,-8.544,bay,4.312,.48,0x494138,'civicGrime');
      b.box(mid,4.883,-6.583,bay,.374,4.229,0x5c5143,'shopSoffit');
      b.box(mid,1.268,-8.284,bay,.738,.099,0x4d483e,'wood');
      b.plane(pillar,.888,-.32,2.404,2.22,0x624d38,'contact',0,-Math.PI/2);
      for(let j=0;j<16;j++){
        const py=floor+(j+.5)*.256;
        if(r()>.052)b.box(pillar-.34,py,.204,.221,.246,.105,pick(amber),'civicMasonry');
        if(r()>.134)b.box(pillar-.423,py,-.281,.049,.245,.774,pick(amber),'civicMasonry');
      }
      // Alternating entrance pairs and green-tiled returns.
      const backing=i===2||i===4;
      for(let j=0;j<4;j++){
        const w0=(bay-.55)/4, px=left+.045+(j+.5)*w0;
        b.box(px-w0/2,2.819,-3.636,.094,3.818,.146,0x533c2a,'wood');
        b.box(px,3.375,-3.621,w0,.11,.132,0x735440,'wood');
        if(r()>.4)b.plane(px,4.072,-3.639,w0-.098,1.243,0xffffff,'vitre');
        if(backing || (j===0 && i!==1)){
          b.box(px,2.772,-3.696,w0-.034,3.738,.194,0xae8d66,'shopBrick');
          for(let k=0;k<5;k++)for(let l=0;l<5;l++){
            if(l===4&&r()<.36)continue;
            b.box(px-w0*.5+(k+.5)*w0/5,1.037+l*.264,-3.581,w0/5-.008,.257,.059,pick(green),'civicMasonry');
          }
          continue;
        }
        const ang= (i===0&&j===2||i===3&&j===1)?.977:0;
        const cx=px+(Math.cos(ang)-1)*w0*.5, z=-3.617-Math.sin(ang)*w0*.5;
        for(const sign of [-1,1]) {
          b.box(cx,2.126+sign*1.136,z,w0-.089,.117,.127,0x64472f,'wood',ang);
          b.box(cx+sign*(w0/2-.081)*Math.cos(ang),2.126,z-sign*(w0/2-.081)*Math.sin(ang),.075,2.31,.102,0x734e38,'wood',ang);
        }
        if((i+j)%3===1)b.plane(cx,2.124,z,w0-.231,2.153,0xffffff,'vitre',ang);
        b.box(cx+.39*Math.cos(ang),2.11,z-.39*Math.sin(ang)+.104,.044,.39,.057,0x9b8763,'metal',ang);
      }
      for(let j=0;j<18;j++){
        const w0=.047+r()**3*.292;
        b.box(left+.4+r()*(bay-.93),.902,-.1-r()*3.43,w0,.028+r()*.053,.71*w0,
          pick([0xbb9a75,0x97795d,0x736855]),'civicMasonry',Math.PI*r(),r()*.22,r()*.31);
      }
    }
    // Steps, detached nosings and litter. The last riser stops at the plaza;
    // the blocked landing does not pretend that the foyer is explorable.
    for(let i=0;i<6;i++) {
      const y=floor*(6-i)/6, z=.18+i*.337;
      b.box(21.95,y*.5,z,31.44,y,.343,0xb19c80,'civicGrime');
      for(let j=0;j<16;j++) {
        const x=6.23+(j+.5)*1.965;
        b.box(x,y+.008,z,1.946,.042,.361,0xc0ad95,'civicMasonry',0,0,(r()-.5)*.013);
        if(r()<.196)b.box(x+.26,y+.054,z,.177,.051,.116,0x866f59,'civicMasonry',r(),0,.174);
      }
    }
    b.block(21.95,1.013,31.44,2.034);
    // Staggered left return and small upper slit windows visible in the
    // historical side elevation. The rear remains less certain.
    for(let j=0;j<5;j++){
      const z=-15.419-j*3.114;
      b.box(.293,3.28,z,.142,1.631,1.431,0x353934,'dark');
      b.box(.191,3.25,z,.098,1.67,.074,metal,'wood');
      b.box(.177,2.417,z,.32,.073,1.613,0x998b72,'metal');
      if(j%2)b.plane(.209,3.265,z,1.389,1.552,0xffffff,'vitre',-Math.PI/2);
    }
    for(let j=0;j<7;j++){
      const z=-14.365-j*3.137;
      b.box(7.573,8.224,z,.138,.549,1.737,0x3b342e,'dark');
      b.box(7.472,7.917,z,.307,.061,1.869,0x8c7967,'metal');
    }
    for(const x of [7.871,13.31,20.837,25.476]){
      b.box(x,5.267,-40.285,.268,10.53,.263,0xdac6a8,'civicMasonry');
      b.rod(x+.163,.186,-40.467,x+.163,10.866,-40.467,.061,metal,'rust');
    }
    // Volunteer stems have grown through the split leading edge of the
    // terrace. Keeping their roots inside the blocked tread avoids new traps.
    for(const [x,h,lean] of [[6.99,5.96,.29],[13.187,7.861,-.56],[13.452,6.686,.62],[24.928,7.18,.27],[29.015,4.733,.87]]){
      const offset=1.011+r()*.753, y=.903-.15*Math.floor(offset/.337);
      let u=x,v=y,z=offset;
      for(let j=0;j<10;j++){
        const w=x+lean*(j+1)/10+(r()-.5)*.11,t=v+h*.1,p=z+(r()-.4)*.16;
        b.rod(u,v,z,w,t,p,.051-.0038*j,j%4?0xb7ad9b:0x958477,'wood',6);
        if(j>=3){
          const sig=j%2?1:-1;
          const dx=w+sig*(.322+r()*.437),dy=t+.31+r()*.55,dz=p+(r()-.43)*.812;
          b.rod(w,t,p,dx,dy,dz,.015,0x695341,'wood',6);
          for(let k=0;k<3;k++){
            const cx=dx+sig*(r()-.316)*.79,cy=dy+.26+r()*.47,cz=dz+(r()-.5)*.736;
            b.rod(dx,dy,dz,cx,cy,cz,.007,0x695341,'wood',6);
            if(r()>.55)b.rod(cx,cy,cz,cx+.216,cy+.357,cz+.211,.005,0x64503b,'wood',6);
          }
        }
        u=w;v=t;z=p;
      }
    }
    lettering(b,'КІНОТЕАТР',12.364,11.341,-4.429,6.733,.694);
    lettering(b,'ПРОМЕТЕЙ',20.88,11.331,-4.429,7.638,1.103);
    b.rod(8.884,11.056,-5.514,8.884,12.865,-5.514,.045,metal,'rust');
    b.rod(8.682,12.854,-5.514,9.083,12.854,-5.514,.034,metal,'rust');
  };
})();
