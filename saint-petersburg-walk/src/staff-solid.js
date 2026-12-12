import { glazing, renderFinish } from './citySurface.js'

// General Staff, Palace Square. Hand-modelled ornament and cut-through window
// surrounds, not UV projections of a photograph. See STAFF-SOLID.md for sources.
// Metres; the relief is read along +Z and attached to masonry at Z=0.
const tau=2*Math.PI, {sin,cos}=Math
const plaster=0xe5bc7b, warm=0xe9c687, ivory=0xf5edda, shadow=0xb3a38c
const bronze=0x77734e, verdigris=0x616448, edge=0x9c9367, recess=0x373a2a
const sides=[-1,1]
const ellipse=(n=16)=>Array.from({length:n},(_,i)=>[cos(tau*i/n),sin(tau*i/n)])

// Each successive bevel is a loop in a local sculpting frame. Retain the
// returns and back surfaces: the castings can be seen from below and behind.
function relief(f,P,outline,sections,cap=bronze) {
  const ring=([s,z])=>outline.map(([x,y])=>P(x*s,y*s,z))
  const levels=sections.map(ring), last=levels.at(-1), first=levels[0]
  const front=P(0,0,sections.at(-1)[1]), rear=P(0,0,sections[0][1])
  for(let i=0;i<outline.length;i++) {
    const j=(i+1)%outline.length
    for(let k=1;k<levels.length;k++) {
      const a=levels[k-1], b=levels[k]
      f.quad([a[i],a[j],b[j],b[i]],sections[k][2],'metal')
    }
    f.quad([front,last[i],last[j]],cap,'metal')
    f.quad([rear,first[j],first[i]],recess,'metal')
  }
}

// A raised, keeled leaf, not a painted line. The four ridge facets catch
// light from opposite sides, even on a monochrome inspection material.
function leaf(f,p,q,width,lift,col=bronze) {
  const u=q[0]-p[0], v=q[1]-p[1], w=width/(Math.hypot(u,v)||1)
  const c=p.map((t,i)=>t*.51+q[i]*.49)
  const mid=[c[0],c[1],c[2]+lift], left=[c[0]-v*w,c[1]+u*w,c[2]], right=[c[0]+v*w,c[1]-u*w,c[2]]
  for(const [a,b] of [[p,right],[right,q],[q,left],[left,p]]) f.quad([a,b,mid],col,'metal',undefined,[.62,.76,1.1])
  f.quad([p,left,q,right],verdigris,'metal')
}

function flower(f,[x,y,z],r,n=8){
  f.ball(x,y,z,r,r,.48*r,verdigris,'metal',8)
  const p=(a,t,d)=>[x+r*cos(a)*t,y+r*sin(a)*t,z+r*d]
  for(let j=0;j<n;j++){
    const a=tau*j/n
    leaf(f,p(a,.13,.43),p(a,1,.20),r*.23,r*.32,edge)
  }
  f.ball(x,y,z+.59*r,.32*r,.32*r,.29*r,bronze,'metal',7)
}

const lower=[[-.59,-1],[.55,-1],[1,-.60],[.96,.55],[.55,1],[-.65,1],[-1,.55],[-.98,-.53]]
const upper=[[-.64,-1],[.57,-1],[1,-.38],[.91,.54],[.43,1],[-.65,.94],[-1,.16]]
const bands=[[.94,-.106],[1,-.061,verdigris],[1,-.017,bronze],[.964,.009,edge],
  [.83,.009,bronze],[.805,-.004,verdigris],[.78,.013,edge],[.744,-.005,verdigris]]
const simplified=[[.98,-.096],[1,.0,bronze],[.82,.012,edge]]

