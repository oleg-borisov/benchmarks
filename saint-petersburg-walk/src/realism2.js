// Winter Palace, south entrance. Registration is in each original photo's
// 960-wide coordinate space; positions on the model are approximate metres.
// Source photographs and CC BY 2.0 attribution: MATERIALS.md and credits.html.
// The same samples follow the geometry at all times of day and from any angle.
export const entrancePlates = {'winter-gate': 633.5, 'winter-iron': 1438}
const gilt='winter-gate', iron='winter-iron', bronze=0x343338, ivory=0xeee7d9
const quad=(f,vertices,uv,light=1,type=gilt)=>f.quad(vertices,0xffffff,type,uv,light)

// The flared, voluted capital is a curved surface, not a flat ornament.
// The raised rings remain separate geometry for a correctly lit silhouette.
export function palaceCapital(f,x,y,z,r) {
  const y0=y-.52,y1=y-.05
  for(let i=0;i<16;i++){
    const a=-Math.PI+i*Math.PI/8, b=a+Math.PI/8
    const p=(a,top)=>{
      const rad=r*(top?1.32:1.04)
      return [x+rad*Math.sin(a),top?y1:y0,z+rad*Math.cos(a)]
    }
    const uv=(a,top)=>[164+Math.sin(a)*(top?45:33),top?155:220]
    quad(f,[p(a,0),p(b,0),p(b,1),p(a,1)],[uv(a,0),uv(b,0),uv(b,1),uv(a,1)],1.26)
  }
}

// Recessed vault: the visible band in the camera plate runs from the outer
// moulding to the spring of the relief, not through the eagle in the foreground.
export function portalCeiling(f,x,r,spring,h,a,b) {
  const p=(angle,deep)=>[x+r*Math.cos(angle),spring+h*Math.sin(angle),deep?-2.6:.03]
  const uv=(angle,deep)=>{
    const u=Math.cos(angle)
    return [480+u*(deep?198:230),(deep?116:22)+(deep?57:74)*u*u]
  }
  quad(f,[p(a,0),p(b,0),p(b,1),p(a,1)],[uv(a,0),uv(b,0),uv(b,1),uv(a,1)],[1.04,1.04,.78,.78])
}

// Upper rims of the two leaves in Mortel's frontal view. Normalised distance
// from the centre stile and image Y. Follow the open silhouette of the scrolls.
const rim=[[0,299],[.055,304],[.10,329],[.16,349],[.24,353],[.28,350],
  [.33,361],[.397,369],[.47,372],[.54,370],[.62,364],[.67,356],[.715,344],
  [.75,328],[.753,307],[.797,295],[.86,285],[.93,283],[1,290]]
const rails=[383,414,458,491,514,540,570,595]
const crown=[[183,1],[190,4],[195,13],[200,16],[205,14],[218,7],[221,20],
  [227,19],[235,8],[242,10],[253,17],[264,16],[277,11],[288,11],[298,9],[304,5]]
const wing=[[8,239,258],[16,230,263],[24,224,269],[34,221,267],
  [45,220,260],[55,218,250],[66,214,238],[75,211,228],[79,211,219]]

