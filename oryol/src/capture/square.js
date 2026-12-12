import * as T from 'three'

// All model units are metres. Pixel coordinates in each elevation are in its
// working grid, not the JPEG or the packed atlas. See square-capture/control.json
// for the 4-point registration of every tile before perspective division.
const WHITE = 0xffffff
const width = (a,b) => Math.hypot(b[0]-a[0], b[1]-a[1])
const span = (n, start, pitch) => Array.from({length:n}, (_,i) => start+i*pitch)
const dims = {
  soviet:{f:[900,275],sw:[334,170],ne:[356,177],rot:[332,250],left:[280,198],right:[280,198],wing:[111,177],arch:[87,160],door:[80,43],block:[342,94]},
  bank:{f:[500,609],l:[345,345],r:[225,373],side:[161,300],roof:[72,81],roof2:[100,73]},
  post:{main:[412,251],east:[496,351],long:[120,183],end:[189,205],short:[319,209],last:[122,209],top:[259,78],lintel:[256,81],bay:[67,183],entry:[119,110]},
  theatre:{f:[943,245],r:[491,89],l:[366,81],tower:[195,134],sign:[448,45],door:[238,62],stone:[117,60],stair:[193,12]},
  salut:{band:[315,98],lobby:[300,146],f:[628,332],side:[611,183],b:[284,305]}
}

function masonry(plan, key, atlas, ground, quality) {
  const pos=[], colors=[], coords=[], indices=[]
  const [aw,ah,tiles]=atlas
  // Isolated white region at the bottom right multiplies vertex colours on
  // the non-photographed wall returns, foundation, cornices and roof slopes.
  const white=[(aw-14)/aw,14/ah]
  const detail = quality!=='low'
  const color = new T.Color()
  const tints = new Map()
  function poly(points, tint, uv, shade=1) {
    const k=pos.length/3
    if(!tints.has(tint)) tints.set(tint,color.set(tint).toArray())
    const [r,g,b]=tints.get(tint)
    points.forEach((v,i)=>{
      pos.push(...v)
      colors.push(r*shade,g*shade,b*shade)
      coords.push(...(uv?.[i] ?? white))
    })
    for(let i=2;i<points.length;i++) indices.push(k,k+i-1,k+i)
  }
  function tex(tile, x, y) {
    const [,u,v,w,h]=tiles[tile]
    const [W,H]=dims[key][tile]
    return [(u+x*w/W)/aw,1-(v+y*h/H)/ah]
  }
  function print(points,tile,[l,t,r,b],shade=1) {
    poly(points, WHITE, [tex(tile,l,t),tex(tile,r,t),tex(tile,r,b),tex(tile,l,b)],shade)
  }
  function roof(ring,h,tint,holes=[]) {
    const vectors=path=>path.map(p=>new T.Vector2(...p))
    const path=[ring,...holes].flat()
    for(const f of T.ShapeUtils.triangulateShape(vectors(ring),holes.map(vectors))) {
      poly(f.map(i=>[path[i][0],h,path[i][1]]), tint)
    }
  }

  function frame(a,b) {
    const w=width(a,b), dx=(b[0]-a[0])/w, dz=(b[1]-a[1])/w
    const at=(x,y,d=0)=>[a[0]+x*dx-d*dz,y,a[1]+x*dz+d*dx]
    const plane=(l,b,r,t,d=0)=>[at(l,t,d),at(r,t,d),at(r,b,d),at(l,b,d)]
    const wall=(l,b,r,t,d,tint,shade=1)=>poly(plane(l,b,r,t,d),tint,null,shade)
    // Four returns of a projecting solid or reveal of an actual hole.
    function rim(l,b,r,t,d0,d1,tint) {
      const from=plane(l,b,r,t,d0), to=plane(l,b,r,t,d1)
      for(let i=0;i<4;i++) {
        const j=(i+1)%4
        poly([from[i],from[j],to[j],to[i]],tint,null,[1,.68,.44,.78][i])
      }
    }
    function box(l,b,r,t,d0,d1,tint,back=false) {
      wall(l,b,r,t,d1,tint)
      rim(l,b,r,t,d0,d1,tint)
      if(back)wall(l,b,r,t,d0,tint,.58)
    }
    // Turn the actual profile, including changing radii and capitals. Not
    // impostors: a grazing view sees the flanks and the spaces between shafts.
    function turn(x,d,profile,tint,n=detail?24:12) {
      const vertex=(angle,[y,r])=>at(x+Math.sin(angle)*r,y,d+Math.cos(angle)*r)
      for(let i=0;i<n;i++) {
        const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n
        const shade=.48+.50*Math.max(0,Math.cos((a+b)*.5+.54))
        for(let j=1;j<profile.length;j++) {
          const lo=profile[j-1],hi=profile[j]
          const ring=[vertex(a,lo),vertex(a,hi),vertex(b,hi),vertex(b,lo)]
          if(lo[1]===0)ring.pop()
          if(hi[1]===0)ring.splice(1,1)
          poly(ring,tint,null,shade*(hi[1]>lo[1]?.63:1))
        }
      }
    }
    // A rectified photograph is sampled by its own wall, not by the camera.
    // Partition a wall around fenestration; there is NO coplanar photo sheet
    // across the holes. The glass sits at -depth and has four solid reveals.
    function skin(tile,l=0,b=0,r=w,t=1,crop=null,depth=0,light=1) {
      const [W,H]=dims[key][tile]
      const [u,v,U,V]=crop||[0,0,W,H]
      const X=x=>l+(x-u)*(r-l)/(U-u),Y=y=>t-(y-v)*(t-b)/(V-v)
      const point=(x,y,z=depth)=>at(X(x),Y(y),z)
      function patch(x0,y0,x1,y1,z=depth,source=null,lightness=light) {
        if(x1<=x0+.0001||y1<=y0+.0001)return
        print(plane(X(x0),Y(y1),X(x1),Y(y0),z),tile,source||[x0,y0,x1,y1],lightness)
      }
      function project(x0,y0,x1,y1,z,tint,source=null,lightness=light) {
        rim(X(x0),Y(y1),X(x1),Y(y0),depth,z,tint)
        patch(x0,y0,x1,y1,z,source,lightness)
      }
      function sheet(open=[],jamb=0xb3a99a) {
        const cuts=[...new Set([v,V,...open.flatMap(o=>[o[1],o[3]])])].sort((a,b)=>a-b)
        for(let i=1;i<cuts.length;i++) {
          const a=cuts[i-1],b=cuts[i]
          const holes=open.filter(o=>o[1]<=a&&o[3]>=b).sort((a,b)=>a[0]-b[0])
          let left=u
          for(const [x0,,x1] of holes) {
            patch(left,a,x0,b)
            left=x1
          }
          patch(left,a,U,b)
        }
        for(const [x0,y0,x1,y1,d=.18,src=null,lum=light] of open) {
          project(x0,y0,x1,y1,depth-d,jamb,src,lum)
          if(detail&&d>.08&&d<.4&&y1<V)box(X(x0)-.035,Y(y1)-.054,X(x1)+.035,Y(y1),depth-.07,depth+.079,jamb)
        }
      }
      return {patch,project,sheet,X,Y,point}
    }
    return {w,at,plane,wall,box,rim,turn,skin}
  }

  const p=plan.p, datum=ground(...p[models[key].edge])
  const base=Math.min(-.25,...p.map(pt=>ground(...pt)-datum-.26))
  const edge=i=>frame(p[i],p[(i+p.length-1)%p.length])
  function shell(h,omit,tint,foot=.16,granite=0x5c5550) {
    p.forEach((_,i)=>{
      const f=edge(i),high=typeof h==='number'?h:h(i)
      f.wall(0,base,f.w,foot,0,granite)
      if(!omit.includes(i))f.wall(0,foot,f.w,high,0,tint,.72+.18*Math.cos(i))
    })
  }
  return {
    p,plan,edge,frame,roof,poly,print,tex,shell,detail,datum,base,
    finish(texture) {
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.setIndex(indices)
      g.computeBoundingSphere()
      const m = new T.MeshBasicMaterial({map:texture??null,vertexColors:true,side:T.DoubleSide,toneMapped:false})
      const mesh=new T.Mesh(g,m)
      mesh.name='square/'+plan.id
      mesh.position.y=datum
      mesh.userData.osm=plan.id
      mesh.castShadow=true
      return mesh
    }
  }
}

function openings(xs, rows, depth=.2) {
  return rows.flatMap(([t,b,r])=>xs.map(x=>[x-r,t,x+r,b,depth]))
}