// Tilted, independently profiled cartouches. Their curvature varies in both
// directions; the paired raised oak sprigs follow the same surface.
function cartouche(f,x,y,z,w,h,angle,outline,detail) {
  const P=(u,v,d=0)=>[x+w*u*cos(angle)-h*v*sin(angle),y+w*u*sin(angle)+h*v*cos(angle),
    z+d-.094*u*u-.052*v*v-Math.sign(x)*u*.046]
  relief(f,P,outline,detail?bands:simplified)
  if(!detail) {
    f.ball(...P(0,0,.01),w*.36,w*.36,.08,edge,'metal',5)
    return
  }
  for(let i=0;i<outline.length;i++){
    const a=outline[i], b=outline[(i+1)%outline.length]
    const n=Math.max(2,Math.round(Math.hypot((a[0]-b[0])*w,(a[1]-b[1])*h)/.084))
    const pt=(t,s)=>P(s*(a[0]+(b[0]-a[0])*t),s*(a[1]+(b[1]-a[1])*t),.014)
    for(let j=0;j<n;j++)leaf(f,pt(j/n,.84),pt((j+1.15)/n,.95),.019,.015,j%2?edge:bronze)
    f.ball(...pt(0,.886),.032,.032,.024,edge,'metal',6)
  }
  const short=outline===upper
  flower(f,P(0,0,.027),w*(short?.44:.33))
  if(short){
    const R=(u,v,d)=>P(.50*u,.50*w/h*v,.017+d)
    relief(f,R,ellipse(18),[[1,-.025],[1,.025,verdigris],[.88,.059,edge],[.78,.02,bronze]],verdigris)
  }
  for(const s of sides){
    const start=short?.30:.12
    leaf(f,P(0,s*start,.015),P(0,s*.735,.012),w*.18,.070,edge)
    for(const k of sides)for(let j=0;j<(short?4:8);j++){
      const v=j*(short?.067:.072), d=short?.007:.018
      const a=P(.045*k,s*(start+v),.034)
      const b=P(k*(.49-.26*v),s*(start+v+.14),d)
      leaf(f,a,b,.033,.036,j%3?bronze:edge)
    }
  }
}

function lion(f,y,z,detail) {
  f.ball(0,y,z,.239,.236,.127,verdigris,'metal',detail?14:7)
  if(!detail)return
  for(let j=0;j<20;j++){
    const a=j*tau/20
    leaf(f,[.13*cos(a),y+.14*sin(a),z+.08],[.265*cos(a+.14),y+.264*sin(a+.14),z+.032],.045,.051)
  }
  f.ball(0,y+.021,z+.074,.166,.163,.105,bronze,'metal',10)
  for(const s of sides){
    f.ball(.081*s,y+.048,z+.162,.043,.023,.023,verdigris)
    f.ball(.077*s,y+.042,z+.176,.026,.018,.014,bronze)
    f.bar([.02*s,y+.087,z+.169],[.128*s,y+.083,z+.142],.035,bronze,'metal',.019)
    f.ball(.117*s,y-.001,z+.133,.058,.081,.052,bronze)
    f.ball(.05*s,y-.047,z+.181,.064,.053,.044,edge)
  }
  f.ball(0,y+.008,z+.192,.049,.072,.041,bronze)
  f.ball(0,y-.029,z+.219,.044,.025,.02,recess)
  f.ball(0,y-.102,z+.139,.081,.038,.06,bronze)
}

