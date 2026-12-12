// Winter Palace, southern elevation. Metres in the facade frame. All
// profiles have returns: no cut-out maps, alpha silhouettes or normal-
// mapped ornaments. See WINTER-PALACE.md for the photographic controls.
const base=0xab7739,gilt=0xd4a048,light=0xe6be6f,cream=0xefe9dc
const shade=0xbeb39f,mint=0x79aa9c,cap=0x58685e
const pi=Math.PI

// Sweep a triangular ridge under a leaf. The two back edges sit inside
// the parent moulding. All three sides and the two small ends are closed.
function reed(f,path,width,depth,col=gilt,type='masonry'){
  let prev
  for(let i=0;i<path.length;i++){
    const [x,y,z]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
    const t=Math.atan2(b[1]-a[1],b[0]-a[0])
    const r=(.16+.84*Math.sin(pi*i/(path.length-1)))*width*.5
    const u=-Math.sin(t)*r,v=Math.cos(t)*r
    const p=[[x-u,y-v,z],[x,y,z+depth],[x+u,y+v,z]]
    if(!prev)f.quad([p[2],p[1],p[0]],base,type)
    else for(let j=0;j<3;j++){
      const k=(j+1)%3
      f.quad([prev[j],p[j],p[k],prev[k]],j===2?base:col,type,undefined,j===2?.71:[.74,.81,1,.95])
    }
    prev=p
  }
  f.quad(prev,col,type)
}

// Gilded crest with a scalloped edge and a projecting centre, flanked by
// two turned-back acanthus leaves. p maps the field to a tympanum or lintel.
export function shell(f,x,y,z,w,h,rich=false,type='masonry'){
  const pos=(u,v,d)=>[x+u*w,y+v*h,z+d*h]
  for(let i=-3;i<=3;i++){
    const k=i/3,t=k*.82
    const a=pos((k-.22)*.69,.55-.43*t*t,.067)
    const b=pos((k+.22)*.69,.55-.43*t*t,.067)
    const root=pos(k*.108,-.45,.036),ridge=pos(.654*k,.484-.45*t*t,.302)
    for(const [u,v] of [[a,root],[root,b],[b,a]])f.quad([u,v,ridge],i%2?light:gilt,type)
    f.quad([b,root,a],base,type)
  }
  for(const s of [-1,1]){
    const curl=(pts,size,dep,c)=>reed(f,pts.map(([u,v,d])=>pos(u*s,v,d)),size*h,dep*h,c,type)
    curl([[.02,-.42,0],[.34,-.235,.118],[.774,.095,.037],[.884,-.042,.038],[.729,-.18,.117]],
      .169,.095,gilt)
    if(!rich)continue
    curl([[.084,.291,.16],[.347,.611,.032],[.565,.605,.08],[.58,.473,.112],[.486,.492,.159]],
      .187,.106,light)
    curl([[.657,.043,.041],[.977,.177,0],[1.031,.057,.032],[.927,-.039,.061]],.145,.092,base)
    curl([[.014,-.428,.03],[.15,-.491,.073],[.333,-.425,.036],[.359,-.292,.01]],.151,.081,light)
    for(let i=0;i<3;i++)curl([[.358,.223,.071],[.619,.305-i*.05,.112],
      [.83+i*.087,.453-.096*i,.008]],.13,.098,gilt)
  }
  if(rich)f.ball(x,y-.209*h,z+.214*h,.166*w,.224*h,.167*h,gilt,type,8)
}