// Дом Советов. The rotunda and lower rear galleries are *not* on the
// five-storey roof level. Preserve the surveyed internal court.
function soviet({p,plan,frame,edge,roof,poly,tex,shell,detail}) {
  const H=24.71, hall=17.55, gallery=14.85, stone=0x9b816d, plinth=0x464448
  const side=i=>i>=12&&i<=18
  shell(i=>side(i)?H:i===11||i===19?gallery:hall,
    [0,1,2,3,4,5,6,7,8,9,10,11,13,14,15,16,17,19,20],0xb8a790,.12,0x443c36)
  for(const i of [0,9,10,20]) {
    const panel=edge(i)
    for(let j=0;j<4;j++) {
      const t=16.78-j*4.06
      poly(panel.plane(0,t-4.06,panel.w,t),WHITE,[tex('block',106,1),tex('block',106,92),tex('block',49,92),tex('block',49,1)],1.86)
    }
    panel.wall(0,.12,panel.w,.54,0,0x776b5e)
    panel.wall(0,16.78,panel.w,hall,0,0x8c8173)
    for(const [a,b,d] of [[.42,.58,.13],[14.45,14.61,.12],[14.67,14.94,.19],[16.29,16.8,.53]])
      panel.box(0,a,panel.w,b,0,d,0xb7aa9b)
  }
  const h=plan.holes[0]
  roof([...p.slice(11,19),h[3],h[2],h[1],h[0]],H-.02,0x706963)
  roof([p[18],p[19],p[20],...p.slice(0,12),h[0],h[3]],gallery,0x797470)
  roof([...p.slice(0,10),p[20]],hall,0x897e70)
  h.forEach((v,i)=>{
    const f=frame(v,h[(i+1)%4])
    f.wall(0,-.5,f.w,i===3?gallery:H,0,0x918479)
  })
  for(const [a,b] of [[p[11],h[0]],[h[3],p[18]]]) {
    const f=frame(a,b)
    f.wall(0,gallery,f.w,H,0,0x94897c)
  }
  const f=edge(15)
  const X=x=>f.w*x/900
  const Y=y=>.12+(274-y)*(H-.12)/(274-44)
  const strip=(a,b,d)=>f.skin('f',X(a),Y(274),X(b),Y(44),[a,44,b,274],d)
  const piers=[26,56.5,86,810.5,841.5,873]
  // Bands across the image centre stand proud of the two end bays; the
  // masonry and the granite courses change depth independently.
  const ledges=[[0,102,0],[102,799,1.63],[799,900,0]]
  for(const [l,r,d] of ledges) {
    const wall=strip(l,r,d), mid=l===102
    if(mid) f.rim(X(l),.12,X(r),H,0,d,stone)
    const xs=mid?[135.5,169.5,204.5,239,273,307.5,342.5,377,412.5,448,482.5,518,553,588.5,623.5,658.5,693.5,728,763]:piers.filter(x=>x>l&&x<r)
    const cut=openings(xs,mid?[[84,105,7.3],[122,143,7.3],[159,180,7.2]]:[[87,108,6],[124,145,6],[161,181,6]],.21)
    // The free-standing monument and shrubs in sov-7 are deliberately
    // excluded. Sample the neighbouring opening on the same elevation.
    if(mid)cut.find(o=>o[0]>470&&o[0]<481&&o[1]===159)[5]=[440.8,159,455.2,180]
    wall.patch(l,44,r,53)
    const upper=f.skin('f',X(l),Y(188),X(r),Y(53),[l,53,r,188],d)
    upper.sheet(cut,0x907963)
    if(mid) {
      // Reconstruct foreground-occluded brick between the two openings.
      for(const [a,b,c,e] of [[464,146,500,159],[464,159,475.3,180],[489.7,159,500,180],[464,180,500,188]])
        upper.patch(a,b,c,e,d+.012,[a-35,b,c-35,e])
    }
    const black=mid?span(19,135,34.87):xs
    // Ground-floor relief is divided into individual bays, so a car, flag or
    // tree cannot become an upright part of the end wall in a side view.
    black.forEach((x,i)=>{
      if(mid&&i>=8&&i<=10)return
      const a=i===0?l:mid&&i===11?508.5:(black[i-1]+x)/2
      const z=i===black.length-1?r:mid&&i===7?387:(black[i+1]+x)/2
      const s=[237,343,692,762,237,692,343][i%7]
      const bay=f.skin('f',X(a),Y(264),X(z),Y(188),[s-16.75,188,s+16.75,259],d)
      bay.sheet(openings([s],[[199,217,7.2],[236,255,7.1]],.23),plinth)
    })
    f.wall(X(l),.12,X(r),Y(264),d,0x625149)
    for(const [a,b,z] of [[53,65,.58],[75,82,.19],[188,192,.16]])
      wall.project(l,a,r,b,d+z,stone)
    f.box(X(l),Y(265),X(r),Y(263),d,d+.09,0x595253)
    if(mid&&detail)for(let i=1;i<xs.length;i++) {
      const x=(xs[i-1]+xs[i])/2
      wall.project(x-9,83,x+9,182,d+.095,stone,x>455&&x<510?[422,83,440,182]:null)
      wall.project(x-10.7,81.4,x+10.7,84,d+.21,stone)
    }
  }
  // Stepped pediment. Actual outline, hence no alpha mask or patch of sky.
  const steps=[[102,42],[122,42],[353,27],[353,21],[387,21],[387,11],[399,11],[399,5],[418,5],[418,1],[479,1],[479,5],[498,5],[498,11],[509,11],[509,21],[544,21],[544,27],[768,42],[799,42]]
  const ped=f.skin('f',0,Y(274),f.w,Y(44),[0,44,900,274],1.63)
  for(let i=1;i<steps.length;i++) {
    const [a,y]=steps[i-1],[b,v]=steps[i]
    poly([ped.point(a,y),ped.point(b,v),ped.point(b,v,-.95),ped.point(a,y,-.95)],0x70665d)
    if(b>a) {
      const face=[ped.point(a,y),ped.point(b,v),ped.point(b,44),ped.point(a,44)]
      poly(face,WHITE,[tex('f',a,y+1),tex('f',b,v+1),tex('f',b,44),tex('f',a,44)])
      poly([ped.point(a,y,-.95),ped.point(b,v,-.95),ped.point(b,44,-.95),ped.point(a,44,-.95)],stone)
    }
  }
  for(const x of [102,799])poly([ped.point(x,42),ped.point(x,44),ped.point(x,44,-.95),ped.point(x,42,-.95)],stone)
  const portal=strip(387,508.5,2.4)
  f.rim(X(387),Y(263),X(508.5),Y(182),1.63,2.4,0x6a594c)
  const port=f.skin('f',X(387),Y(260),X(450),Y(182),[387,182,450,260],2.4)
  port.sheet([[403,200,420,220,.28],[403,236,420,259,.28]],plinth)
  // Opposite granite return is hidden behind the foreground monument.
  const port2=f.skin('f',X(450),Y(260),X(508.5),Y(182),[387,182,445.5,260],2.4)
  port2.sheet([[408,200,425,220,.28,[403,200,420,220]],[408,236,425,259,.28,[403,236,420,259]]],plinth)
  portal.project(428,182,467,235,2.51,0x624a40,[428,182,460,235])
  f.box(X(428),Y(263),X(467),Y(235),2.3,2.52,0x584239)
  f.skin('door',X(438),Y(264),X(458),Y(235),[32,16,62,41],2.53).sheet()
  f.box(X(386),Y(185),X(510),Y(181),1.56,2.73,0x594a44)
  for(let i=0;i<7;i++)f.box(X(371),0,X(524),1.19-.17*i,.5,3.8+.41*i,0x81766d)
  f.turn(X(448),.18,[[29.22,.47],[30.1,.33],[30.36,.1],[38.1,.061],[38.16,0]],0x625748,12)

  for(const i of [14,16,13,17]) {
    const side=edge(i),ne=i===14,sw=i===16
    const n=ne||sw?9:3, upper=9.31
    // Do not divide the entire wing into equal bays. The two blank ends
    // were measured separately on the rectified flank (sov-6 and sov-15).
    const margin=sw?[72/668,55/668]:ne?[65/712,24/712]:[0,0]
    const start=margin[0]*side.w,end=(1-margin[1])*side.w
    if(sw||ne)for(const [l,r] of [[0,start],[end,side.w]]) {
      side.skin('ne',l,upper,r,H,[1,1,29,114],0,sw?.35:.66).sheet()
      side.skin('ne',l,.12,r,upper,[3,114,14,176],0,sw?.84:1).sheet()
    }
    // Two distinct side registrations. Replace only the occluded spans,
    // from another window of that same elevation.
    for(let j=0;j<n;j++) {
      const l=start+j*(end-start)/n,r=start+(j+1)*(end-start)/n
      const tile=sw?'sw':ne?'ne':'wing'
      const x=sw?[143,174,205,234,265,292,143,205,264][j]:ne?[49,82,115,148,220,254,82,114,221][j]:j%2?54:22
      const a=sw?14.6:16
      const source=[x-a,1,x+a,sw?111:114]
      const u=side.skin(tile,l,upper,r,H,source,0,sw?.26:ne?.66:1)
      u.sheet(openings([x],sw?[[30,46,5.9],[59,75,5.9],[88,104,5.9]]:[[32,49,6],[61,78,6],[92,108,6]]),stone)
      const s=[116,152,218,255,290,327][j%6]
      const granite=side.skin('ne',l,.12,r,upper,[s-16.5,114,s+16.5,176],0,sw?.84:1)
      granite.sheet(openings([s],[[123,136,4.7],[154,166,4.8]]),plinth)
    }
    for(const [a,t,d,c] of [[upper-.14,upper+.13,.14,0x5c5148],[H-1.6,H-1.22,.44,0x786653],[H-.15,H,.1,0x766c61]])side.box(0,a,side.w,t,0,d,c)
  }
  // Each rear bay is projected onto its own chord of the semi-circular
  // assembly hall. Follow the OSM polygon, subdividing the eight measured
  // chords instead of replacing its outline with a rectangle.
  const arc=p.slice(0,9).reverse()
  const L=arc.slice(1).map((v,i)=>width(arc[i],v))
  const length=L.reduce((a,b)=>a+b)
  const along=t=>{
    let s=t*length
    for(let i=0;i<L.length;i++) {
      if(s<=L[i]||i===L.length-1)return arc[i].map((x,k)=>x+(arc[i+1][k]-x)*s/L[i])
      s-=L[i]
    }
  }
  const balustrade=[]
  for(let i=0;i<13;i++) {
    const a=along(i/13),b=along((i+1)/13),rot=frame(a,b),w=rot.w
    balustrade.push(a)
    if(i===12)balustrade.push(b)
    if(i>=5&&i<=7) {
      const x=[74,166,255][i-5]
      rot.skin('rot',0,.12,w,hall,[x-45,35,x+45,249]).sheet([[x-21,101,x+21,146,.22],[x-21,197,x+21,249,.4]],0xcebead)
      rot.skin('rot',0,hall,w,hall+1.93,[x-45,2,x+45,35]).sheet()
    } else {
      const left=i<5,tile=left?'left':'right'
      const x=left?[110,180,248,112,180][i]:[96,217,95,217,96][i-8]
      rot.skin(tile,0,1.05,w,hall,[x-30,1,x+30,196]).sheet([[x-14,62,x+14,108,.23],[x-14,157,x+14,195,.23]],0xd0c3b0)
      rot.wall(0,.12,w,1.05,0,0x928879)
      rot.wall(0,hall,w,hall+.69,0,0xcabda6)
    }
    rot.box(-.34,.12,.34,13.7,-.14,.28,0xddd4c6)
    rot.box(-.46,13.68,.46,14.12,-.1,.46,0xd3c7b4)
    rot.box(-.05,16.66,w+.05,17.15,-.1,.58,0x918478)
    rot.box(-.08,.12,w+.08,.45,0,.24,0x776a5d)
  }
  const cx=(arc[0][0]+arc[8][0])/2,cz=(arc[0][1]+arc[8][1])/2
  for(let i=1;i<balustrade.length;i++) {
    const a=balustrade[i-1],b=balustrade[i]
    const height=hall+(i>=6&&i<=8?1.93:.69)
    poly([[a[0],height,a[1]],[b[0],height,b[1]],[cx,20.3,cz]],0x89847d,null,.94+.15*Math.cos(i*.5))
  }
  const axis=frame(arc[0],arc[8])
  axis.turn(axis.w/2,0,[[19.78,2.45],[20.56,2.41],[20.84,2.72],[21.21,1.5],[21.26,0]],0x605e5a)
  axis.turn(axis.w/2,0,[[21,.06],[23.87,.04],[23.93,0]],0x675f50,8)
  for(const i of [12,18]) {
    const turn=edge(i)
    for(const [a,t,c] of [[.12,9.3,plinth],[9.3,H,stone]])turn.wall(0,a,turn.w,t,.017,c)
    turn.box(0,9.26,turn.w,9.44,0,.19,0x63564a)
    turn.box(0,H-1.6,turn.w,H-1.24,0,.42,0x776452)
  }
  for(const i of [11,19]) {
    const bay=edge(i)
    bay.skin('arch',0,.12,bay.w,gallery,[0,14,86,159]).sheet([[10,35,23,57,.2],[58,35,72,57,.2],[10,77,23,100,.2],[58,77,72,100,.2],[10,127,23,149,.2],[48,126,86,159,2.9]],plinth)
  }
}