// Local Y=0 is the bronze sill, below the paired foliate cartouches.
// The low-detail version is still volumetric. It omits surface chasing.
function casting(f,detail,niche=false) {
  const n=detail?20:9
  const reliefDisk=(x,y,z,w,h)=> {
    const P=(u,v,d)=>[x+w*u,y+h*v,z+d]
    relief(f,P,ellipse(n),detail?bands:simplified,verdigris)
    if(detail)for(let j=0;j<n;j++){
      const a=tau*j/n
      leaf(f,P(.18*cos(a),.18*sin(a),.007),P(.76*cos(a),.76*sin(a),.007),.073,.047)
    }
  }
  // The discs behind the projecting panels leave narrow, visible gaps.
  for(const s of sides){
    reliefDisk(.56*s,1.015,.335,.536,1.01)
    reliefDisk(.76*s,2.44,.276,.406,.608)
    f.bar([.12*s,2.30,.238],[s*.89,4.19,.164],.049,verdigris,'metal',.033)
    f.bar([.89*s,4.19,.164],[1.04*s,4.48,.142],.089,bronze,'metal',.007,5)
    f.bar([.22*s,2.61,.173],[s*.54,4.27,.147],.036,bronze)
    f.bar([.54*s,4.27,.147],[.60*s,4.54,.12],.072,edge,'metal',.008,5)
    f.ball(1.05*s,2.79,.294,.127,.186,.095,bronze)
    if(detail) {
      for(let j=0;j<8;j++)
        leaf(f,[s*.98,2.91-j*.033,.37],[s*(1.16+j*.016),2.99-j*.095,.33],.042,.045,edge)
      flower(f,[s*1.058,2.994,.329],.10,6)
    }
  }
  // Turned central body and galleries behind the four openwork plaques.
  const body=[[0,.18],[.16,.22],[.26,.19],[.32,.27],[.56,.29],[1.79,.36],[1.95,.49],
    [2.11,.48],[2.25,.36],[2.48,.332],[2.71,.41],[2.97,.50],[3.27,.49],[3.47,.59],[3.55,.47],[3.63,.18]]
  for(let j=1;j<body.length;j++){
    const [y0,r0]=body[j-1], [y1,r1]=body[j]
    f.cyl(0,y0,.245,r0,y1-y0,j%4?verdigris:bronze,r1,n,'metal',true)
  }
  if(detail){
    for(let i=0;i<14;i++){
      const y=.32+i*.122
      f.cyl(0,y,.251,.276+i*.009,.046,bronze,.291+i*.009,14,'metal',true)
    }
    for(let j=-5;j<=5;j++){
      const t=j*.227
      f.ball(.52*sin(t),2.073,.24+.52*cos(t),.049,.087,.033,bronze,'metal',6)
    }
    for(const y of [2.34,2.60,2.93,3.38]) {
      const z=y<2.8?.64:.748
      flower(f,[0,y,z],.085,6)
      for(const s of sides)for(let k=0;k<4;k++)
        leaf(f,[0,y,z],[s*(.195-k*.021),y+.126-k*.075,z-.047],.032,.045,edge)
    }
  }
  for(const s of sides) {
    cartouche(f,.532*s,1.025,.787,.435,1.015,.144*s,lower,detail)
    cartouche(f,.585*s,3.228,.866,.361,.784,-.212*s,upper,detail)
  }
  // Deep open visor, rolled rim and fan. The inside has its own dark
  // surface; the scalloped lower edge does not span the central void.
  f.cyl(0,3.585,.39,.115,.581,recess,.098,n,'metal')
  f.ball(0,4.106,.394,.326,.299,.348,recess,'metal',n)
  for(let i=0;i<n;i++){
    const p=(j,r,y,drop=0)=>{
      const t=tau*j/n
      return [r*sin(t),y-drop*Math.pow(Math.sin(t),4),.389+1.33*r*cos(t)]
    }
    const a=p(i,.313,3.976,.247),b=p(i+1,.313,3.976,.247)
    const c=p(i+1,.24,4.40),d=p(i,.24,4.40)
    f.quad([a,b,c,d],bronze,'metal')
    f.quad([d,c,b,a],recess,'metal')
    f.bar(a,b,.022,edge,'metal',.022,5)
    if(detail)leaf(f,p(i+.5,.314,4.012,.194),p(i+.5,.242,4.41),.039,.026,i%3?bronze:edge)
  }
  if(!niche) {
    for(let i=0;i<(detail?17:7);i++){
      const t=i/(detail?16:6)*2-1
      const p=[t*.318,4.628-.167*t*t,.483]
      f.bar([t*.112,4.347,.243],p,.041,verdigris,'metal',.097)
      f.bar(p,[t*.392,4.502-.158*t*t,.687],.097,bronze,'metal',.042)
      if(detail)leaf(f,[t*.323,4.674-.163*t*t,.51],[t*.384,4.492-.161*t*t,.722],.031,.076,edge)
    }
  }
}

function podium(f,detail,niche=false) {
  for(const [y,w,h,d,c] of [[-1.10,2.43,.125,1.10,verdigris],[-.985,2.39,.222,1.063,bronze],
    [-.82,2.32,.116,.995,verdigris],[-.733,2.283,.737,.964,bronze]])
    f.box(0,y+h/2,d/2-.012,w,h,d,c,'metal')
  if(!niche) {
    for(let i=-1;i<=1;i++)f.bar([-.921,-.352+i*.06,.975],[.921,-.352+i*.06,.975],.037,edge)
    for(const s of sides) {
      f.bar([s*.91,-.352,.975],[s*1.07,-.352,.975],.068,bronze,'metal',.003,5)
      f.box(s*.588,-.352,1.005,.183,.212,.12,verdigris,'metal')
      if(detail)for(const k of sides){
        f.bar([s*.588+k*.107,-.458,1.06],[s*.588+k*.107,-.251,1.06],.018,edge)
        f.bar([s*.588-k*.064,-.445,1.066],[s*.588+k*.064,-.263,1.066],.014,edge)
        f.ball(s*.588,-.352+.165*k,.995,.192,.088,.051,bronze)
        for(let j=-1;j<=1;j++)
          leaf(f,[s*.588+j*.041,-.352+.095*k,1.032],[s*.588+j*.095,-.352+.191*k,1.036],.019,.019,edge)
      }
    }
    lion(f,-.359,.993,detail)
  }
}

