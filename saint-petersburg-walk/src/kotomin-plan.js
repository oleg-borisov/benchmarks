// Kotomin House. See KOTOMIN.md for archive plates, reference photo and year.
// Store the original surveyed order and approximate proportions separately:
// these numbers are NOT a millimetre survey of the present building.
export const kotominId = 'w102157005'
export const eave = 17.72
export const passageWidth = 3.3 // both OSM service links
export const passageHeight = 3.08
const lerp = (a,b,t) => a+(b-a)*t
export const along = (a,b,t) => a.map((v,i)=>lerp(v,b[i],t))

// Plate 28: centres read from the 1892 drawing of the two upper floors.
// Plate 55: the 1983 plan defines the reopened porticoes below those floors.
function project(values,origin,end,L) {
  return values.map(v=>(v-origin)*L/(end-origin))
}
export function mainAxes(L) {
  return project([310,343,375,408,440,472,504,539,571,603,635,668,700,732,764,
    796,827,859,890,921,953,985,1017,1049,1084,1117,1150,1182,1215,1247,1280],286,1304,L)
}
export function porticoes(L) {
  return [[198,219,251,282,315,342],[986,1014,1046,1079,1111,1132]]
    .map(values=>{
      const [a,...centres]=project(values,150,1175,L)
      return {a,b:centres.pop(),centres}
    })
}

// A frame is a single street or court elevation. Local x increases towards
// the viewer's right; positive offset is on the outside of the wall.
function frame(ring,start,end,gate) {
  const [x,z]=ring[start], [u,v]=ring[end]
  const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L
  const p=(s,d=0)=>[x+dx*s-dz*d,z+dz*s+dx*d]
  const [a,c]=ring[gate],s=(a-x)*dx+(c-z)*dz
  const l=s-passageWidth/2,h=s+passageWidth/2
  return {start,end,L,p,s,l,h,left:p(l),right:p(h)}
}

export function kotominPlan(b) {
  const r=b.rings[0]
  // Approach, bend, return and tunnel centreline vertices from the OSM
  // footprint. Refit each mouth to its wall; offsets below 6 mm here.
  const west=frame(r,10,5,7),westYard=frame(r,15,11,13)
  const eastStart=frame(r,2,0,1),east=frame(r,0,34,37),eastYard=frame(r,33,29,30)
  const nevsky=frame(r,5,2,4)
  // 1892, plates 27 and 29. Five + gate + five on B. Morskaya;
  // six + gate + six on the river. Tie the spacing to the current
  // centreline of each drive, not a fictional centred hole on the chord.
  const stretch=(xs,left,mid,right,size,centre)=>xs.map(v=>v<mid?
    (v-left)/(mid-left)*centre:centre+(v-mid)/(right-mid)*(size-centre))
  const westAxes=stretch([439,473,506,539,573,618,662,697,731,765,800],414,618,826,west.L,west.s)
  const eastAxes=stretch([401,463,525,587,651,713,783,855,917,979,1041,1103,1165],
    358,783,1208,eastStart.L+east.L,eastStart.L+east.s)
  // Ground floor only. Preserve the upper volume and roof. The wall
  // behind the columns stops at its iron screen, not at a solid plane.
  const inset=porticoes(nevsky.L).reverse().flatMap(({a,b})=>
    [nevsky.p(b),nevsky.p(b,-1.14),nevsky.p(a,-1.14),nevsky.p(a)])
  const volumes=[
    [[...r.slice(0,3),...inset,r[5],west.right,westYard.left,
      ...r.slice(14,30),eastYard.right,east.left]],
    [[west.left,...r.slice(8,13),westYard.right]],
    [[eastYard.left,...r.slice(31,36),east.right]],
  ]
  return {west,westYard,eastStart,east,eastYard,nevsky,westAxes,eastAxes,volumes}
}