// Ленина, 39. The clock stands *in front of* the truncated metal roof.
// Its silhouette, stair, spheres and rail are geometric, no painted sky.
function bank({p,edge,roof,shell,poly,print,tex,detail}) {
  const H=17.43,low=14.32, ivory=0xe7d9bb, green=0x6c773e, brass=0x504d40
  const f=edge(4),l=edge(5),r=edge(3)
  shell(low,[3,4,5],0xb8ae96,.11)
  const X=x=>x*f.w/500, Y=y=>.11+(607-y)*(H-.11)/(607-116)
  const frame=f.skin('f',0,.11,f.w,H,[0,116,500,607])
  const windows=[[62,164,88,218],[146,170,184,227],[227,170,272,223],[318,170,358,227],[418,164,443,218],
    [52,307,94,442],[145,329,190,441],[219,314,285,440],[315,326,362,439],[414,307,455,441],
    [35,519,99,585],[140,498,190,585],[217,498,287,585],[315,498,362,585],[405,518,470,584]]
  frame.sheet(windows,0xbaa783)
  for(const x of [18,121,385,486]) {
    frame.project(x-11.7,366,x+11.7,606,.34,green)
    frame.project(x-13,244,x+13,371,.48,ivory)
    frame.project(x-14.4,245,x+14.4,280,.66,green)
    frame.project(x-12,156,x+12,244,.25,ivory)
    if(detail)for(const d of [-.21,0,.21])f.box(X(x)+d-.022,Y(351),X(x)+d+.022,Y(287),.46,.51,0xd7c7a6)
  }
  for(const x of [205,300])frame.project(x-10,149,x+10,244,.23,ivory)
  for(const y of [122,449,480])frame.project(0,y-3,500,y+3,.17,ivory)
  // Three panes of a curved projecting oriel; each pane retains its
  // own reprojected source. The shallow vault follows twelve chords.
  const bow=x=>.2+.65*(1-((x-253)/112)**2)
  const head=x=>245+18*((x-253)/112)**2
  for(let i=0;i<12;i++) {
    const a=141+i*224/12,b=a+224/12,front=(x,offset=0)=>f.at(X(x),Y(head(x)+offset),bow(x)+.11)
    const rear=x=>f.at(X(x),Y(head(x)),0)
    poly([front(a),front(b),rear(b),rear(a)],ivory)
    poly([front(a,0),front(b,0),front(b,26),front(a,26)],WHITE,
      [tex('f',a,head(a)),tex('f',b,head(b)),tex('f',b,head(b)+26),tex('f',a,head(a)+26)])
    const bot=(x,d)=>f.at(X(x),Y(446),d)
    poly([front(a,26),front(b,26),bot(b,bow(b)),bot(a,bow(a))],WHITE,
      [tex('f',a,head(a)+26),tex('f',b,head(b)+26),tex('f',b,446),tex('f',a,446)])
    poly([bot(a,bow(a)),bot(b,bow(b)),bot(b,0),bot(a,0)],0xab9b80)
  }
  for(const x of [141,365])f.rim(X(x)-.012,Y(446),X(x)+.012,Y(head(x)),0,.3,ivory)
  for(const x of [141,191,217,253,289,314,365]) {
    f.box(X(x)-.034,Y(447),X(x)+.034,Y(318),bow(x)-.05,bow(x)+.045,ivory)
    if(x===191||x===314)f.box(X(x)-.09,Y(449),X(x)+.09,Y(309),bow(x)-.07,bow(x)+.08,0xe9d7ac)
  }
  f.box(X(135),Y(451),X(372),Y(445),0,.92,0xcbbb98)
  // Swept silhouette of the raised clock gable.
  const line=[[116,83],[135,83],[153,80],[171,73],[192,61],[198,58],[215,45],[230,36],[240,32],[252,30],[264,32],[276,36],[293,46],[309,60],[335,75],[363,85],[389,85]]
  for(let i=1;i<line.length;i++) {
    const [x,t]=line[i-1],[u,v]=line[i],at=(x,y,d)=>f.at(X(x),Y(y),d)
    poly([at(x,t,.28),at(u,v,.28),at(u,117,.28),at(x,117,.28)],WHITE,
      [tex('f',x,t),tex('f',u,v),tex('f',u,117),tex('f',x,117)])
    poly([at(x,t,.28),at(u,v,.28),at(u,v,-.35),at(x,t,-.35)],0x786f55)
    poly([at(x,t,-.35),at(u,v,-.35),at(u,117,-.35),at(x,117,-.35)],0xbaa784)
  }
  for(const [x,y] of [[127,81],[206,39],[298,39],[379,81]]) {
    f.box(X(x)-.38,H,X(x)+.38,Y(y),-.45,.45,ivory,true)
    const radius=y===39?.35:.27
    f.turn(X(x),0,span(9,-Math.PI/2,Math.PI/8).map(a=>[Y(y)+radius*(1+Math.sin(a)),Math.abs(Math.cos(a))<1e-8?0:Math.cos(a)*radius]),0xeeddb1,16)
  }
  f.turn(.19,-.12,[[.25,.25],[.72,.29],[5.3,.24],[5.71,.31],[16.4,.28],[17.31,.41]],ivory)
  f.turn(f.w-.22,-.13,[[.25,.27],[.72,.3],[5.3,.25],[5.71,.35],[16.4,.28],[17.31,.41]],ivory)
  const wing=l.skin('l',l.w*147/345,.11,l.w,low,[147,6,345,344])
  const ox=[186,283]
  wing.sheet(openings(ox,[[146,205,23.5],[251,321,24]],.24),0xcabe9d)
  // The leftmost bay lies behind a tree. Use the clean middle bay rather
  // than embedding a photographed tree flat on the building.
  const restored=l.skin('l',0,.11,l.w*147/345,low,[195,6,342,344])
  restored.sheet(openings([283],[[146,205,23.5],[251,321,24]],.24),ivory)
  for(const x of [32,128,227,326]) {
    l.box(l.w*x/345-.33,.11,l.w*x/345+.33,6.42,0,.42,green)
    l.box(l.w*x/345-.26,6.42,l.w*x/345+.26,11.02,0,.43,ivory)
    l.box(l.w*x/345-.47,10.38,l.w*x/345+.47,11.21,0,.56,0x8c935c)
  }
  // Right-hand round window, fluted pilasters and canopied doorway.
  const end=10.4
  const right=r.skin('r',0,.11,end,H,[0,4,224,370])
  right.sheet([[100,47,137,77,.26],[101,169,143,254,.25],[88,296,164,370,.62]],0x818478)
  for(const x of [1.25,8.48]) {
    r.box(x-1.13,.13,x+1.13,4.27,0,.39,0x77865a)
    r.box(x-.83,4.27,x+.83,13.07,0,.41,0xe7e5df)
    r.box(x-.98,11.15,x+.98,13.29,0,.57,0xe7e4da)
    if(detail)for(const d of [-.52,-.26,0,.26,.52])r.box(x+d-.045,5.63,x+d+.045,9.61,.39,.45,0xc3bfb3)
  }
  // Exclude the lamp post and traffic sign occluding the original window.
  right.patch(39,81,90,134,.043,[62,109,78,129])
  right.patch(82,82,163,148,.057,[62,109,78,129])
  right.patch(133,144,167,241,.073,[153,171,160,222])
  r.box(4.3,14.01,6.99,14.1,.05,.22,0xcacaba)
  r.box(3.43,10.48,7.18,10.61,.05,.21,0xcacaba)
  r.box(4.26,5.13,6.83,10.06,-.29,.08,0xbeb8a9)
  for(const x of [4.78,5.56,6.36]) {
    r.skin('r',x-.321,5.21,x+.321,9.81,[99,175,111,250],.105).sheet()
    r.box(x-.36,5.14,x-.29,9.81,.06,.15,ivory)
  }
  for(const y of [6.15,8.24,9.68])r.box(4.31,y,6.8,y+.082,.07,.17,ivory)
  r.box(4.99,4.04,6.31,5.35,0,.15,0xdedbcf)
  const center=5.56
  r.box(center-1.82,.09,center+1.82,3.8,-.4,.055,0x524637)
  for(const x of [3.04,7.74])r.box(x-.61,.11,x+.62,4.27,0,.24,0x818860)
  for(const x of [4.19,6.93])r.box(x-.12,.13,x+.12,3.64,.04,.28,0x9a8b6a)
  for(const x of [center-.62,center+.62])r.box(x-.51,.48,x+.51,3.36,.05,.11,0x454239)
  for(const x of [center,center-1.17,center+1.17])r.box(x-.035,.13,x+.035,3.48,.06,.17,0x806950)
  for(let i=0;i<12;i++) {
    const canopy=(a,d)=>r.at(center+2.06*Math.cos(a),3.7+.92*Math.sin(a),d)
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12
    poly([canopy(a,0),canopy(a,1.58),canopy(b,1.58),canopy(b,0)],0x485649,null,.6+.4*Math.sin(a))
  }
  for(let i=0;i<11;i++) {
    const a=end+i*(r.w-end)/11,b=end+(i+1)*(r.w-end)/11
    const wing=r.skin('side',a,.11,b,low,[18,7,83,299],0,.88)
    wing.sheet(openings([53],[[30,70,15],[134,188,16.5],[239,285,14.3]]),0xc7c5b7)
    wing.patch(68,230,83,299,.023,[21,230,34,299])
  }
  r.box(end,low-.46,r.w,low,0,.43,0xcfccbf)
  r.box(end,low-4.1,r.w,low-3.87,0,.21,0xd9d3c9)
  roof(p,low,0x586952)
  f.box(.34,low,f.w-.43,H,-end,-.53,0xc4bda9,true)
  f.box(.06,H-.11,f.w,H,-end,-.22,0xc4bda9)
  const slope=(a,b,c,d,shade=1)=>{
    const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
    const n=detail?Math.ceil(Math.hypot(c[0]-d[0],c[2]-d[2])/1.86):6
    for(let i=0;i<n;i++)print([mix(a,b,i/n),mix(a,b,(i+1)/n),mix(d,c,(i+1)/n),mix(d,c,i/n)],'roof2',[2,1,98,72],shade)
  }
  const ridge=[f.at(6.78,22.57,-3.12),f.at(11.31,22.57,-3.12),f.at(11.31,22.57,-7.56),f.at(6.78,22.57,-7.56)]
  const eave=[f.at(2.84,H,-.2),f.at(15.27,H,-.2),f.at(15.27,H,-12.1),f.at(2.84,H,-12.1)]
  poly(ridge,0x577657)
  for(let i=0;i<4;i++){const j=(i+1)%4;slope(ridge[i],ridge[j],eave[j],eave[i],[1,.84,.59,.78][i])}
  slope(r.at(end,16.38,-7.2),r.at(r.w-2.8,16.38,-7.2),r.at(r.w,low),r.at(end,low),.74)
  slope(r.at(r.w-2.8,16.38,-7.2),r.at(end,16.38,-7.2),r.at(end,low,-14.5),r.at(r.w,low,-14.5),.59)
  if(detail)for(const [a,b,y,z] of [[0,4.23,H,-.04],[14.17,f.w,H,-.04],[6.76,11.31,22.57,-3.10]]) {
    for(let i=0;i<18;i++)f.box(a+(b-a)*i/17-.018,y,a+(b-a)*i/17+.018,y+.74,z-.06,z,brass,true)
    for(const dy of [.13,.68])f.box(a,y+dy,b,y+dy+.047,z-.07,z+.01,brass,true)
  }
}