// Portal figures on the surveyed imposts. Model the secondary silhouettes,
// not the photographic lighting/shadows of the originals.
function sentry(f,detail) {
  const patina=0x5c6048
  for(const s of sides) {
    const y=s===1?1.52:2.56
    f.ball(.206*s,.093,.494+.127*s,.176,.107,.301,bronze)
    f.bar([.207*s,.152,.431+.103*s],[.211*s,.861,.455],.101,patina,'metal',.164)
    f.bar([.211*s,.846,.455],[.127*s,1.66,.35],.16,bronze,'metal',.196)
    f.bar([.406*s,2.52,.451],[.615*s,2.124,.622],.139,bronze,'metal',.114)
    f.bar([.615*s,2.124,.622],[.68*s,y,.72],.116,bronze,'metal',.09)
    f.ball(.681*s,y,.728,.106,.114,.095,bronze)
  }
  f.cyl(0,1.29,.403,.506,.609,patina,.305,12,'metal')
  f.cyl(0,1.86,.403,.305,.77,bronze,.461,14,'metal')
  f.ball(0,2.49,.403,.504,.214,.346,bronze)
  f.cyl(0,2.605,.403,.147,.245,patina,.134,9,'metal')
  f.ball(0,2.985,.431,.237,.304,.265,bronze,'metal',11)
  f.ball(0,3.126,.396,.273,.245,.31,verdigris)
  f.cyl(0,3.126,.422,.298,.061,edge,.275,12,'metal')
  f.ball(0,3.407,.432,.129,.190,.268,bronze)
  f.bar([-.681,.03,.719],[-.681,3.87,.719],.032,bronze)
  cartouche(f,.572,.884,.71,.286,.778,-.163,lower,detail)
  if(detail) {
    for(let i=0;i<18;i++){
      const a=i*tau/18
      f.bar([.506*cos(a),1.308,.415+.506*sin(a)],[.32*cos(a),1.874,.415+.32*sin(a)],.074,i%2?edge:bronze,'metal',.041,5)
    }
    for(const s of sides){
      f.ball(.094*s,3.019,.667,.071,.019,.016,recess)
      f.bar([.013*s,3.059,.672],[.165*s,3.058,.64],.025,edge)
      f.ball(.176*s,2.416,.741,.223,.126,.069,bronze)
    }
    f.ball(0,2.989,.704,.04,.075,.036,bronze)
    flower(f,[0,1.98,.732],.098)
  }
}

function spandrel(f,detail,winged) {
  // A diagonal arrangement in the triangular field between the column and
  // the archivolt. Its mirror sits across the barrel, never in the opening.
  const p=(u,v,z=.176)=>[u*.845+v*.533,-u*.533+v*.845,z]
  const patina=0x585941
  if(winged){
    for(let j=0;j<(detail?13:6);j++){
      const t=j/(detail?12:5)
      const end=[1.544-.796*t,1.369-.783*t,.14]
      f.bar([.12,.496+t*.352,.263],end,.155,patina,'metal',.037)
      if(detail)leaf(f,[.162,.71,.34],end,.093,.099,bronze)
    }
    f.ball(.007,.621,.293,.386,.489,.151,patina)
    f.ball(-.427,1.045,.267,.218,.268,.203,bronze)
    f.bar([-.20,.84,.279],[-1.40,1.05,.263],.124,bronze,'metal',.066)
    const ring=(u,v,d)=>[-1.472+.261*u,1.074+.15*v,.265+d]
    relief(f,ring,ellipse(10),simplified,verdigris)
    f.ball(1.11,-1.607,.203,.334,.334,.311,patina)
    for(let j=0;j<9;j++){
      const v=.12*j-.42
      f.bar(p(v,.685,.213),p(v*.61+.37,-1.295+.232*v,.21),.144,patina,'metal',.049)
      if(detail)leaf(f,p(v,.368,.343),p(v*.614+.35,-1.232+.232*v,.262),.088,.086,bronze)
    }
  } else {
    for(const s of sides){
      const [x,y]=p(s*.762,.134)
      cartouche(f,x,y,.297,.41,.812,-.595-.172*s,upper,detail)
      for(let j=0;j<6;j++){
        const a=p(s*.16,-.766,.101), b=p(s*(.732+j*.127),1.108-.16*j,.104)
        f.bar(a,b,.055,patina,'metal',.047)
        if(detail)leaf(f,p(s*(.481+j*.086),.42-.104*j,.146),b,.116,.077)
      }
    }
    f.bar(p(0,-1.547),p(0,1.322),.265,patina,'metal',.136)
    f.ball(...p(0,.866,.288),.318,.354,.287,bronze)
    flower(f,p(0,-.416,.393),.266)
    for(let j=0;j<8;j++){
      const u=.084*j-.291
      f.bar(p(u,.073,.262),p(u*1.78,-1.31+Math.abs(u),.244),.088,bronze,'metal',.061)
    }
  }
}

