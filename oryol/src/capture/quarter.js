// Two wings of the Lenin 28 address. The shop-front occupies the north end
// of the *neighbouring* OSM ring. Do not copy it onto the courtyard wing.
import * as T from 'three'

const annex='w115951084', block='w115951072', cleared='w1133013144'
const osm=id=>({url:'https://www.openstreetmap.org/way/'+id.slice(1),author:'OpenStreetMap contributors',license:'ODbL 1.0',role:'geometry'})
const photo=(i,assets)=>({url:'https://commons.wikimedia.org/wiki/File:Орёл,_Ленина,_28'+(i?'_('+i+')':'')+'.jpg',
  author:'Sviraman',license:'CC BY-SA 4.0',role:assets?'texture':'validation',...(assets?{assets}:{})})
const report=(author,url)=>({url,author,license:'© редакция; только сверка факта, материалы не включены',role:'validation'})
export const coverage=[
  {id:annex,name:'Ленина, 28 · дворовое крыло',sources:[osm(annex),photo(3,['annex.webp']),photo(2,['stair.webp'])],
   observed:['Южная стена: 28,5 м от западного угла, три яруса, дверь и лестничные окна','Выступающий спуск в подвал'],
   inferred:['Положение по двум дворовым видам; высота до карниза 10,4 м, глубина откосов, форма крыши'],
   missing:['Край справа, оба торца и северная стена','Часть нижнего этажа за зеленью, деревьями и автомобилем']},
  {id:block+':north',name:'Ленина, 28 · северное продолжение контура 24/26',sources:[osm(block),photo(1,['street.webp','attic.webp']),photo(2,['court.webp']),photo(0),photo(3)],
   observed:['Уличный фасад до привязки соседнего модуля, адресная табличка, арки и аттик','Фрагмент дворовой стены с наружной лестницей'],
   inferred:['Стык на 36% длины западного ребра; посадка дворовой стены, глубина рельефа и высота аттика'],
   missing:['Скрытые за ветками и людьми участки, крыша, обмер перемычки между крыльями']},
  {id:cleared,status:'removed',name:'Ленина, 30А · снесённый дворовый дом',sources:[osm(cleared),
    report('Орловский вестник','https://orlvestnik.ru/news/v-orle-snesennyj-dom-na-ul-lenina-otkryl-vid-na-starye-sarai'),
    report('Орловские новости','https://newsorel.ru/fn_1841200.html')],
   observed:['В апреле 2026 года дом 30А во дворе демонтирован; не относится к уличному дому №30'],
   inferred:[],missing:['Современное устройство площадки; снимки из СМИ не использованы в модели']}
]

// One indexed batch per photographic view and one for the roof and walls.
// (x,y) in the rectified image, outward depth in metres. Polygon vertices
// on a return share their sampling point, not the depth of the window glass.
function batch(parent,name,map=null) {
  const pos=[],uv=[],rgb=[],idx=[]
  function face(points,colour=0xffffff,light=1){
    const c=new T.Color(colour).multiplyScalar(light)
    const n=pos.length/3
    for(const [x,y,z,u=0,v=0] of points){
      pos.push(x,y,z);uv.push(u,v);rgb.push(c.r,c.g,c.b)
    }
    for(let i=2;i<points.length;i++)idx.push(n,n+i-1,n+i)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,v,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
    g.setIndex(idx);g.computeBoundingSphere()
    const m=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,vertexColors:true}))
    m.name=name;parent.add(m)
  }
  return {face,finish}
}