// Главпочтамт. Open the two loggias, then turn the columns individually.
// The perspective image of the colonnade is never stretched across its gap.
function post({p,edge,roof,shell,poly,print,detail}) {
  const H=16.48, low=14.85, base=5.1, soffit=14.47, K=19.84
  const ivory=0xefe3c9,plaster=0xd4c19e
  const f=edge(12),r=edge(11),a=f.w-20.56
  shell(low,[0,9,10,11,12],0xccba9a,.12,0x645f56)
  roof(p,low,0x88847b)
  function portico(wall,x,main) {
    const [tile,W,yt,yb,yl,yh,left,right,foot] = main?
      ['main',412,6,40,171,231,102,312,246]:['east',496,1,42,242,319,115,365,350]
    const end=x+20.56
    const X=n=>x+20.56*n/W
    const top=wall.skin(tile,x,soffit,end,H,[0,yt,W,yb])
    top.sheet()
    if(main)top.patch(0,yt,53,yb,.025,[353,yt,406,yb])
    const wing=(u,v,L,R)=>{
      wall.skin(tile,X(u),base,X(v),soffit,[L,yb,R,yl]).sheet()
    }
    if(main)wing(0,left,315,412)
    else wing(0,left,0,left)
    wing(right,W,right,W)
    const w=wall.skin(tile,x,.76,end,base,[0,yl,W,yh])
    if(main) {
      w.sheet(openings([84,143,261,321],[[184,215,10.4]]),0xbfac99)
      w.patch(0,171,51,231,.014,[353,171,404,231])
      // Projecting rusticated entrance and pediment.
      w.project(161,172,244,231,.75,0xa06d5d)
      const fx=203
      for(const s of [-1,1]) {
        const c=X(fx+s*31)
        wall.turn(c,.61,[[.15,.62],[.74,.61],[.82,.54],[4.12,.54],[4.37,.61],[4.68,.64],[5,.53]],0xc28472,16)
        for(let i=0;i<4;i++)wall.turn(c,.61,[[1.27+.79*i,.54],[1.35+.79*i,.57],[1.39+.79*i,.54]],0xe4c6b6,16)
      }
      wall.skin('entry',X(187),.32,X(220),3.49,[45,42,78,101],.79).sheet()
      wall.box(X(156),4.97,X(250),5.28,0,1.53,ivory,true)
      poly([wall.at(X(156),5.28,1.47),wall.at(X(203),6.4,1.47),wall.at(X(250),5.28,1.47)],0x766856)
      for(const sx of [156,250]) {
        const at=(x,y,d)=>wall.at(X(x),y,d)
        poly([at(sx,5.25,1.59),at(sx,5.25,0),at(203,6.55,0),at(203,6.55,1.59)],0x917567)
        poly([at(sx,5.25,1.59),at(sx,5.46,1.59),at(203,6.76,1.59),at(203,6.55,1.59)],ivory)
      }
      for(let i=0;i<3;i++)wall.box(X(176),0,X(231),.42-i*.14,0,1.31+i*.39,0x776b5f)
    } else {
      w.sheet(openings([104,174,243,316,389],[[263,307,11.3]]),0xe3c8b3)
      w.patch(130,242,161,319,.012,[205,242,236,319])
      w.patch(161,242,189,319,.014,[230,242,258,319])
    }
    wall.skin(tile,x,.12,end,.76,[main?355:190,yh,main?407:452,foot]).sheet()
    // Back wall, its openings and balcony returns, independent of the shafts.
    const A=X(left),B=X(right),D=-2.36
    wall.rim(A,base,B,soffit,0,D,plaster)
    for(let i=0;i<3;i++) {
      const l=A+(B-A)*i/3,u=A+(B-A)*(i+1)/3
      wall.skin('main',l,base,u,soffit,[193,46,218,150],D,main?.88:.81)
        .sheet(openings([205],[[72,98,10.7],[123,149,10.7]],.19),0x897456)
    }
    for(let i=0;i<4;i++) {
      const c=A+.93+(B-A-1.86)*i/3
      wall.box(c-.7,base,c+.7,base+.79,-1.62,.31,0xcbbb9d,true)
      wall.turn(c,-.56,[[5.87,.74],[6.02,.74],[6.05,.65],[6.14,.6],[6.22,.65],[6.32,.62],
        [6.34,.565],[9.2,.55],[13.88,.49],[13.94,.56],[14.06,.53],[14.17,.65],[14.33,.68]],main?0xefece5:0xfff0cc)
      wall.box(c-.78,14.31,c+.78,soffit,-1.63,.43,ivory,true)
    }
    wall.box(A,base+.68,B,base+.83,-.59,.18,0xeddfc5,true)
    wall.box(A,base-.12,B,base+.1,-.38,.21,ivory)
    if(detail)for(let i=0;i<=36;i++){
      const c=A+i*(B-A)/36
      wall.turn(c,-.16,[[base,.064],[base+.21,.097],[base+.47,.033],[base+.62,.059],[base+.75,.05]],ivory,8)
    }
    wall.box(x,base-.14,end,base+.04,0,.24,ivory)
    wall.box(x-.29,H-.24,end+.29,H,0,.56,0xe3d6c3)
    for(let i=0;i<15;i++) {
      const c=x+2.42+1.12*i
      wall.box(c-.12,H-1.41,c+.12,H-.21,0,.34,ivory)
    }
  }
  portico(f,a,true)
  portico(r,0,false)
  f.box(a,low,f.w-.29,H,-20.56,-.16,0xcdbb9e,true)
  f.box(a,H-.043,f.w,H,-20.56,-.045,0x897e68)
  // The smaller clerestory is set behind both cornices, not on their plane.
  f.box(a+2.15,H,f.w-2.32,K,-18.41,-2.26,0xd4bb94,true)
  const clerestory=(wall,start,tile)=>{
    const x=start+2.15
    const width=16.26,half=width/2
    for(const sign of [-1,1]) {
      const U=x+half
      // Only use the unobscured half of each arch. No foreground sculpture
      // is baked into the masonry or represented as a flat cutout.
      const band=tile==='top'?[141,4,256,77]:[112,5,1,80]
      const [u,v,w,y]=band
      print(wall.plane(U,H,U+sign*half,K,-2.12),tile,[u,v,w,y])
    }
    wall.box(x-.61,K-.25,x+width+.61,K,-2.36,-1.53,ivory)
    for(let i=0;i<12;i++){
      const c=x+.32+i*1.41
      wall.box(c-.15,K-.61,c+.15,K-.21,-2.16,-1.71,0xe0cfa8)
    }
  }
  clerestory(f,a,'top')
  clerestory(r,0,'lintel')

  function row(wall,x,u,n,style) {
    const width=(u-x)/n
    for(let i=0;i<n;i++) {
      const l=x+i*width,r=l+width
      if(style==='long') {
        const c=i%3===0?36:71
        wall.skin('long',l,4.23,r,low,[c-16,3,c+16,138]).sheet(openings([c],[[26,54,6.6],[89,120,6.4]]),0xc4a788)
      } else if(style==='last') {
        wall.skin('last',l,4.23,r,low,[46,2,75,151]).sheet(openings([59],[[39,68,4.3],[104,137,4.7]]),0xc8b68c)
      } else if(style==='end') {
        wall.skin('end',l,8.85,r,low,[17,1,65,75]).sheet([[39,35,54,61,.19]],ivory)
        wall.skin('long',l,4.23,r,8.85,[56,75,86,138]).sheet(openings([71],[[89,120,6.4]]),ivory)
      } else {
        const c=i%2?78:133
        wall.skin('short',l,4.23,r,low,[c-24,3,c+25,149]).sheet(openings([c],[[36,65,7.3],[90,132,7.3]]),ivory)
      }
      const c=i%2?84:137
      wall.skin('short',l,.56,r,4.23,[c-19,151,c+21,193]).sheet(openings([c],[[162,191,5.8]]),0xcdab93)
      wall.wall(l,.12,r,.56,0,0x837366)
      if(style==='last') {
        wall.turn(l+.29,.23,[[4.28,.37],[4.74,.41],[4.83,.32],[12.63,.29],[12.87,.43],[13.16,.41]],0xf4ddae)
      } else if(detail)wall.box(l,4.23,l+.18,13.53,0,.14,0xdac6a0)
    }
    for(const [a,b,d] of [[4.13,4.29,.21],[low-.86,low-.71,.21],[low-.27,low,.43]])wall.box(x,a,u,b,0,d,ivory)
  }
  row(f,0,a,16,'long')
  row(r,20.56,r.w,6,'short')
  const near=edge(0),last=edge(9)
  row(near,0,near.w,3,'end')
  row(last,0,last.w,3,'last')
  for(const j of [10,13]) {
    const wall=edge(j)
    wall.skin('short',0,.12,wall.w,4.23,[110,151,124,193],.02,.86).sheet()
    wall.skin('short',0,4.23,wall.w,low,[98,2,114,148],.02,.85).sheet()
    wall.box(0,4.19,wall.w,4.28,0,.23,ivory)
    wall.box(0,low-.27,wall.w,low,0,.43,ivory)
  }
}