// Two paired volutes and the raised palm leaves on a composite capital.
// The recessed bell is part of the distant mesh, the curled undercuts
// are included only in their local facade tile.
export function capitalLeaves(f,x,y,z,r){
  const n=7
  for(let i=0;i<n;i++){
    const a=(i-(n-1)/2)*.478
    const p=(u,v,d)=>[x+r*(Math.sin(a)*d+u*Math.cos(a)),y+v,
      z+r*(Math.cos(a)*d-u*Math.sin(a))]
    const root=p(0,-.478,1.03),tip=p(0,-.162,1.55)
    const l=p(-.35,-.197,1.27),b=p(.35,-.197,1.27)
    const m=p(0,-.274,1.453)
    for(const [v,w] of [[root,l],[l,tip],[tip,b],[b,root]])f.quad([w,v,m],gilt)
    f.quad([root,tip,l],base);f.quad([root,b,tip],base)
  }
  for(const sign of [-1,1]){
    const at=(u,v,d)=>[x+sign*u*r,y+v,z+d*r]
    reed(f,[[.35,-.39,.96],[.724,-.265,1.086],[1.061,-.074,.909],
      [1.207,-.064,.834],[1.256,-.175,.828],[1.217,-.247,.945],
      [.99,-.249,1.023],[1.061,-.171,1.169]].map(p=>at(...p)),r*.39,r*.213,light)
    const u=at(1.135,-.168,1.211)
    const ring=[at(1.133,-.088,1.024),at(.992,-.167,1.024),at(1.14,-.24,1.024),at(1.296,-.156,1.024)]
    for(let i=0;i<4;i++)f.quad(sign>0?[ring[i],ring[(i+1)%4],u]:[ring[(i+1)%4],ring[i],u],gilt)
    f.quad(sign>0?ring.reverse():ring,base)
  }
  f.cyl(x,y-.55,z,r*1.08,.068,light,r*1.087,16,'masonry',true)
}

// Broken segmental pediment over a flanking risalit. An oval inset and
// plumes actually project in front of this tympanum, including at a rake.
export function pediment(f,x,w,h){
  const n=18
  const p=(i,t,z)=>{
    const a=pi*(i/n-.5)
    return [x+(w+t)*Math.sin(a),22.049+(h+t)*Math.cos(a),z]
  }
  for(let i=0;i<n;i++){
    const a=p(i,0,.423),b=p(i+1,0,.423)
    const lo=[a[0],22.046,.423],hi=[b[0],22.046,.423]
    f.quad([lo,hi,b,a],mint)
    f.quad([p(i,0,.423),p(i+1,0,.423),p(i+1,0,-.601),p(i,0,-.601)],shade)
    for(const [u,v,d,c] of [[0,.124,.61,shade],[.124,.317,.754,cream],[.317,.386,.817,cap]]){
      f.quad([p(i,u,d),p(i+1,u,d),p(i+1,v,d),p(i,v,d)],c)
      f.quad([p(i,v,d),p(i+1,v,d),p(i+1,v,-.511),p(i,v,-.511)],c)
      f.quad([p(i,u,d),p(i,u,.394),p(i+1,u,.394),p(i+1,u,d)],shade)
    }
  }
  for(const s of [-1,1]){
    const u=x+s*(w-.036)
    f.box(u,22.129,.419,.927,.264,1.031,shade)
    f.box(u,22.289,.434,1.073,.148,1.204,cream)
  }
}

export function cartouche(f,x,y,z,scale){
  const p=(i,d,k)=>{
    const a=i*pi/10
    return [x+Math.sin(a)*k*.667*scale,y+Math.cos(a)*k*.913*scale,z+d*scale]
  }
  for(let i=0;i<20;i++){
    const a=p(i,.05,.956),b=p(i+1,.05,.956)
    f.quad([a,[x,y,z+.113*scale],b],0xc09248)
    f.quad([a,b,p(i+1,.213,1.07),p(i,.213,1.07)],light)
    f.quad([p(i,.213,1.07),p(i+1,.213,1.07),p(i+1,-.12,1.19),p(i,-.12,1.19)],base)
  }
  for(const s of [-1,1]){
    const pos=(u,v,d)=>[x+s*u*scale,y+v*scale,z+d*scale]
    for(const flip of [-1,1]){
      const path=[[.17,.836,0],[.534,.965,.126],[.721,.729,.19],[.82,.319,.14],
        [1.014,.222,.101],[1.148,.331,.122],[1.068,.469,.155],[.966,.392,.192]]
      reed(f,path.map(([u,v,d])=>pos(u,flip*v,d)),.235*scale,.129*scale,light)
    }
  }
  shell(f,x,y-.945*scale,z+.051,.82*scale,.42*scale,true)
  shell(f,x,y+.743*scale,z+.063,.759*scale,.58*scale,true)
}