function highMedallion(f,detail) {
  for(const s of sides)for(let j=0;j<9;j++)
    leaf(f,[0,1.59,.131],[s*(.92-.037*j),2.837-.31*j,.066],.158,.147,bronze)
  cartouche(f,0,1.414,.344,.503,.945,.02,lower,detail)
  f.ball(0,2.678,.14,.351,.386,.303,bronze)
  flower(f,[0,2.786,.412],.173)
  flower(f,[0,.246,.186],.217)
}

function meander(f,w,y,z) {
  const count=Math.max(1,Math.round(w/.65)), pitch=w/count
  for(let i=0;i<count;i++){
    const x=(i+.5)*pitch-w/2
    for(const [dx,dy,a,h] of [[-.40,0,.115,.39],[.04,.16,.90,.075],[.356,.034,.116,.32],[.125,-.086,.57,.076],[-.096,-.035,.112,.156]])
      f.box(x+dx*pitch,y+dy,z,pitch*a,h,.068,ivory)
  }
}

// Clear opening, deep jambs and mouldings. No masonry face spans the void.
// A rectangular exterior edge can run to a semicircle on the piano nobile.
function windowBay(f,detail,style) {
  const arched=style==='arched', rich=detail&&style!=='court', passage=style==='passage'||style==='door'
  const Q=(v,c,ao=1)=>f.quad(v,c,'masonry',undefined,ao)
  const wall=(l,r,b,t,c=plaster,z=0)=>Q([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,[.91,.91,1,1])
  const strip=(x,y,z,w,h,d,c)=>f.box(x,y,z,w,h,d,c)
  // Granite base course and a receding grate, with a genuine air gap.
  const door=style==='door', grille=door?1.172:.787
  for(const s of sides)f.box(s*(2+grille)/2,1.504,-.184,2-grille,3.09,.406,0xe3baa9,'porphyry')
  if(door){
    for(const s of sides){
      const x=s*grille*.5
      strip(x,1.545,-.345,grille,3.10,.095,0x533023)
      strip(x,.79,-.261,.938,1.318,.081,0x3e241a)
      strip(x,2.244,-.261,.938,1.323,.081,0x3e241a)
      strip(s*.124,1.279,-.148,.067,.326,.122,0xb18a5c)
    }
    strip(0,3.122,.048,2*grille+.51,.198,.334,ivory)
  } else {
    for(const [y,h] of [[.33,.68],[2.569,.974]])f.box(0,y,-.184,grille*2,h,.406,0xe3baa9,'porphyry')
    wall(-grille,grille,.66,2.09,0x1c201d,-.341)
  }
  if(passage) {
    strip(0,3.158,.096,4,.244,.326,ivory)
    if(!door)strip(0,.239,.062,4,.428,.222,0x7d6460)
    else for(const s of sides)strip((2+grille)*s/2,.239,.062,2-grille,.428,.222,0x7d6460)
  }
  if(rich&&!door) {
    strip(0,.677,.044,1.713,.086,.165,0x827366)
    for(let i=-3;i<=3;i++)strip(i*.218,1.381,-.045,.036,1.435,.043,0x404039)
    for(const y of [.86,1.91])strip(0,y,-.036,1.578,.043,.039,0x554d42)
  }
  const openings=[[4.294,7.595,.814],[11.115,arched?14.828:15.135,.892],[17.165,19.577,.762]]
  let last=3.046
  for(const [k,[bottom,top,r]] of openings.entries()){
    const arc=arched&&k===1, cap=top+(arc?r:0), shade=style==='court'?0xb29571:shadow
    wall(-2,2,last,bottom)
    for(const s of sides) {
      const centre=s*(r+2)/2
      wall(centre-(2-r)/2,centre+(2-r)/2,bottom,cap)
    }
    const steps=arc?(rich?12:6):1
    const loop=(dr,z)=>{
      const w=r+dr
      const pts=[[-w,bottom-dr,z],[w,bottom-dr,z]]
      for(let i=0;i<=steps;i++){
        const a=i*Math.PI/steps
        pts.push([w*cos(a),top+(arc?w*sin(a):dr),z])
      }
      return pts
    }
    const opening=loop(0,.0), pocket=loop(0,-.297)
    const layers=rich?[[.156,.009,shadow],[.145,.069,ivory],[.111,.079,ivory],[.085,.045,0xd7c8b3],
      [.022,.042,ivory],[0,.087,ivory],[0,-.297,shade]]:[[0,.043,ivory],[0,-.297,shade]]
    let prev=loop(rich?layers[0][0]:.091,0)
    for(const [dr,z,c] of layers){
      const next=loop(dr,z)
      for(let i=0;i<next.length;i++){
        const j=(i+1)%next.length
        if(!dr&&i===0)continue
        Q([prev[i],prev[j],next[j],next[i]],c,z<0?[.88,.88,.52,.52]:1)
      }
      prev=next
    }
    Q([opening[0],opening[1],pocket[1],pocket[0]],ivory)
    if(arc)for(let j=2;j<2+steps;j++){
      const a=opening[j], b=opening[j+1]
      // Use triangles where the crown touches the horizontal lintel.
      const pts=[b,a]
      if(cap-a[1]>.0001)pts.push([a[0],cap,0])
      if(cap-b[1]>.0001)pts.push([b[0],cap,0])
      Q(pts,plaster)
    }
    const glass=k===0?0x657173:k===1?0x778389:0x889292
    const gl=(x,y)=>[x,y,-.29]
    f.quad([gl(-r,bottom),gl(r,bottom),gl(r,top),gl(-r,top)],glass,'metal',undefined,[.42,.51,1.18,1.05])
    if(arc)for(let j=2;j<2+steps;j++){
      const point=i=>gl(opening[i][0],opening[i][1])
      f.quad([gl(0,top),point(j),point(j+1)],0x818682,'metal')
      if(rich&&j%3===2&&j>2)f.bar([0,top,-.247],[...point(j).slice(0,2),-.247],.024,ivory,'masonry',.021,5)
    }
    if(!rich){
      wall(-.041,.041,bottom,top,0xe3dac4,-.215)
      const y=bottom+(top-bottom)*.62
      wall(-r,r,y-.039,y+.039,0xdbd6c6,-.21)
    }else{
      const mid=(bottom+top)/2
      for(const s of sides)strip((r-.048)*s,mid,-.214,.095,top-bottom,.126,0xdbd6c6)
      strip(0,mid,-.226,.074,top-bottom,.122,0xe3dac4)
      for(const y of [bottom+.041,top-.038])strip(0,y,-.186,2*r,.081,.087,0xe4ddca)
      for(const t of k===2?[.56]:[.30,.58,.805])
        strip(0,bottom+t*(top-bottom),-.204,2*r,.058,.094,0xd6d2c4)
      strip(0,bottom-.044,.093,2*r+.471,.118,.292,ivory)
      strip(0,bottom-.137,.061,2*r+.34,.073,.199,shadow)
    }
    if(rich){
      if(k===0){
        // A stepped wedge with actual underside and cheeks. The coursing
        // changes direction around it rather than running over the keystone.
        const key=z=>[[-.129,top+.112,z],[.129,top+.112,z],[.361,8.944,z],[-.361,8.944,z]]
        const a=key(-.016), b=key(.101)
        Q(b,ivory)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          Q([a[i],a[j],b[j],b[i]],0xddcdb3,.83)
        }
      } else if(!arc) {
        const y=top+.32
        strip(0,y,.077,2*r+.628,.194,.247,shadow)
        strip(0,y+.142,.139,2*r+.772,.12,.362,ivory)
        for(const s of sides)strip(.858*r*s,y-.13,.075,.169,.373,.21,ivory)
      }
      if(k===0||k===1){
        const y=bottom-.806
        strip(0,y,.079,2*r+.426,.123,.229,ivory)
        for(let j=-3;j<=3;j++) {
          const x=j*r*.309
          f.cyl(x,y+.051,.098,.091,.304,ivory,.046,6,'masonry',true)
          f.cyl(x,y+.355,.098,.046,.263,ivory,.086,6,'masonry',true)
        }
      }
    }
    last=cap
  }
  wall(-2,2,last,23.551)
  if(rich){
    for(let j=1;j<=12;j++){
      const y=3.26+j*.439
      const w=y<4.2||y>7.72?0:.956
      for(const s of sides) {
        const x=s*(2+w)/2
        strip(x,y,.009,2-w,.021,.028,0xf5dfbd)
      }
    }
    if(passage)meander(f,4,9.21,.113)
  }
}