export function palaceGate(f,x,w) {
  const main=w>7, half=w/2, R=half-(main?.59:.36)
  const bottom=main?2.45:2.24, lift=main?5.83:5.42, depth=-.812
  const centre=480.5
  const halfSpan=v=>250+.18*(v-280)
  // Perspective-correct registration: the apparent width changes by ~23%
  // between the bottom of the monograms and the upper terminal scroll.
  const elevation=v=>bottom+lift*(595-v)/(2*halfSpan(v))
  const texture=(s,v)=>[centre+s*halfSpan(v),v]
  const position=(s,v)=>{
    const crest=(Math.abs(s)-.49)**2/.020+(v-514)**2/2150
    return [x+R*s,elevation(v),depth+.048*Math.exp(-crest)+.020*Math.cos(s*9)]
  }
  const point=([u,v],d=.075)=>[x+R*(u-centre)/halfSpan(v),elevation(v),depth+d]
  const ornament=(uv,d,l=1.38)=>quad(f,uv.map(q=>point(q,d)),uv,l)

  // A darker rear plane sits behind the leaves, inside the actual gate reveal.
  f.panel(x-half,x+half,2.1,8.52,-2.36,gilt,[342,137,618,181],[.55,.55,.90,.90])
  f.box(x,1.29,depth-.08,R*2,2.50,.09,bronze,'metal')
  for(const sign of [-1,1]){
    const post=x+sign*(R+.23),rad=main?.345:.255
    f.cyl(post,.07,-.35,rad,5.68,ivory,rad*.99,14,'masonry',true)
    f.box(post,.27,-.35,rad*2.35,.49,rad*2.4,ivory)
    f.cyl(post,.5,-.35,rad*1.1,.17,0xb8ac9d,rad,16)
    palaceCapital(f,post,6.18,-.35,rad)
    f.box(post,6.25,-.35,rad*2.9,.24,rad*2.8,ivory)
    f.box(post,6.43,-.35,rad*3.1,.09,rad*3.2,0xe4dbce)
    f.cyl(x+sign*(R-.028),.07,depth,.063,elevation(281)-.07,bronze,.063,8,'metal')

    // Lower moulded iron panels from Kalache's oblique photograph. The corner
    // correspondences stop strictly above the temporary green barrier. Mirror
    // a matching right leaf on the left rather than showing the fence twice.
    const bottomUV=(s,t)=>[386+291*s+(-39+57*s)*t,1036-7*s+(180+67*s)*t]
    const bottomP=(s,t)=>[x+sign*R*s,bottom-t*(bottom-.18),depth+.012*Math.cos(8*s)]
    for(let i=0;i<6;i++)for(let j=0;j<4;j++) {
      const a=i/6,b=(i+1)/6,t=j/4,u=(j+1)/4
      const samples=[[a,u],[b,u],[b,t],[a,t]]
      if(sign<0)samples.reverse()
      quad(f,samples.map(q=>bottomP(...q)),samples.map(q=>bottomUV(...q)),1.54,iron)
    }
    for(let i=1;i<rim.length;i++){
      const [a,v0]=rim[i-1],[b,v1]=rim[i]
      let topA=v0,topB=v1
      for(const row of rails){
        const samples=[[a*sign,row],[b*sign,row],[b*sign,topB],[a*sign,topA]]
        if(sign<0)samples.reverse()
        quad(f,samples.map(q=>position(...q)),samples.map(q=>texture(...q)),1.30)
        topA=topB=row
      }
    }
    for(let i=1;i<wing.length;i++) {
      const [a,p,q]=wing[i-1],[b,r,s]=wing[i]
      const pos=(u,v)=>[centre+sign*u,v+(sign>0?u*.05:0)]
      const uv=[pos(a,q),pos(b,s),pos(b,r),pos(a,p)]
      if(sign<0)uv.reverse()
      ornament(uv,.092)
    }
  }
  for(let i=1;i<crown.length;i++){
    const [v,s]=crown[i-1],[u,t]=crown[i]
    ornament([[centre-t,u],[centre+t,u],[centre+s,v],[centre-s,v]],.108)
  }
  // Real depth at the joins and raised rails for glancing views, no duplicate
  // generic cage or oversize synthetic shapes over the photographic emblems.
  f.box(x,.13,depth+.005,R*2,.115,.115,bronze,'metal')
  f.box(x,bottom,depth+.022,R*2,.064,.076,bronze,'metal')
  f.cyl(x,.10,depth+.016,.047,bottom-.09,bronze,.048,8,'metal')
}

// Centres read from the south panorama at 1920 px, not a uniform window grid.
// No additional draw material: the reveals sample the same source continuously.
const windows=[77,108,165,193,221,261,301,345,386,415,444,512,539,
  597,635,673,713,748,781,838,888,924,961,1009,1064,1099,1133,1175,
  1214,1254,1290,1312,1337,1386,1412,1438,1493,1536,1579,1625,1655,
  1684,1737,1766,1793,1835]

// Front glazing, sills and returns. V is down in the source and up in
// the scene. The outer and inner rims are concentric but differ in depth.
export function palaceWindows(f,x0,x1,u0,u1,top,upperOnly=false) {
  const lx=u=>x0+(x1-x0)*(u-u0)/(u1-u0)
  const ly=v=>22.05-(22.05-(upperOnly?8.84:1.56))*(v-top)/((upperOnly?201.65:236)-top)
  const middle=top<138
  function border(u,r,v0,v1,arch) {
    if(u-r-1.08<u0||u+r+1.08>u1)return
    function outline(d,z) {
      const pt=(a,b)=>[[lx(a),ly(b),z],[a,b]]
      const a=r+d,b=v1+d
      const ring=[pt(u-a,b),pt(u+a,b)]
      if(arch) {
        for(let i=0;i<=6;i++){
          const t=i*Math.PI/6
          ring.push(pt(u+a*Math.cos(t),v0+arch-(arch+d)*Math.sin(t)))
        }
      } else ring.push(pt(u+a,v0-d),pt(u-a,v0-d))
      return ring
    }
    const edge=outline(1,.018),bead=outline(.82,.155),lip=outline(.14,.155),recess=outline(0,.026)
    for(const [a,b,light] of [[edge,bead,.69],[bead,lip,1.08],[lip,recess,.65]]) {
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length, points=[a[j],a[k],b[k],b[j]]
        quad(f,points.map(p=>p[0]),points.map(p=>p[1]),light,'winter')
      }
    }
    const span=lx(u+r+.97)-lx(u-r-.97)
    f.box(lx(u),ly(v1+.43),.122,span+.11,.12,.32,0xc9beab)
    f.box(lx(u),ly(v1+.43)+.049,.14,span+.15,.048,.37,0xf2e5d0)
  }
  for(const px of windows) {
    const u=px/2
    if(u<=u0||u>=u1)continue
    const radius=middle?4.1:top>140?3.48:3.72
    if(!upperOnly)border(u,radius,217.9,235.6,4.7)
    border(u,upperOnly?5.25:radius,upperOnly?173:178,middle?195.15:198,upperOnly?5:0)
    border(u,radius,middle?149:153,middle?161.65:166.5,2.9)
  }
}