function relief(parent,texture,a,b,base,height,W,H,level=0,land=null,drop=v=>height*v/H) {
  const {face,finish}=batch(parent,texture.name,texture)
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z,w=Math.hypot(dx,dz)
  function pt(u,v,d=0){
    const X=x+dx*u/W-dz*(d+level)/w,Z=z+dz*u/W+dx*(d+level)/w
    const fall=land?(land.ground(x+dx*u/W,z+dz*u/W)-base)*Math.max(0,(v/H-.66)/.34):0
    return [X,base+height-drop(v)+fall,Z,u/W,1-v/H]
  }
  const patch=(list,d,shade=1)=>face(list.map(([u,v])=>pt(u,v,d)),0xffffff,shade)
  const panel=(l,t,r,b,d=0,s=1)=>patch([[l,t],[l,b],[r,b],[r,t]],d,s)
  function rim(loop,near,far){
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length]
      face([pt(...a,near),pt(...b,near),pt(...b,far),pt(...a,far)],0xffffff,b[1]===a[1]?.74:.51)
    }
  }
  function box(l,t,r,b,d,from=0,s=1){
    rim([[l,t],[l,b],[r,b],[r,t]],from,d);panel(l,t,r,b,d,s)
  }
  function wall(rows,lo=0,hi=H){
    for(const [l,r,y1,y2,d,arch] of rows){
      // Each opening carves a hole in the wall; only the photo of the actual
      // pane is recessed. Curved imposts keep masonry above the arch solid.
      const contour=[[l,y2],[r,y2]]
      if(arch){
        for(let i=0;i<=12;i++){
          const a=Math.PI*i/12
          const p=[(l+r+(r-l)*Math.cos(a))/2,y1+arch*(1-Math.sin(a))]
          if(i){
            const q=contour.at(-1)
            const piece=[[q[0],y1],q,p,[p[0],y1]]
            if(i===6)piece.pop()
            if(i===7)piece.shift()
            patch(piece,0)
          }
          contour.push(p)
        }
      } else contour.push([r,y1],[l,y1])
      patch(contour,-d,.96);rim(contour,0,-d)
      if(y2<hi-2)box(l-1,y2,r+1,y2+1.6,.062)
    }
    const cuts=[...new Set([0,W,...rows.flatMap(row=>row.slice(0,2))])].sort((a,b)=>a-b)
    for(let i=0;i<cuts.length-1;i++){
      const l=cuts[i],r=cuts[i+1]
      const holes=rows.filter(([a,b])=>l>=a&&r<=b).sort((a,b)=>a[2]-b[2])
      let y=lo
      for(const row of holes){
        if(y<row[2])panel(l,y,r,row[2])
        y=row[3]
      }
      if(y<hi)panel(l,y,r,hi)
    }
  }
  return {patch,pt,wall,box,rim,face,finish}
}
function buildAnnex(parent,p,land,maps){
  const level=land.ground(...p[1]), height=10.4, eave=level+height
  const bottom=Math.min(...p.map(v=>land.ground(...v)))-1.9
  const at=along(p[1],p[0]),end=at(28.5)
  const {face,finish}=batch(parent,'Двор · неотснятые поверхности')
  const point=([x,z],h)=>[x,h,z]
  function fill(a,b,h,t,c){
    face([point(a,h),point(a,t),point(b,t),point(b,h)],c)
  }
  for(const [a,b,c] of [[p[0],p[3],0xbcb6a9],[p[3],p[2],0xafa99a],[p[2],p[1],0xb3ada1],[end,p[0],0xbbb5a7]]){
    fill(a,b,bottom,eave,c)
    fill(a,b,eave,eave+.18,0x897f73)
  }
  fill(p[1],end,bottom,level,0x73695b)
  const peak=(i,j)=>{
    const x=(p[i][0]+p[j][0])/2,z=(p[i][1]+p[j][1])/2
    const u=i===1?.16:-.16
    return [x+u*(p[0][0]-p[1][0]),eave+1.84,z+u*(p[0][1]-p[1][1])]
  }
  const [a,b,c,d]=p.map(v=>point(v,eave+.18)),l=peak(1,2),r=peak(0,3)
  face([a,b,l,r],0x89857e);face([l,b,c],0x77736a)
  face([d,c,l,r],0x777973);face([a,d,r],0x96948d)
  const g=relief(parent,maps.annex,p[1],end,level,height,900,391)
  const sections=[[51,91],[152,185],[247,295],[359,394],[547,580],[638,670],[728,775],[831,862]]
  const windows=[[454,493,71,128,.19],[456,493,189,248,.19],[457,491,312,391,.29]]
  for(const [i,[l,r]] of sections.entries()){
    windows.push([l,r,34+(i>=4?6:0),95,.16],[l,r,155,214,.16])
    if(i>2)windows.push([l,r,276,342,.16])
  }
  g.wall(windows)
  g.box(0,0,900,9,.21);g.box(0,10,900,14,.109)
  g.box(455,306,492,312,.23)
  g.box(498,9,506,376,.089)
  // The second view resolves the direction of fall. An end door opens
  // west, and the long face and the folded cap slope down to the east.
  const side=batch(parent,'stair.webp',maps.stair)
  const v=(u,h,d,x=440,y=355)=>{
    const p=g.pt(u,391,d)
    return [p[0],level+h,p[2],(x-440)/160,1-(y-355)/140]
  }
  const sill=Math.min(land.ground(...at(7)),land.ground(...at(11)),level)-level-.44
  const p0=v(232,2.7,.01,442,380),p1=v(232,2.7,1.67,468,376)
  const p2=v(354,1.16,1.67,594,433),p3=v(354,1.16,.01)
  const q0=v(232,sill,.01,451,486),q1=v(232,sill,1.67,474,490),q2=v(354,sill,1.67,594,474),q3=v(354,sill,.01)
  const aw=v(232,2.99,.85,457,367),bw=v(354,1.44,.85)
  side.face([q0,p0,aw,p1,q1]);side.face([p1,p2,q2,q1])
  face([p2,p3,q3,q2],0x786954)
  face([p2,p3,bw],0x706752)
  face([p0,p3,bw,aw],0x544e41)
  face([aw,bw,p2,p1],0x45473c)
  for(const d of [0,1.69])face([v(232,2.67,d),v(354,1.13,d),v(354,1.23,d),v(232,2.77,d)],0x393e3d)
  finish();g.finish();side.finish()
}