// Paired S-scrolls turn down under a sill, and back up above a lower
// window. The keystone sits proud of the two outer side rails.
export function apron(f,x,y,z,w,h,sign){
  const pt=(s,u,v,d)=>[x+s*u*w,y+sign*v*h,z+d*h]
  for(const s of [-1,1]){
    reed(f,[[.068,.217,.092],[.438,-.153,.103],[.79,.02,.066]].map(p=>pt(s,...p)),.351*h,.192*h,gilt)
    const p=pt(s,.408,.257,.088),q=pt(s,.206,-.172,.152),r=pt(s,.011,.429,.083)
    const top=pt(s,.184,.174,.323)
    for(const [a,b] of [[p,q],[q,r],[r,p]])f.quad(s*sign>0?[b,a,top]:[a,b,top],light)
    f.quad(s*sign>0?[p,q,r]:[r,q,p],base)
  }
}

// Two ribs with a pendant leaf boss, set out from Mortel's low view of
// the central opening. Same sweep repeated at the two smaller entrances.
export function soffitRelief(f,x,r,y,h){
  for(const z of [-.582,-1.902]){
    const p=(i,t,d)=>[x+(r-t)*Math.cos(i*pi/18),y+(h-t)*Math.sin(i*pi/18),z+d]
    for(let i=0;i<18;i++){
      for(const [a,b,c,d] of [[-.152,0,-.074,.095],[-.074,.095,.074,.095],[.074,.095,.152,0]]){
        f.quad([p(i,b,a),p(i,d,c),p(i+1,d,c),p(i+1,b,a)],cream)
      }
    }
    const point=(a,b,k)=>[x+b*Math.cos(a),y+h-k,z+b*Math.sin(a)]
    for(let j=0;j<10;j++){
      const a=j*pi/5,peak=point(a,.248,.197)
      const l=point(a-.37,.182,.098),u=point(a,.374,.076)
      const m=point(a+.37,.182,.098),root=point(a,.027,.093)
      for(const [v,w] of [[l,u],[u,m],[m,root],[root,l]])f.quad([v,w,peak],cream)
      f.quad([root,m,u,l],shade)
    }
    f.ball(x,y+h-.164,z,.098,.125,.098,cream,'masonry',8)
  }
}