// On an offline or interrupted first load the hand-built solid remains in
// place. The normal branch replaces only its geometry; both sides then share
// one copy of the stereo mesh. Keep the existing LOD object and shadows.
async function installSurvey(T,geometry) {
  const resource='./assets/arch/inner-relief.glb'
  const manager=T.DefaultLoadingManager
  manager.itemStart(resource)
  try {
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
    const survey=await new GLTFLoader(new T.LoadingManager()).loadAsync(resource)
    const source=survey.scene.getObjectByProperty('isMesh',true)
    if(!source?.geometry.attributes.color)throw Error('Missing surveyed vertex colours')
    source.updateWorldMatrix(true,false)
    const g=source.geometry.applyMatrix4(source.matrixWorld).scale(4.72/1.18,4.72,4.72)
    // Normalize the neutral daylight patina for the north-facing facade;
    // never multiply the source alpha or bake the current sun position.
    const color=g.attributes.color
    for(let i=0;i<color.count;i++)
      color.setXYZ(i,Math.min(1,color.getX(i)*1.65),Math.min(1,color.getY(i)*1.65),Math.min(1,color.getZ(i)*1.65))
    if(!g.attributes.normal)g.computeVertexNormals()
    g.computeBoundingBox();g.computeBoundingSphere()
    if(!Number.isFinite(g.boundingSphere.radius)||Math.abs(g.boundingBox.max.y-4.72)>.36)
      throw Error('Survey outside registration bounds')
    geometry.dispose()
    geometry.copy(g)
    geometry.name='стереопара'
    source.material.dispose()
    g.dispose()
  } catch(error) {
    console.warn('General Staff: using the modelled relief',error)
  } finally {
    manager.itemEnd(resource)
  }
}