function along(a,b){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  return m=>a.map((v,i)=>v+(b[i]-v)*m/len)
}
function buildShop(parent,p,land,maps){
  // Exactly the same eave datum and .36 split as the 24/26 host envelope.
  const base=(land.ground(...p[3])+land.ground(...p[1]))/2
  const end=p[3].map((v,i)=>v+.36*(p[1][i]-v))
  const line=along(p[3],end), width=Math.hypot(end[0]-p[3][0],end[1]-p[3][1])
  const windows=[]
  for(const [l,r] of [[38,70],[96,125],[149,180],[224,254],[296,329],[365,395],[478,506],[528,557],[621,652],[693,731],[751,784],[842,874]]){
    windows.push([l,r,68,113,.154],[l+1,r+1,158,218,.157])
  }
  for(const [l,r,b] of [[34,76,367],[94,126,334],[154,187,334],[230,263,338],[302,333,349],[374,407,356],[487,518,344],[542,575,349]]){
    windows.push([l,r,284,b,.205,17])
  }
  // Same continuous storey stringcourse as Lenina 24/26. Pin the two
  // edges independently, retaining the corner UVs and the terrain datum.
  const drop=v=>v<251?7.837*v/251:v<260?7.837+.26*(v-251)/9:8.097+(13-8.097)*(v-260)/107
  const g=relief(parent,maps.street,p[3],end,base,13,900,367,.252,land,drop)
  g.wall(windows.filter(row=>row[3]<=251),0,251)
  g.wall([],251,260)
  g.wall(windows.filter(row=>row[2]>=260),260,367)
  g.box(0,0,900,8,.27);g.box(0,8,900,23,.18)
  g.box(0,27,900,32,.115);g.box(0,251,900,260,.134)
  for(const [l,r] of [[186,218],[403,431],[800,827]]){
    g.box(l,44,r,251,.075);g.box(l-2,38,r+2,46,.12)
  }
  g.box(610,265,793,282,.54);g.box(821,126,894,133,.48)
  g.finish()
  // Close the returns against the existing block, not a second shell.
  const neutral=batch(parent,'Торцы рельефа и оборот аттика')
  const join=(plane,w,h,l)=>{
    for(const x of [0,w])neutral.face([plane.pt(x,0),plane.pt(x,h),plane.pt(x,h,l),plane.pt(x,0,l)],0xa3937f)
    neutral.face([plane.pt(0,0),plane.pt(w,0),plane.pt(w,0,l),plane.pt(0,0,l)],0xd3cabc)
    neutral.face([plane.pt(0,h),plane.pt(w,h),plane.pt(w,h,l),plane.pt(0,h,l)],0x706151)
  }
  join(g,900,367,-.28)
  const attic=relief(parent,maps.attic,line(width*190/900),line(width*430/900),base+13,1.94,720,165,.26)
  const crest=[[5,66],[221,74],[396,20],[554,86],[714,91]]
  for(let i=1;i<crest.length;i++){
    const [l,h]=crest[i-1],[r,k]=crest[i]
    const panel=[[l,h],[r,k],[r,165],[l,165]]
    attic.patch(panel,0);neutral.face(panel.map(([u,v])=>attic.pt(u,v,-.52)),0xab9d86)
    neutral.face([attic.pt(l,h),attic.pt(r,k),attic.pt(r,k,-.52),attic.pt(l,h,-.52)],0xb3aaa0)
  }
  for(const [x,y] of [crest[0],crest.at(-1)]){
    neutral.face([attic.pt(x,y),attic.pt(x,165),attic.pt(x,165,-.52),attic.pt(x,y,-.52)],0x92836a)
  }
  attic.finish()
  const rear=along(p[4],p[5])
  const court=relief(parent,maps.court,rear(27.9),rear(16.44),base,13,544,500,.31,land)
  court.wall([[182,232,69,125,.175],[350,401,68,126,.18],[350,401,190,268,.18],[350,400,351,413,.2]])
  court.box(0,0,544,19,.19)
  for(const u of [454,489])court.box(u,0,u+3,402,.38)
  for(let i=0;i<22;i++)court.box(454,12+i*18.4,492,14+i*18.4,.414,.36)
  join(court,544,500,-.33)
  court.finish();neutral.finish()
}

