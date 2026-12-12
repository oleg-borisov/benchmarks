/*
 * «Світлячок», Дружби Народів, 2-А. Archival street elevations, 1974–75.
 * Plan © OpenStreetMap contributors (ODbL), way 279247051 only.
 * I. Kropyvnytskyi's album spread: see tools/SVITLIACHOK.md for stations,
 * gutter loss, dated evidence and limits. No copied images or photo planes.
 */
(()=>{
  'use strict';
  const face='civicMasonry',worn='civicGrime',tin='metal',oxide='rust';
  const chalk=0xefe9dc,linen=0xe0dacc,putty=0xcabfab,rail=0x847463,steel=0x695c51;
  const base=.096,sill=.291,transom=2.485,head=3.251,roof=3.765,crest=4.314;
  function edge(w,a,end){
    const ang=Math.atan2(a[1]-end[1],end[0]-a[0]),c=Math.cos(ang),s=Math.sin(ang);
    const point=(u,y,v)=>[a[0]+u*c+v*s,y,a[1]-u*s+v*c];
    const inverse=(x,z)=>[(x-a[0])*c-(z-a[1])*s,(x-a[0])*s+(z-a[1])*c];
    const b=w.builder(a[0],a[1],ang),L=Math.hypot(end[0]-a[0],end[1]-a[1]);
    // A separate folded mesh behind the panes. UVs follow the material,
    // not the extent of the glass, and no triangle fills the open diamonds.
    function tri(A,B,C,color){
      const uv=([u,y,v])=>[.127*u+.235*v,.193*y-.506*v];
      w.triangle('terrazzo',point(...A),point(...B),point(...C),uv(A),uv(B),uv(C),color);
    }
    return {b,L,point,inverse,tri};
  }
  function pane(b,u,lo,hi,z,width){
    b.plane(u,(lo+hi)/2,z,width,hi-lo,0xffffff,'vitre');
  }
  function footing(f,i0,i1,n){
    const {b}=f,d=(i1-i0)/n,x=(i0+i1)/2;
    b.box(x,.102,-.162,i1-i0,.353,.331,0x897765,worn);
    for(let i=0;i<n;i++){
      const u=i0+(i+.5)*d;
      b.box(u,.157,.003,d-.018,.224,.066,i%3===0?0xc2b7a4:0xd9cfbd,face);
      b.box(u,.265,.001,d-.011,.041,.163,rail,tin,0,.088);
    }
  }

  // Repeated rows of stepped stars / large lozenges / a narrow fringe.
  // This is a geometric reading of the visible pattern, not a reconstruction
  // of an unknown fabric or a claim that the screens survive.
  function screen(f,x,width,west){
    const {b,tri}=f,gap=west?.235:.166,z=-gap-.089;
    for(const y of [1.525,2.447,3.179])b.box(x,y,z,width,.037,.033,putty,tin);
    function band(u,y,half,h,inner,outline){
      const p=outline.map(([a,c])=>[u+a*half,y+c*h,z+.024*Math.abs(a)+.008*c]);
      const q=outline.map(([a,c])=>[u+a*half*inner,y+c*h*inner,z-.021+.013*Math.abs(a)]);
      for(let k=0;k<p.length;k++){
        const j=(k+1)%p.length;
        tri(p[k],p[j],q[k],k%2?0xe9e0ca:0xf7edd5);
        tri(p[j],q[j],q[k],k%3?0xfef1dc:0xf2e5ce);
      }
    }
    const lozenge=[[1,0],[0,1],[-1,0],[0,-1]];
    const star=[[1,0],[.58,.27],[.63,.65],[.24,.59],[0,1],[-.24,.59],[-.63,.65],
      [-.58,.27],[-1,0],[-.58,-.27],[-.63,-.65],[-.24,-.59],[0,-1],[.24,-.59],[.63,-.65],[.58,-.27]];
    for(const s of [-1,1]){
      const u=x+s*width*.248;
      band(u,2.128,width*.238,.274,.277,lozenge);
      band(u,2.851,width*.244,.283,.299,star);
      band(u,2.851,width*.092,.093,.413,lozenge);
    }
    for(let j=0;j<5;j++){
      const u=x+width*(j-2)/5;
      band(u,1.738,width*.095,.103,.418,lozenge);
      const h=.077+(j%2)*.048;
      tri([u-.048,1.579,z],[u,1.579-h,z+.025],[u+.048,1.579,z],0xf1dfbc);
      for(const y of [2.59,3.093]){
        const mid=x+width*(j-2)/5;
        band(mid,y,.058,.068,.282,lozenge);
      }
    }
  }
  function stile(f,x,west){
    const {b}=f;
    if(west){
      // Narrow concrete fins project past the glass and clear the fascia.
      const u=Math.min(f.L-.084,Math.max(.084,x));
      b.box(u,crest/2-.022,-.093,.165,crest+.044,.485,linen,face);
      b.box(u,crest+.013,-.092,.194,.044,.51,putty,tin);
      b.box(u-.037,.438,.154,.034,.626,.015,0xb7aa95,worn);
      b.box(u-.086,1.811,-.091,.028,3.145,.122,0xbcb19c,face);
    }else{
      b.box(x,1.884,-.074,.095,3.298,.169,chalk,tin);
      b.box(x,1.891,.023,.052,3.294,.037,linen,tin);
    }
    b.box(x,1.783,west?-.127:-.093,west?.244:.137,3.008,.105,putty,tin);
  }
  function glazed(f,x,d,west,door=false){
    const {b}=f,z=west?-.173:-.104;
    for(const y of [sill,transom,head]){
      if(door&&y===sill)continue;
      b.box(x,y,z+.016,d-.043,.089,.111,linen,tin);
      b.box(x,y-.029,z+.059,d-.041,.031,.034,rail,tin);
    }
    pane(b,x,transom+.024,head-.023,z,d-.064);
    if(door)return;
    for(const s of [-1,1])b.box(x+s*(d/2-(west?.115:.076)),1.398,z,.026,2.198,.055,steel,tin);
    pane(b,x,sill+.017,transom-.031,z,d-.063);
    screen(f,x,d-(west?.227:.149),west);
  }

  // A low threshold centred between the fifth and sixth intermediate fins.
  // The door division and the depth of its pocket are estimates.
  function entrance(f,x,width){
    const {b}=f,depth=.423,h=2.259,z=-depth;
    for(const side of [-1,1]){
      const leaf=width/2,u=x+side*leaf/2,t=x+side*.117;
      b.box(x+side*(leaf+.021),1.187,-depth/2,.081,2.304,depth+.092,putty,tin);
      for(const e of [-1,1])b.box(u+e*(leaf/2-.03),base+h/2,z,.06,h,.118,linen,tin);
      for(const [v,a] of [[.147,.294],[.887,.095],[2.207,.103]])
        b.box(u,base+v,z,leaf-.074,a,.126,v<.3?rail:putty,tin);
      pane(b,u,base+.25,base+.845,z,leaf-.111);
      pane(b,u,base+.91,base+2.18,z,leaf-.111);
      b.rod(t,.872,z+.135,t,1.282,z+.135,.019,steel,tin,8);
      for(const y of [.887,1.265])b.rod(t,y,z+.14,t,y,z+.054,.017,rail,tin);
      for(const y of [.371,1.987])b.rod(x+side*(leaf-.021),y,z+.067,
        x+side*(leaf-.021),y+.113,z+.067,.017,0x745a45,oxide);
    }
    b.box(x,.049,-.142,width,.113,.699,0x857a66,worn);
    b.box(x,.098,.125,width,.031,.116,0x9d8b72,tin);
    b.box(x,2.399,-.121,width+.102,.122,.755,putty,tin);
    b.box(x,2.459,.273,width+.162,.058,.071,rail,tin);
  }

  // Lower-case display lettering on separate square supports. Each letter
  // has an extruded edge, red front and brackets. The end logos on the
  // west elevation cannot be read, so only their pale backplates are shown.
  const strokes={
    с:[[[.94,.788],[.802,.923],[.561,.954],[.353,.88],[.225,.728],[.153,.459],
      [.199,.221],[.329,.068],[.571,.029],[.811,.097],[.94,.234]]],
    в:[[[.181,.419],[.295,.715],[.537,.936],[.779,.939],[.878,.814],[.831,.65],
      [.661,.508],[.34,.466],[.633,.501],[.769,.421],[.762,.239],[.599,.078],
      [.369,.026],[.198,.118],[.161,.322],[.181,.419]]],
    і:[[[.424,.71],[.42,.156],[.523,.069],[.693,.068]],[[.489,.958],[.489,.91]]],
    т:[[[.028,.867],[.143,.915],[.171,.755],[.158,.032]],[[.169,.703],[.374,.914],[.521,.783],[.492,.056]],
      [[.52,.715],[.727,.934],[.873,.844],[.876,.159],[.983,.073]]],
    л:[[[.029,.056],[.158,.044],[.275,.231],[.459,.855],[.637,.923],[.736,.84],[.814,.102],[.947,.066]]],
    я:[[[.801,.056],[.839,.884],[.615,.946],[.304,.878],[.171,.718],[.236,.536],[.43,.451],[.813,.414]],
      [[.529,.412],[.322,.112],[.098,.013]]],
    ч:[[[.097,.922],[.118,.559],[.252,.423],[.521,.404],[.801,.547]],[[.827,.939],[.789,.037]]],
    о:[[[.504,.039],[.736,.1],[.877,.302],[.906,.569],[.84,.812],[.697,.936],[.509,.966],
      [.29,.899],[.127,.701],[.088,.399],[.141,.212],[.281,.079],[.504,.039]]],
    к:[[[.18,.922],[.15,.048]],[[.177,.456],[.542,.519],[.802,.872],[.931,.939]],
      [[.491,.511],[.693,.162],[.836,.048],[.961,.067]]]
  };
  function signs(f,west){
    const {b}=f,text='світлячок',pitch=west?1.197:1.168;
    const start=west?f.L*.499-pitch*4:1.818,y=west?crest:roof,z=west?.104:-.381;
    const lo=west?-1:0,hi=west?9:8;
    b.box(start+pitch*4,y+.039,z-.089,pitch*(hi-lo)+.943,.066,.089,steel,oxide);
    for(let j=lo;j<=hi;j++){
      const x=start+j*pitch;
      for(const s of [-1,1]){
        const a=x+s*.173;
        b.box(a,y+.145,z-.086,.034,.342,.071,steel,oxide);
        b.rod(a,y+.363,z-.081,a,y-.011,z-.628,.016,rail,oxide);
      }
      b.box(x,y+.428,z,.674,.69,.072,0x958876,tin);
      b.box(x,y+.428,z+.041,.63,.637,.032,0xf3e7d0,'plain');
      if(!strokes[text[j]])continue;
      for(const line of strokes[text[j]])for(let k=1;k<line.length;k++){
        const [u,v]=line[k-1],[a,c]=line[k];
        const dx=(a-u)*.424,dy=(c-v)*.491,l=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
        const mid=x+(u+a-1)*.212,cy=y+.181+(v+c)*.2455;
        b.box(mid,cy,z+.091,l+.035,.091,.073,0x843d2b,tin,0,0,angle);
        b.box(mid,cy,z+.133,l+.026,.079,.017,0xbc422b,'plain',0,0,angle);
      }
    }
  }

  // The long south side has six patterned bays. To their right, the
  // transom continues across six pairs of opaque, warm-coloured panels.
  function south(f){
    const {b,L}=f,d=L/12;
    footing(f,0,L,12);
    for(let i=0;i<=12;i++){
      stile(f,d*i,false);
      if(i===12)break;
      const x=(i+.5)*d;
      if(i<6)glazed(f,x,d,false);
      else{
        b.box(x,1.381,-.154,d-.084,2.235,.227,0x8e7c6c,worn);
        for(const s of [-1,1])b.box(x+s*d*.25,1.391,-.023,d/2-.047,2.141,.063,
          [0xc9afa1,0xd4bbaa,0xcab2a4,0xd8bdab][(i+s)%4],face);
        b.box(x,1.382,.015,.039,2.186,.066,linen,tin);
        pane(b,x,transom+.009,head-.012,-.103,d-.069);
        for(const y of [transom,head])b.box(x,y,-.089,d-.059,.076,.129,linen,tin);
      }
      b.box(x,3.413,-.146,d-.011,.284,.121,0x645646,worn);
      b.box(x,3.643,-.109,d-.012,.191,.348,0xa76445,oxide);
    }
    b.box(L/2,3.541,-.041,L+.09,.052,.25,steel,tin);
    signs(f,false);
  }
  function west(f){
    const {b,L}=f,d=L/11;
    footing(f,0,5*d,5);
    footing(f,6*d,L,5);
    for(let i=0;i<=11;i++){
      stile(f,d*i,true);
      if(i===11)break;
      const x=(i+.5)*d;
      glazed(f,x,d,true,i===5);
      if(i===5)entrance(f,x,d-.237);
      b.box(x,3.614,-.208,d-.129,.756,.186,
        i===5?0x716054:i%3===0?0xb7afa4:0xb1a89e,worn);
      b.box(x,4.117,-.194,d-.118,.372,.189,0xe4d8c6,face);
      b.box(x,crest-.017,-.181,d-.093,.075,.299,0x8d7a67,tin);
    }
    signs(f,true);
  }

  // Diagram I-16 confirms double service leaves to the left of the tall
  // portion. The next, lower structure is NOT part of this mapped ring.
  function service(f,east){
    const {b,L}=f,a=.112*L,end=.334*L,dh=2.343,x=(a+end)/2;
    function panels(lo,hi,base,n){
      const d=(hi-lo)/n;
      b.box((lo+hi)/2,(base+roof)/2,-.223,hi-lo,roof-base,.398,0x8b7b6a,worn);
      for(let i=0;i<n;i++){
        const u=lo+d*(i+.5);
        b.box(u,(base+roof)/2,-.009,d-.017,roof-base-.014,.055,
          i%3?0xd4c9b9:0xe1d6c6,face);
        if(i%3===1)b.box(u-.178,roof-.363,.021,.062,.676,.012,0xa59884,worn);
      }
    }
    if(!east){footing(f,0,L,12);panels(0,L,sill,8);return}
    footing(f,0,a,1);footing(f,end,L,6);
    panels(0,a,sill,1);panels(end,L,sill,6);panels(a,end,dh,2);
    for(const s of [-1,1]){
      const u=x+s*(end-a)/4;
      b.box(u,dh/2,-.21,(end-a)/2-.015,dh,.209,0x827361,tin);
      b.box(u,dh/2,-.082,(end-a)/2-.161,dh-.254,.051,0x807961,tin);
      for(const y of [.238,1.111,2.146])b.box(u,y,-.042,(end-a)/2-.157,.074,.071,steel,tin);
      const post=x+s*((end-a)/2-.037);
      b.box(post,dh/2,-.045,.076,dh,.168,rail,oxide);
      b.rod(x+s*.128,.973,-.051,x+s*.128,1.236,-.051,.023,steel,oxide);
    }
    b.box(x,dh-.011,-.023,end-a+.091,.094,.211,rail,tin);
  }

  // Leave the two glazing lines mutually visible through the corner.
  // Secondary surfaces exist only to supply depth behind the openings.
  function envelope(f,D){
    const {b,L}=f;
    b.box(L/2,roof-.104,-D/2,L-.176,.13,D-.157,0x978774,'shopSoffit');
    b.box((L+5.357)/2,1.909,-4.731,L-5.357,3.655,.194,0x786952,worn);
    b.box(5.429,1.909,-(D+4.661)/2,.193,3.65,D-4.661,0x857563,worn);
    for(let i=0;i<3;i++){
      const z=-(i+.845)*4.283;
      b.box(3.802,1.886,z,.34,3.661,.339,0x9e8c73,face);
      b.box(3.802,3.478,z,.37,.398,4.991,0x8d7d69,face);
    }
    for(const u of [8.244,13.314,17.432]){
      b.box(u,1.88,-3.493,.289,3.655,.331,0xa0907d,face);
      b.box(u,3.479,-2.324,.296,.278,4.485,0x887a6a,worn);
    }
  }
  // Narrow paved strip and wider forecourt seen in the spread. Stop at
  // the shop: the old paths across the lawn are not surveyed street axes.
  function apron(w,f,D){
    const {b,L,point}=f;
    const ring=[[-4.612,-D],[.03,-D],[.03,.007],[L,.007],[L,1.826],
      [-.641,1.826],[-2.562,2.731],[-4.612,2.731]].map(([u,v])=>{
        const [x,,z]=point(u,0,v);return [x,z];
      });
    // Activate after planting. The seed used by the rest of the town
    // must not change because this local strip replaces soil.
    w.svitliachokApron=w.field.register(ring,'soil');
    w.parcel(ring,.038,'paving',0xd6cfc0,3.98);
    const n=19,d=L/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*d;
      b.box(u,.034,1.834,d-.013,.117,.127,i%4?0xaaa090:0x958a79,worn);
      b.box(u,.089,1.826,d-.021,.019,.106,0xc0b29e,face);
    }
    for(let j=0;j<14;j++){
      if(j>=5&&j<=7)continue;
      b.box(-4.605,.03,2.676-(j+.5)*1.393,.136,.112,1.369,j%2?0xa19788:0xafa38d,worn);
    }
  }

  function cap(f){
    const {b,L}=f,n=Math.ceil(L/1.82);
    b.box(L/2,roof-.037,-.101,L+.035,.086,.36,rail,tin);
    b.box(L/2,roof+.052,-.066,L+.105,.056,.442,putty,tin);
    for(let i=0;i<=n;i+=2)b.box(i*L/n,roof+.085,-.067,.023,.016,.445,rail,oxide);
    b.plane(L/2,.044,.426,L,.841,0x4a3e34,'contact',0,-Math.PI/2);
  }

  window.nearSvitliachokGlass=(x,z)=>Math.hypot(x-607.34,z-465.70)<33;
  window.buildSvitliachok=(w,a)=>{
    if(a.id!=='w279247051')return false;
    const p=a.points,sides=p.map((q,i)=>edge(w,q,p[(i+1)%p.length]));
    const [main,east,north,entrance]=sides;
    w.field.register(p,'wall',a.holes);
    w.parcel(p,base,'road',0x776b5a,3.8,a.holes);
    w.parcel(p,roof-.022,'road',0x615349,4.7,a.holes);
    envelope(main,entrance.L);
    apron(w,main,entrance.L);
    for(const f of sides)cap(f);
    south(main);west(entrance);
    service(east,true);service(north,false);
    return true;
  };
})();