// Академический театр. The forecourt stair is outside the OSM wall.
// Transparent-looking panes use local reflections recorded in the photograph;
// they are opaque at runtime, with recessed physical glass and real mullions.
function theatre({p,edge,roof,shell,poly,print,tex,detail}) {
  const H=13.45, stage=1.68, ceiling=12.52, D=-5.92
  const ivory=0xefe9db, glass=0x403e3b, trim=0x888078
  const f=edge(1), X=x=>x*f.w/943
  shell(H,[0,1,2],0xbcb2a2,stage,0x897c6c)
  roof(p,H,0x8e8881)
  for(const [a,b] of [[0,16],[927,943]]) f.skin('f',X(a),stage,X(b),H,[a,3,b,242]).sheet()
  f.skin('f',X(16),ceiling,X(927),H,[16,2,927,20]).sheet()
  f.box(0,stage-.12,f.w,stage,D-.2,.55,0xbfb39f)
  // Under the portico the soffit curves from the outer beam to the glazing.
  for(let i=0;i<14;i++){
    const a=i/14,b=(i+1)/14
    const under=(x,u)=>f.at(X(x),ceiling-.37*Math.sin(Math.PI*u/2),D*u)
    print([under(16,a),under(927,a),under(927,b),under(16,b)],'f',[16,23+43*a,927,23+43*b],1-.23*a)
  }
  for(const x of [198,332,464,597,730])f.box(X(x)-.29,H-.59,X(x)+.29,H-.15,-.05,.31,0xbeb7aa)
  for(const s of [.78,f.w-.79]) {
    f.box(s-.07,stage,s+.07,ceiling,D,0,ivory,true)
    const inner=s<2?s+.075:s-.075
    print([f.at(inner,ceiling,0),f.at(inner,ceiling,D),f.at(inner,stage,D),f.at(inner,stage,0)],'stone',[5,3,111,58],.82)
  }

  // Glass panels hidden by the sign are completed from the neighbouring
  // dark panes. The entrance, its slab and the metal letters are separate.
  // The atlas is a crop shot from one side. Its pixel widths are not
  // ground-plan widths: a second, almost frontal view (theatre-9) shows
  // the drums flank the portal rather than leaning to the right of it.
  // Keep the source UVs and move just the surveyed glazing, entrance
  // and drums. Forecourt and stair heights must remain on the nav profile.
  const drumLeft=55,drumRight=220
  const screen=x=>{
    if(x<=82)return X(16+(x-16)*(drumLeft-16)/66)
    if(x<=265)return X(drumLeft+(x-82)*(drumRight-drumLeft)/183)
    if(x<=744)return X(drumRight+(x-265)*(943-2*drumRight)/479)
    if(x<=883)return X(943-drumRight+(x-744)*(drumRight-drumLeft)/139)
    return X(943-drumLeft+(x-883)*(drumLeft-16)/44)
  }
  const widths=[38,82,265,299,336,373,410,448,488,525,562,599,636,673,710,744,883,927]
  for(let i=1;i<widths.length;i++) {
    const a=widths[i-1],b=widths[i]
    if(b-a>55) {
      f.wall(screen(a),stage,screen(b),ceiling,D,glass)
      continue
    }
    const l=i===1?.79:screen(a),r=screen(b)
    f.skin('f',l,stage,r,ceiling-.34,[a,80,b,244],D,.93).patch(a,80,b,135)
    const source=i%2?[674,178,707,243]:[270,178,297,243]
    if(i===1||i===widths.length-1)f.skin('f',l,stage,r,8.69,[a,135,b,244],D).sheet()
    else f.skin('f',l,stage,r,8.69,source,D,.8).sheet()
    f.box(r-.019,stage,r+.019,ceiling-.22,D,D+.064,trim)
  }
  for(const y of [2.26,5.72,7.77,10.06])f.box(.74,y,f.w-.74,y+.041,D,D+.078,trim)
  f.box(.74,stage,f.w-.74,2.24,D,D+.09,0x928780)

  // Curved white flanking drums. UV follows the frontal projection, not the
  // length of the arc, so the relief does not stretch halfway around the rim.
  for(const [a,b] of [[82,265],[744,883]]) {
    const cx=(screen(a)+screen(b))*.5, rx=(screen(b)-screen(a))*.5, n=detail?36:20
    // The oblique view (theatre-8) shows a broad relief face and rounded
    // returns. The section between the glass and front is an estimate.
    const depth=angle=>D+5.02*Math.pow(1-Math.cos(angle)**4,.25)
    const v=(angle,y)=>f.at(cx-rx*Math.cos(angle),y,depth(angle))
    const u=angle=>a+1+(b-a-2)*(1-Math.cos(angle))*.5
    for(let i=0;i<n;i++) {
      const t=i*Math.PI/n,s=(i+1)*Math.PI/n
      const texY=t=>76-8*Math.cos(t)*(a===82?1:-1)
      poly([v(t,ceiling),v(s,ceiling),v(s,stage),v(t,stage)],WHITE,
        [tex('f',u(t),texY(t)),tex('f',u(s),texY(s)),tex('f',u(s),242),tex('f',u(t),242)],.86+.12*Math.sin(t+.46))
    }
  }
  // The entry and projecting sign share the centreline; their differing
  // apparent offsets in the source shot were caused by parallax.
  const entry=x=>X(x-24.5),sign=x=>X(x-18)
  f.rim(entry(364),stage,entry(628),4.97,D,-2.12,0xb0a595)
  const door=f.skin('door',entry(364),stage,entry(628),4.98,[1,1,237,62],-2.12)
  door.sheet([[10,10,224,61,.19]],ivory)
  // Give door frames and pulls their own depth in a pedestrian view.
  for(const x of [390,411,431,467,501,532,559,583,606])f.box(entry(x)-.032,stage,entry(x)+.032,4.52,-2.34,-2.11,0xd4cabb)
  if(detail)for(const x of [406,415,578,587])f.box(entry(x)-.025,stage+.77,entry(x)+.025,stage+1.41,-2.33,-2.025,0xdccbb9)
  f.box(sign(310),5.58,sign(669),7.07,D,-.16,0xd0c3b0,true)
  f.skin('sign',sign(310),5.6,sign(669),7.03,[2,1,447,44],-.144).sheet()
  f.box(sign(312),5.48,sign(667),5.62,D,-.19,0xa69680)
  for(const x of [375,438,552,614])f.box(sign(x)-.113,4.93,sign(x)+.113,5.58,-3,-2.7,trim,true)
  for(let i=0;i<10;i++) {
    const y=stage*(1-i/10),d=.55+.47*i
    f.box(.12,-.055,f.w-.12,y,0,d,0x9b8973)
    for(let j=0;j<4;j++) {
      const l=.13+(f.w-.26)*j/4,h=.13+(f.w-.26)*(j+1)/4
      const source=[1,1+i%8,192,2+i%8]
      print(f.plane(l,y-.163,h,y,d+.006),'stair',source,.72)
      print([f.at(l,y+.004,d-.47),f.at(h,y+.004,d-.47),f.at(h,y+.004,d),f.at(l,y+.004,d)],'stair',source)
    }
  }
  // The left and right sides use distinct rectifications. Blank and
  // ribbon-window sections are deliberately different.
  for(const i of [0,2]) {
    const w=edge(i),right=i===0
    const [tile,W,cut,l,r]=right?['r',491,79,107,234]:['l',366,78,196,289]
    const outer=right?[0,l]:[r,W]
    w.skin(tile,w.w*outer[0]/W,stage,w.w*outer[1]/W,H,[outer[0],1,outer[1],cut]).sheet()
    const stair=w.skin(tile,w.w*l/W,stage,w.w*r/W,H,[l,1,r,cut])
    stair.sheet([[l+3,20,r-4,cut,.36]],0xc5bdad)
    for(const x of span(10,l+3,(r-l-7)/9))w.box(w.w*x/W-.102,stage,w.w*x/W+.102,10.31,-.42,.09,0xe0d5c1)
    w.box(w.w*l/W,6.45,w.w*r/W,6.68,-.38,.13,0xe2d6be)
    const from=right?r:0,to=right?W:l
    const rows=right?
      [...openings([260,279,298],[[11,21,3.8],[36,46,3.7],[59,68,4]]),
       ...openings([389,406,423,441,459],[[35,45,3.3],[57,66,3.3]])]:
      openings([162,177,192],[[13,21,3.2],[35,43,3.2],[57,66,3.2]])
    const side=w.skin(tile,w.w*from/W,stage,w.w*to/W,H,[from,1,to,cut])
    side.sheet(rows,0xb5ab9a)
    if(right)side.patch(339,60,386,79,.017,[313,58,360,77])
    w.box(0,stage-.31,w.w,stage,-.06,.38,0xc0ad95)
    w.box(0,H-.09,w.w,H+.04,0,.088,0x827b71)
  }
  // The roof is far behind the proscenium. Joint estimate from the
  // frontal and lateral silhouettes (theatre-7 to theatre-10).
  const towerLeft=10.22,towerRight=32.22,top=27.08,front=-44.97,rear=-65
  f.box(towerLeft,H,towerRight,top-.17,rear,front,0xc8bfae,true)
  f.skin('tower',towerLeft,H,towerRight,top-.19,[2,1,193,131],front+.02).sheet()
  for(let i=0;i<16;i++) {
    const a=towerLeft+4+i*.99
    f.box(a,H,a+.055,top-1.82,front,front+.15,0xb7ad9e)
    f.box(a,top-1.94,a+.078,top-.20,front,front+.22,0x7d786f)
  }
  f.box(towerLeft-.13,top-.21,towerRight+.13,top,rear-.15,front+.14,0x887f71,true)
  if(detail)for(const x of [towerRight-5,towerRight-4.27])f.turn(x,front-2,[[top-.06,.06],[top+1.96,.04],[top+2.01,0]],0x625e56,8)
}