// Templates are built in an isolated workshop, then repeated without copying
// their attribute buffers. Only positive transforms go through InstancedMesh.
// Reflected spandrels use Mesh so Three flips the winding on mirrored casts.
export function staffSolids(T,work,foundry) {
  const models=new Map(), bays=new Map()
  const finish=renderFinish(work.origin.parent).clone(), glass=glazing(work.origin.parent)
  finish.name='Palace Square: staff plaster'
  finish.side=T.FrontSide
  glass.name='Palace Square: staff glass'
  glass.side=T.FrontSide
  function bake(label,build,detail) {
    build(foundry.frame(),detail)
    foundry.flush(label)
    const generated=foundry.origin.children.slice()
    foundry.origin.clear()
    return generated
  }
  function model(id,build) {
    if(!models.has(id)){
      const near=bake(id,build,true), far=id==='Окна court'?near:bake(id,build,false)
      const meshes=near.map(m=>({name:m.name,full:m.geometry,material:m.material,
        far:far.find(q=>q.material===m.material).geometry}))
      if(id==='Бронза портала'&&typeof window!=='undefined')installSurvey(T,meshes[0].full)
      models.set(id,meshes)
    }
    return models.get(id)
  }
  function placement(f,x,y,z,sx=1,sy=1,sz=1) {
    const [a,b,c]=f.p(x,y,z), [d,,e]=f.p(x+1,y,z)
    const matrix=new T.Matrix4().makeRotationY(Math.atan2(c-e,d-a))
    return matrix.scale(new T.Vector3(sx,sy,sz)).setPosition(a,b,c)
  }
  function attach(m,part,at) {
    if(part.full!==part.far)m.userData.lod={at,far:part.far}
    m.name='Главный штаб / '+part.name
    m.castShadow=true;m.receiveShadow=true
    work.origin.add(m)
  }
  function place(id,build,matrix,at=53) {
    for(const part of model(id,build)){
      const m=new T.Mesh(part.full,part.material)
      m.applyMatrix4(matrix)
      attach(m,part,at)
    }
  }
  function bay(f,x,width,style) {
    const matrix=placement(f,x,0,0,width/4), p=matrix.elements
    // Separate long wings into distance cells. Walking near the arch should
    // not pull in the balusters of a courtyard several streets away.
    const key=style==='court'?style:style+' '+Math.floor((p[12]+58)/116)+' '+Math.floor((p[14]-83)/116)
    if(!bays.has(key))bays.set(key,{style,transforms:[]})
    bays.get(key).transforms.push(matrix)
  }
  function flush() {
    for(const {style,transforms} of bays.values()){
      for(const part of model('Окна '+style,(f,d)=>windowBay(f,d,style))){
        const material=part.name.endsWith(' / masonry')?finish:part.name.endsWith(' / metal')?glass:part.material
        const m=new T.InstancedMesh(part.full,material,transforms.length)
        transforms.forEach((matrix,i)=>m.setMatrixAt(i,matrix))
        attach(m,part,39)
      }
    }
    bays.clear()
  }
  function niche(f) {
    const matrix=placement(f,0,4.296,-.373,.73,.708,.604)
    place('Бронза ниши',(f,d)=>{casting(f,d,true);podium(f,d,true)},matrix,19)
  }
  function pier(f,r,width,side,top,primary) {
    const x=(r+width)/2*side, w=width-r
    const g=f.child(x,.02)
    g.box(0,1.49,-.072,w,3.026,.344,0xe3baa9,'porphyry')
    g.box(0,(top+3)/2,-.214,w,top-3,.426,primary?warm:plaster)
    for(const [y,h,d,c] of [[3.055,.15,.38,ivory],[8.93,.11,.286,ivory],[9.219,.49,.234,0xd3c2a6],
      [9.51,.15,.353,ivory],[9.681,.179,.541,shadow],[9.859,.198,.629,ivory],[10.038,.171,.516,ivory]])
      g.box(0,y,d/2-.022,w+.041,h,d,c)
    meander(g,w,9.21,.231)
    const courses=primary?.581:w
    for(let i=0;i<13;i++) {
      const centre=-side*(w-courses)/2
      g.box(centre,3.33+i*.445,.052,courses,.415,.143,plaster)
    }
    if(primary){
      // A projecting granite footing anchors the bronze sill against the wall.
      g.box(0,1.453,.50,2.918,2.967,1.209,0xefbfad,'porphyry')
      const matrix=placement(g,0,4.014,0,1.18,1,1)
      place('Постамент с маскароном',podium,matrix)
      place('Бронза портала',casting,matrix,16)
      for(const s of sides) {
        g.cyl(s*1.72,4.762,.078,.051,.315,shadow,.144,12)
        for(let j=-2;j<=2;j++){
          const a=j*.631
          g.bar([s*1.72+.05*sin(a),4.813,.078+.063*cos(a)],[s*1.72+.15*sin(a),5.078,.078+.144*cos(a)],.016,ivory,'masonry',.022,5)
        }
        g.ball(s*1.72,4.742,.086,.057,.091,.063,ivory,'masonry')
        g.cyl(s*1.72,5.067,.078,.155,.069,ivory,.144,8)
      }
      // A bearing cornice supports the bases, including the end returns.
      g.box(0,10.047,.465,w+.21,.16,1.294,ivory)
      g.box(0,9.922,.369,w+.11,.11,1.084,shadow)
      g.box(0,10.664,.50,1.367,1.117,1.124,verdigris,'metal')
      g.box(0,11.203,.55,1.484,.117,1.202,bronze,'metal')
      place('Фигура часового',sentry,placement(g,0,11.259,.085,side,1.097,1))
      place('Верхний картуш',highMedallion,placement(g,0,16.125,0,side,1.329,1))
    }
    place(primary?'Слава':'Угловой рельеф',(f,d)=>spandrel(f,d,primary),placement(f,side*7.113,18.126,.018,side,1,1))
  }
  return {bay,flush,pier,niche,finish}
}