export async function build({map,land,baseURL='./quarter-capture/',quality='balanced',textures={}}){
  const group=new T.Group(),replaces=[],selected=[]
  group.name='Северный двор · Ленина, 28'
  const loader=new T.TextureLoader()
  for(const item of coverage){
    const target=item.id.split(':')[0]
    const site=map.buildings.find(o=>o.id===target)
    if(!site)continue
    selected.push(item)
    if(target===item.id)replaces.push(target)
    if(item.status==='removed')continue
    const parent=new T.Group()
    parent.name=item.name;parent.userData.osm=target
    const maps={}
    await Promise.all(item.sources.flatMap(s=>s.assets||[]).map(async asset=>{
      const key=asset.split('.')[0]
      const tex=textures?.[key]??(typeof document==='undefined'?new T.Texture():await loader.loadAsync(baseURL+asset))
      tex.name=asset;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=quality==='low'?2:4
      maps[key]=tex
    }))
    if(target===block)buildShop(parent,site.p,land,maps)
    else buildAnnex(parent,site.p,land,maps)
    group.add(parent)
  }
  // The left and right sides of 24/26 must make the same day/dusk transition.
  const shades=[]
  group.traverse(o=>{if(o.material?.isMeshBasicMaterial)shades.push([o.material,o.material.color.clone()])})
  let lastDusk=false
  group.userData.update=(_p,_q,_m,dusk=false)=>{
    if(lastDusk===dusk)return
    for(const [material,c] of shades)material.color.copy(c).multiplyScalar(dusk ? .23 : 1)
    lastDusk=dusk
  }
  return {group,coverage:selected,replaces}
}