// The long elevation facing the theatre was a solid 78 m wall. Rectify the
// hotel's *other* public photograph for dimensions only. No pixels of that
// reference are shipped: the strips below sample the licensed 2012 atlas.
// Registration and limits of the observed slots are in square-capture.md.
function theatreWing(w,H,detail) {
  const scale=w.w/78
  const concrete=0xb9a892, soffit=0x9f907c
  // Horizontal positions of the visible joints. The end pair sits in its own
  // deeper panel beyond the continuous ribbons, alongside the corner mural.
  const cuts=[.42,2.38,5.08,8.18,10.63,13.61,16.53,19.41,22.30,25.24,28.13,
    31.12,33.85,36.8,40.0,43.04,46.01,49.39,52.7,55.55,58.74,61.76,65.1,
    68.32,71.5,74.46,77.24].map(x=>x*scale)
  const gallery=37.91*scale
  const curtain=cuts[14],last=cuts[24]
  const crops=[[4,17,41,77],[52,19,91,76],[105,21,140,77],[155,21,191,69]]
  function glass(a,b,t,h,i,depth,lum) {
    w.skin('band',a,t,b,h,crops[i%4],depth,lum).sheet()
  }
  function windows(lo,hi,first,row) {
    const start=cuts[first],end=cuts.at(-1)
    if(first===0)w.wall(0,lo,start,hi,0,concrete)
    w.wall(end,lo,w.w,hi,0,concrete)
    for(let i=first;i<cuts.length-1;i++) {
      const l=cuts[i],r=cuts[i+1]
      const a=l+(i===24?.41:.145),b=r-(i===23?.27:.145)
      const depth=i>=24?-.255:-.17
      w.wall(l,lo,a,hi,0,concrete)
      w.wall(b,lo,r,hi,0,concrete)
      w.rim(a,lo,b,hi,0,depth,soffit)
      glass(a,b,lo,hi,i+row,depth,.64+(i%3)*.048)
      // Thin aluminium meeting stiles survive the low-res oblique atlas.
      const mid=a+(b-a)*.53
      w.wall(mid-.034,lo,mid+.034,hi,depth+.065,0xcac8bf)
      if(detail)w.wall(a,lo,a+.045,hi,depth+.065,0xdddad3)
    }
    w.box(start,lo-.082,last,lo,0,.105,0xcabda6)
    w.box(last+.23,lo-.088,end+.09,lo,0,.134,0xcabda6)
  }
  windows(15.52,17.04,0,4)
  windows(12.69,14.18,0,3)
  windows(9.84,11.31,0,2)
  // Two lower rows stop where the staircase gallery begins. The seven
  // short ventilation openings over that gallery must not become full bays.
  windows(6.99,8.47,14,1)
  windows(4.22,5.75,14,0)
  for(const [a,b] of [[17.04,H],[14.18,15.52],[11.31,12.69],[8.47,9.84],
                      [5.75,6.99],[3.77,4.22]]) {
    w.wall(0,a,w.w,b,0,concrete)
    if(detail&&a<17) {
      for(const x of cuts.slice(1,24)) {
        if(x<curtain&&a<9)continue
        w.wall(x-.029,a,x+.029,b,.012,0x927c65)
      }
    }
  }
  let prev=0
  for(const x of [2.83,8.69,13.74,19.79,25.34,31.43,37.57]) {
    const a=scale*(x-.87),b=scale*(x+.87)
    w.wall(prev,7.99,a,8.47,0,concrete)
    w.wall(a,7.99,b,8.47,-.25,0x403e36)
    w.rim(a,7.99,b,8.47,0,-.25,soffit)
    prev=b
  }
  w.wall(prev,7.99,curtain,8.47,0,concrete)
  w.wall(0,6.99,curtain,7.99,0,concrete)
  w.wall(0,4.22,curtain,5.75,0,concrete)
  w.box(0,17.96,last,18.32,0,.116,0x564f43)
  w.box(0,H-.22,w.w,H+.025,-.03,.15,0xc5b6a3)
  w.box(w.w-.36,3.8,w.w,H,0,.11,0xc7b198)

  // Projecting outer glazing and the return to the inset shopfront below.
  w.box(0,3.35,gallery,3.84,-.45,1.12,0xc5beb3,true)
  w.box(0,7.08,gallery,7.31,0,1.12,0x948878,true)
  w.rim(0,3.84,gallery,7.08,0,1.02,0xc9bdab)
  for(let i=0;i<13;i++) {
    const a=gallery*i/13,b=gallery*(i+1)/13
    glass(a,b,3.84,7.08,i,.93,.84)
    w.box(a,3.84,a+.102,7.08,.91,1.04,0xe3ddcf)
    if(detail)w.wall((a+b)*.5-.036,3.84,(a+b)*.5+.036,7.08,.97,0xe3ddcf)
  }
  w.box(0,6.13,gallery,6.23,.9,1.04,0xe0dcd2)
  w.box(gallery,2.74,w.w,3.78,-.77,1.3,0xc5bdb3,true)
  w.box(0,2.72,gallery,3.41,-.77,1.11,0xb5ada3,true)
  // The glass behind parked vehicles is not a survey of individual shops.
  for(let i=0;i<13;i++) {
    const a=i*w.w/13,b=(i+1)*w.w/13
    if(i===3)w.skin('lobby',a,.23,b,2.76,[2,6,297,141],-.51,.87).sheet()
    else if(i%2)w.skin('b',a,.23,b,2.76,[107,268,168,296],-.51,.81).sheet()
    else w.skin('f',a,.23,b,2.76,[117,295,175,325],-.51,.86).sheet()
    w.box(a,.12,b,.24,-.56,.09,0x68594d,true)
    w.box(a,.23,a+.29,2.75,-.53,.1,soffit,true)
    w.wall((a+b)*.5-.038,.24,(a+b)*.5+.038,2.72,-.44,0xd7d0c4)
  }
  w.wall(w.w-.33,.12,w.w,2.74,0,soffit)
}