// Two *different* reclining figures sit along the rakes, not the standing
// figures on the attics. Positions read against the 375 px pediment in
// Fedorov's 5500 px panorama. The folds are a silhouette study, not a scan.
function reclining(f,sign){
  const stone=0x9c9b8c,fold=0x818478,z=.17
  const to=(x,y,d)=>[x*sign,y,z+d]
  const bar=(a,b,r,t)=>f.bar(to(...a),to(...b),r,stone,'masonry',t,5)
  const n=10
  // Elliptical sections from the draped feet through the bent knee.
  const skirt=[[6.53,24.27,.099,.156],[6.26,24.44,.163,.239],
    [5.8,24.707,.239,.295],[5.16,25.193,.376,.361],[4.67,25.375,.345,.406],
    [4.23,25.52,.392,.464],[3.68,25.737,.33,.396],[3.23,25.783,.106,.23]]
  const section=([x,y,h,r],i)=>{
    const a=2*pi*i/n,k=i%2?.897:1.04
    return to(x,y+Math.cos(a)*h*k,Math.sin(a)*r*k)
  }
  for(let j=1;j<skirt.length;j++)for(let i=0;i<n;i++){
    const a=skirt[j-1],b=skirt[j]
    const q=[section(a,i),section(b,i),section(b,i+1),section(a,i+1)]
    f.quad(sign>0?q:q.reverse(),i%3?stone:fold)
  }
  const rings=[[25.392,4.212,.159,.178],[25.752,4.089,.523,.374],
    [26.049,4.038,.37,.295],[26.445,3.951,.559,.376],[26.59,3.905,.353,.236],
    [26.654,3.889,.142,.159]]
  const bust=([y,x,r,d],i)=>{
    const a=2*pi*i/n,k=i%2?1.06:.912
    return to(x+Math.cos(a)*r*k,y,Math.sin(a)*d*k)
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const a=rings[j-1],b=rings[j]
    const q=[bust(a,i),bust(b,i),bust(b,i+1),bust(a,i+1)]
    f.quad(sign>0?q:q.reverse(),i%4?stone:fold)
  }
  bar([3.908,26.498,0],[3.907,26.919,.015],.151,.123)
  f.ball(...to(3.888,26.987,.05),.238,.312,.24,stone,'masonry',8)
  f.ball(...to(3.926,27.081,-.035),.246,.239,.242,fold,'masonry',7)
  // A turn towards the central axis, brow and bridge catch the skylight.
  bar([3.807,27.073,.226],[3.77,26.939,.305],.046,.043)
  for(const j of [-1,1])bar([3.81,27.049,.276],[3.81+.129*j,27.084,.225+j*.035],.03,.026)
  bar([3.757,26.868,.243],[3.889,26.854,.266],.021,.016)
  const near=sign<0?[3.529,25.797,.302]:[3.48,26.037,.214]
  bar([3.524,26.359,.013],near,.145,.128)
  bar(near,sign<0?[3.2,25.718,.208]:[4.163,26.013,.405],.127,.075)
  bar([4.324,26.418,.077],[4.463,25.937,.243],.167,.133)
  bar([4.463,25.937,.243],sign<0?[4.819,25.65,.219]:[5.172,25.939,.354],.138,.076)
  for(let i=0;i<3;i++)reed(f,[
    to(3.758+i*.172,26.446,.258),to(3.88+i*.107,26.155,.346),
    to(4.175+i*.117,25.829,.316),to(4.599+i*.106,25.678,.302)
  ],.123,.059,i===1?fold:stone)
}

export function clockSummit(f){
  for(const s of [-1,1])reclining(f,s)
  // Gilt swag centred on the horizontal panel beneath the dial.
  for(const s of [-1,1]){
    const path=(pts,w,d)=>reed(f,pts.map(([x,y])=>[x*s,y,.663]),w,d,gilt,'metal')
    path([[0,23.124],[.462,22.857],[.917,23.071],[1.329,22.93]],.338,.193)
    path([[0,22.881],[.271,22.569],[.679,22.744],[1.192,22.457]],.196,.143)
    path([[.796,22.97],[.594,22.632],[.702,22.183]],.189,.127)
  }
  // Patinated open ribs, smaller orb, cross and two stepped seats. The
  // object is not a polished gold ball as it might appear from far away.
  const old=0x9f936d
  const turns=[[26.63,.982],[26.905,.945],[27.316,.614],[27.414,.739],
    [27.663,.817],[27.746,.74],[27.886,.798],[28.114,.877],
    [28.443,.741],[28.672,.32],[28.743,.145]]
  for(let i=1;i<turns.length;i++){
    const [y,r]=turns[i-1],[t,b]=turns[i]
    f.cyl(0,y,-.021,r,t-y,i<4?cap:old,b,14,i<4?'masonry':'metal',true)
  }
  for(let i=-2;i<=2;i++){
    const a=i*.538
    const p=(r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r-.021]
    reed(f,[p(.767,27.754),p(.982,28.163),p(.793,28.489),p(.328,28.704)],.14,.059,0xbbab7e,'metal')
  }
  f.ball(0,28.878,-.021,.192,.204,.188,old,'metal',8)
  f.box(0,29.195,-.021,.068,.376,.079,old,'metal')
  f.box(0,29.249,-.021,.277,.079,.077,old,'metal')
}