// Hotel Salut: double bays divided by full-height structural fins; every
// balcony has a floor, ceiling, parapet and back wall. Retain the 2012
// photographs' date in the register rather than implying a modern survey.
function salut({p,edge,roof,shell,detail}) {
  const H=20.12, base=3.64, top=17.36, stucco=0xbcab98
  const f=edge(3),r=edge(2)
  const X=x=>x*f.w/628
  shell(H,[2,3,4],0xb8a890,.12,0x806f60)
  theatreWing(edge(4),H,detail)
  roof(p,H,0x83786c)
  f.skin('f',0,base,X(112),H,[3,6,109,270]).sheet()
  f.skin('f',X(112),top,f.w,H,[113,5,627,54]).sheet()
  const bay=(f.w-X(112))/5,dh=(top-base)/5
  const centers=[167,268,371,268,167]
  for(let i=0;i<5;i++) {
    const l=X(112)+i*bay,c=centers[i]
    for(let j=0;j<5;j++) {
      const row=[244,199,154,109,63][j],floor=base+j*dh
      const t=j===0?0:.76
      for(const sign of [-1,1]) {
        const x=l+(sign===1?bay/2:0),u=x+bay/2
        const pane=f.skin('f',x,floor+t,u,floor+dh-.18,[c+(sign<0?-42:3),row-7,c+(sign<0?-3:42),row+16],-1.08,.94)
        pane.sheet()
        if(j>0) {
          f.skin('f',x,floor+.14,u,floor+t,[c+(sign<0?-45:2),row+17,c+(sign<0?-2:45),row+30]).sheet()
          f.box(x,floor+t-.02,u,floor+t+.07,-.2,.068,0xcabdab,true)
        }
        f.box(x,floor,x+.109,floor+dh,-1.15,.017,0xaea090,true)
        if(detail)f.box(x+1.23,floor+t,x+1.27,floor+dh,-1.09,-1.02,0xc7bbaa)
      }
      f.box(l,floor-.18,l+bay,floor,-1.13,.14,stucco,true)
      if(j===4)f.box(l,top-.18,l+bay,top,-1.13,.14,stucco,true)
    }
  }
  for(const x of span(6,X(112),bay)) {
    f.box(x-.23,base,x+.23,H-.56,-1.16,.52,0xc8b7a5,true)
    f.box(x-.18,H-1.14,x+.18,H-.71,.51,.57,0x968a7e)
  }
  f.box(0,H-.21,f.w,H+.09,-.11,.22,0xc7baae)
  // Reuse the unobstructed shop and window strips from both photographs.
  // The kiosk and vehicles in the street are not projected onto the doors.
  for(let i=0;i<7;i++) {
    const x=i*f.w/7,u=x+f.w/7
    if(i===4)f.skin('lobby',x,.26,u,2.68,[1,1,299,145],-.81).sheet()
    else if(i%2)f.skin('b',x,.26,u,2.68,[104,268,169,299],-.81).sheet()
    else f.skin('f',x,.26,u,2.68,[117,295,175,325],-.81).sheet()
    f.box(x,.12,x+.21,2.92,-.94,.04,0xa69b8a,true)
    f.box(x+1.36,.27,x+1.41,2.67,-.85,-.76,0xb09d8c)
    f.box(x,.13,u,.28,-1,.37,0x7d7168,true)
  }
  f.box(0,2.73,f.w,3.8,-1.06,1.71,0xa59486,true)
  f.skin('f',0,2.77,X(406),3.76,[1,273,406,291],1.731).sheet()
  f.skin('b',X(406),2.77,X(555),3.76,[80,248,209,268],1.731).sheet()
  f.skin('f',X(555),2.77,f.w,3.76,[543,275,624,292],1.731).sheet()
  // The Lenina side is documented obliquely; its lower floors are partly
  // hidden, so repeat only the known material and window proportions.
  r.wall(0,.12,3.24,H,0,0xbaa99a)
  const pitch=(r.w-3.24)/14
  for(let i=0;i<14;i++) {
    const l=3.24+pitch*i,u=l+pitch
    for(let j=0;j<5;j++){
      const y=3.42+j*2.99,c=i%2?122:215
      if(j===4)r.skin('side',l,y,u,y+2.99,[c-40,6,c+39,109]).sheet([[c-28,27,c+27,87,.19]],0x907b6c)
      else r.skin('band',l,y,u,y+2.99,[i%2?45:94,1,i%2?95:145,95],0,.91).sheet([[i%2?52:101,21,i%2?87:136,74,.21]],0x907b6c)
    }
    r.box(l,.11,u,3.42,-.14,-.12,0x827766)
    r.skin('b',l+.23,.54,u-.24,2.71,[104,268,171,299],-.1,.85).sheet()
  }
  r.wall(3.24,18.37,r.w,H,0,0xbcaa98)
  r.box(0,2.97,r.w,3.44,0,1.18,0x756c61,true)
  r.box(0,H-.37,r.w,H,-.08,.29,0xbcaa98)
  for(const x of [1.01,4.52,10.43,18.74])f.turn(x,-1.54,[[H,.081],[H+1.8,.044],[H+1.85,0]],0x686566,8)
}

const models={
  soviet:{id:'r1393157',edge:15,name:'Дом Советов · площадь Ленина, 1',construct:soviet,checks:['sov-11','sov-14'],
    observed:['Главный фасад, 25 оконных осей, ступенчатый аттик','Оба торца и части задних крыльев','Полукруглый зал со стороны улицы Салтыкова-Щедрина, три двери'],
    inferred:['Высоты, заглубление окон, парапет, покрытие зала','Нижние окна за деревьями и центр за памятником по соседним пролётам'],
    missing:['Отделка стен внутреннего двора','Подлинные планы кровель и проезды под арками']},
  bank:{id:'w115951083',edge:4,name:'Дом с часами · Ленина, 39',construct:bank,checks:['39-3','39-6'],
    observed:['Часы и изогнутый центральный эркер','Фасады со стороны улиц Ленина и Горького','Форма зелёной кровли и её верхняя площадка'],
    inferred:['Глубина эркера, уклон кровли и металлические ограждения','Число пролётов за деревьями на улице Горького'],
    missing:['Двор и дальний участок крыши','Часть бокового входа за опорой освещения']},
  post:{id:'w115951041',edge:12,name:'Главпочтамт · Ленина, 43',construct:post,checks:['43-1','43-9'],
    observed:['Угловой павильон с двумя открытыми четырёхколонными лоджиями','Красный цоколь, портал и верхний ярус с полуциркульными окнами','Уличные крылья и торцевые ризалиты'],
    inferred:['Глубина лоджий, архитектурный профиль, интервалы пролётов за деревьями','Арочные окна за скульптурами из видимых половин'],
    missing:['Дворовые стены и кровля','Скульптурные группы и точный рельеф орнамента']},
  theatre:{id:'w96769886',edge:1,name:'Театр им. И. С. Тургенева · площадь Ленина, 2',construct:theatre,checks:['theatre-8','theatre-9'],
    observed:['Портал, две закруглённые опоры, остекление, вывеска и лестница','Обе боковые стены, окна лестниц и сценическая коробка'],
    inferred:['Глубина портика и тамбура, кривизна опор, высота сцены','Ширины опор и ось входа уточнены по отдельному фронтальному снимку','Стекло за вывеской по соседним секциям'],
    missing:['Тыльный фасад, технические помещения и рельеф кровли','Микрорельеф на закруглённых опорах передан в UV']},
  salut:{id:'w115951110',edge:3,name:'Гостиница «Салют» · Ленина, 36',construct:salut,checks:[],
    observed:['Два вида 2012 года: главный фасад, пять пар лоджий, торцевое панно и навес','Фрагмент ленточного остекления со стороны улицы Ленина','Крыло к театру: оконные полосы, галерея и семь коротких проёмов над ней'],
    inferred:['Глубина лоджий и боковые окна за деревьями','Витрины за припаркованными автомобилями по соседним пролётам','Шаг дальних окон и вынос галереи оценены; фактура остекления с другого крыла той же гостиницы'],
    missing:['Фасады во дворе, геометрия витрин за автомобилями','Современные вывески и возможные изменения после 2012 года']}
}

export function compileSquare({map,land,control,textures={},quality='balanced'}) {
  const group=new T.Group(),coverage=[],replaces=[]
  group.name='Площадь Ленина'
  for(const [key,model] of Object.entries(models)) {
    const {id,name,observed,inferred,missing,checks}=model
    const plan=map.buildings.find(o=>o.id===id)
    if(!plan)continue
    const atlas=control.atlas[key]
    const b=masonry(plan,key,atlas,(x,z)=>land.ground(x,z),quality)
    model.construct(b)
    group.add(b.finish(textures[key]))
    const osm=id.startsWith('r')?'relation':'way'
    const sources=[{url:'https://www.openstreetmap.org/'+osm+'/'+id.slice(1),author:'© OpenStreetMap contributors',license:'ODbL 1.0',role:'geometry'}]
    const ids=[...new Set(Object.values(atlas[2]).map(a=>a[0])),...checks]
    for(const src of ids) {
      const {url,author,license}=control.record[src]
      sources.push({url,author,license,role:checks.includes(src)?'validation':'texture'})
    }
    coverage.push({id,name,sources,observed,inferred,missing})
    replaces.push(id)
  }
  // Material and mesh count are bounded by the five buildings. The parent
  // culls the block; here each wing can leave the moving low-quality set.
  group.userData.update=(position,tier,moving)=>{
    const far=tier==='low'?210:tier==='balanced'&&moving?262:430
    for(const node of group.children){
      const {center,radius}=node.geometry.boundingSphere
      node.visible=Math.hypot(center.x-position.x,center.z-position.z)<far+radius
    }
  }
  return {group,coverage,replaces}
}

export async function build({map,land,baseURL='./square-capture/',quality='balanced'}) {
  const textures={}
  if(typeof document==='undefined') {
    // The test runner loads the exact public control net, without a DOM.
    const file='../../public/square-capture/control.json'
    const {default:control}=await import(/* @vite-ignore */ file,{with:{type:'json'}})
    return compileSquare({map,land,control,textures,quality})
  }
  const loader=new T.TextureLoader()
  const json=fetch(baseURL+'control.json').then(r=>{
    if(!r.ok)throw Error('Missing square control net: '+r.status)
    return r.json()
  })
  const pending=Object.keys(models).filter(key=>map.buildings.some(o=>o.id===models[key].id))
  const [control]=await Promise.all([json,...pending.map(async key=>{
    const texture=await loader.loadAsync(baseURL+key+'.webp')
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=quality==='low'?2:4
    textures[key]=texture
  })])
  return compileSquare({map,land,control,textures,quality})
}
