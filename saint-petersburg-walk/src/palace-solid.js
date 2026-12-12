// Winter Palace. Hand-traced centre lines, not alpha-cut cards. Coordinates
// are in a portal frame, with +Z towards the square. See WINTER-PALACE.md.
import * as T from 'three'
import {glazing,renderFinish} from './citySurface.js'
const charcoal=0x44434a, cast=0x38383d, gilt=0xf7c455, ivory=0xeee7d9
const PI=Math.PI

// A swept rectangular section, mitred at its knots. All four faces and both
// ends are real polygons: the iron is visible edge-on and casts open shadows.
function section(f,points,width,depth,col=cast,type='metal') {
  let prev
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i], a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)]
    const t=Math.atan2(b[1]-a[1],b[0]-a[0])
    const r=(typeof width==='function'?width(i/(points.length-1)):width)*.5
    const u=-Math.sin(t)*r,v=Math.cos(t)*r,d=depth*.5
    const ring=[[x-u,y-v,z+d],[x+u,y+v,z+d],[x+u,y+v,z-d],[x-u,y-v,z-d]]
    if(!prev) f.quad(ring,col,type)
    else for(let j=0;j<4;j++) {
      const k=(j+1)%4
      f.quad([prev[j],ring[j],ring[k],prev[k]],col,type)
    }
    prev=ring
  }
  f.quad(prev.reverse(),col,type)
}

// Smiths' profiles in a rectified half-leaf. Horizontal units: 1/250 of
// the leaf width. Y runs down like Mortel's photo; below the monogram the
// stops are transcribed from the second (oblique, Kalache) photograph.
const rim=[[0,299],[13,301],[21,311],[24,326],[29,339],[40,349],[55,353],
  [68,351],[82,362],[98,369],[117,372],[135,370],[155,364],[168,356],
  [179,343],[186,329],[188,309],[198,296],[214,286],[232,283],[250,289]]

function gateFrame(x,w) {
  const main=w>7, R=w/2-(main?.59:.36)
  const bottom=main?2.45:2.24, lift=main?5.83:5.42
  const height=v=>v<595?bottom+lift*(595-v)/(500+.36*(v-280)):bottom-(bottom-.105)*(v-595)/300
  const point=(u,v,d=0)=>[x+R*u/250,height(v),-.812+d]
  return {point,R,height}
}

// A solid with distinct top and bottom shoulder contours. The wing planes
// bend backward, and the feather quills stand proud of their bronze core.
function eagle(f,x,point) {
  const body=point(0,245,.13), scale=(point(250,280)[0]-x)/3.71
  const wing=[[5,238,262],[16,230,266],[25,224,269],[34,221,267],
    [45,220,260],[55,218,250],[66,214,238],[75,211,228],[79,211,219]]
  const pos=(u,v,d)=>point(250*u/(250+.18*(v-280)),v,d)
  const mould=(u,v,d=0)=>pos(u,v,.155-.105*(u/80)**2+d)
  for(const s of [-1,1]){
    let before
    for(const [w,a,b] of wing){
      const u=w*s
      const ring=[[a,0],[(a+b)/2,.057],[b,0],[b,-.072],[a,-.072]].map(([v,d])=>mould(u,v,d))
      if(before)for(let k=0;k<5;k++) {
        const j=(k+1)%5, face=[before[k],before[j],ring[j],ring[k]]
        if(s<0)face.reverse()
        f.quad(face,k<2?0xc68a36:0x9a6f36,'metal')
      }
      if(w===5 || w===79){
        const edge=[ring[0],ring[2],ring[3],ring[4]]
        if((w===79)===(s>0))edge.reverse()
        f.quad(edge,gilt,'metal')
        const tip=[ring[0],ring[1],ring[2]]
        if((w===79)===(s>0))tip.reverse()
        f.quad(tip,gilt,'metal')
      }
      before=ring
    }
    for(let i=0;i<8;i++){
      const a=mould((8+i)*s,238+i*2,.031)
      const b=mould((57-i*4)*s,223+i*5.2,.104)
      const c=mould((79-i*6.4)*s,212+i*7.64,.045)
      const k=mould((45-i*2.7)*s,222+i*5.18,.002)
      for(const [u,v] of [[a,b],[b,c],[c,a]])f.quad(s>0?[u,v,k]:[v,u,k],i%2?0xe4b558:0xd9a142,'metal')
      f.quad(s>0?[c,b,a]:[a,b,c],0xefd594,'metal')
    }
    f.bar(pos(4*s,241,.15),pos(10*s,220,.16),.079*scale,gilt,'metal',.044*scale)
    f.ball(...pos(10*s,219,.16),.096*scale,.063,.078,gilt,'metal',8)
    f.bar(pos(14*s,218,.17),pos(21*s,222,.17),.042*scale,gilt,'metal',.008)
    f.bar(pos(0,212,.125),pos(11*s,199,.125),.033*scale,gilt,'metal',.021)
    f.ball(...pos(11*s,199,.125),.032,.04,.034,gilt,'metal',5)
  }
  f.ball(...body,.212*scale,.292,.163,gilt,'metal',10)
  f.ball(...point(0,284,.125),.147*scale,.147,.147,gilt,'metal',9)
  f.bar(point(0,302,.116),point(0,260,.124),.06,0xb0833a,'metal',.093)
  f.bar(point(0,222,.126),point(0,184,.126),.034,gilt,'metal',.018)
  f.bar(point(-4,190,.126),point(4,190,.126),.016,gilt)
  f.box(x,point(0,212)[1],-.687,.30*scale,.054,.107,gilt,'metal')
}

export function palaceGate(f,x,w,details,capital) {
  const {point:p,R,height}=gateFrame(x,w)
  const main=w>7, span=R/3.71
  for(const s of [-1,1]){
    const post=x+s*(R+.23),rad=main?.345:.255
    f.cyl(post,.07,-.35,rad,5.68,ivory,rad*.99,14,'masonry',true)
    f.box(post,.27,-.35,rad*2.35,.49,rad*2.4,ivory)
    f.cyl(post,.5,-.35,rad*1.1,.17,0xb8ac9d,rad,16)
    capital(f,post,6.18,-.35,rad)
    f.box(post,6.25,-.35,rad*2.9,.24,rad*2.8,ivory)
    f.box(post,6.43,-.35,rad*3.1,.09,rad*3.2,0xe4dbce)
    const at=(u,v,d=0)=>p(s*u,v,d)
    function rail(u,v,t,r) {
      f.box(at(u,v)[0],(height(v)+height(t))/2,-.812,r*span,height(v)-height(t),.095,cast,'metal')
    }
    rail(3,299,895,.091);rail(247,285,895,.104)
    rail(225,316,895,.054);rail(19,531,895,.054)
    rail(58,589,895,.052);rail(184,594,895,.052)
    section(f,rim.map(q=>at(...q)),.082,.098,charcoal)
    // Keep the structural medallions and dominant strokes in the permanent
    // mesh. The distant gates are open ironwork too, not a flat LOD image.
    for(const [v,r,h,n] of [[441,30,27,12],[515,51,60,18]]){
      const shape=Array.from({length:n+1},(_,i)=>at(125+r*Math.cos(i*2*PI/n),v+h*Math.sin(i*2*PI/n),.022))
      section(f,shape,(n===12?.038:.055)*span,.05,charcoal)
    }
    for(const m of [-1,1]){
      const cipher=[[0,478],[6,472],[3,468],[0,468],[7,465],[22,480],[9,509],[-20,540],[-29,541],[-36,533],[-34,525],[-29,524]]
      section(f,cipher.map(([u,v])=>at(125+m*u,v,.101)),.043*span,.05,gilt)
    }
    for(const [v,t] of [[375,414],[575,595]])section(f,[at(125,v,.02),at(125,t,.02)],.042,.05)
    for(const v of [595,795,894]) {
      const a=v===595?53:0, b=v===595?189:250
      f.box(at((a+b)/2,v)[0],height(v),-.812,(b-a)*R/250,.085,.118,cast,'metal')
    }
    // A Kalache sample only on the broad vertical stile. Nothing across
    // the holes: no opaque background, alpha mask, depth map or fake court.
    const corners=[at(224,795,.049),at(228,795,.049),at(228,595,.049),at(224,595,.049)]
    // A 2 by 3 pixel patch inside the grey stile, not a strip of
    // photographed relief or the spaces between ornaments.
    const samples=[[664.5,1133.5],[666.5,1133.5],[666.5,1130.5],[664.5,1130.5]]
    if(s<0){corners.reverse();samples.reverse()}
    f.quad(corners,0xffffff,'winter-iron',samples,1.22)
    for(const v of [345,575,823]) {
      const [u,y,z]=at(247,v)
      f.cyl(u,y-.10,z,.082*span,.2,cast,.082*span,8,'metal')
      f.box((u+post)/2,y,z,Math.abs(post-u),.07,.083,cast,'metal')
    }
  }
  eagle(f,x,p)
  if(main)details.add('Ковка',66,()=>filigree(f,p,span))
  else if(x<0){
    // Identical flanking leaves: retain one copy of their 19k-triangle
    // filigree and position the other with the measured axis separation.
    details.add('Ковка боковых ворот',66,()=>filigree(f,p,span),19.95)
  }
}

function filigree(f,p,span) {
  for(const s of [-1,1]){
    const at=(u,v,z=0)=>p(s*u,v,z)
    const stroke=(path,r=.042,d=.02,color=charcoal,th=.05)=>{
      const points=path.map(([u,v,t=0])=>at(u,v,d+t))
      // Round the bends of short forged leaves. Preserve both ends so the
      // resulting mitres continue to meet adjoining rails and medallions.
      const curved=points.length>3&&points.length<19&&r>=.038&&path[0].length===2
      const form=[points[0]]
      for(let j=1;j<points.length-1;j++){
        const a=points[j-1],b=points[j],c=points[j+1]
        if(!curved)form.push(b)
        else for(const neighbor of [a,c])form.push(b.map((v,k)=>v*.805+neighbor[k]*.195))
      }
      form.push(points.at(-1))
      section(f,form,r*span,th,color)
    }
    const bead=(u,v,r=.055,d=.06,color=charcoal)=>
      f.ball(...at(u,v,d),r*span,r,r*.79,color,'metal',5)
    const curl=(u,v,r,h,a,b,width=.038,d=.045,color=charcoal,scale=.34)=>{
      const n=Math.ceil(Math.abs(b-a)*5)
      const curve=[]
      for(let j=0;j<=n;j++){
        const t=j/n,rad=1-(1-scale)*t,w=(a+(b-a)*t)*PI
        curve.push([u+r*rad*Math.cos(w),v+h*rad*Math.sin(w),.012*Math.sin(PI*t)])
      }
      stroke(curve,width,d,color)
    }
    function leaf(a,b,r,z=.083,color=charcoal){
      const mids=[a,[(2*a[0]+b[0])/3,(2*a[1]+b[1])/3],
        [(a[0]+2*b[0])/3,(a[1]+2*b[1])/3],b]
      section(f,mids.map(([u,v],i)=>at(u,v,z+.03*Math.sin(i*PI/3))),
        t=>span*(.012+r*Math.sin(t*PI)),.043,color)
    }
    // The top rail and small ovals below its scalloped crest.
    stroke(rim.slice(3).map(([u,v])=>[u,v+15]),.036,.01)
    for(const [u,v] of [[85,371],[126,378],[158,371],[183,351],[198,324]]) {
      curl(u,v,6.5,6.6,0,2,.028,.021,charcoal,1)
    }
    // Scrolls tying the leaf stile, the central shell and outer hinge.
    stroke([[4,297],[5,359],[14,385],[10,417],[4,444],[4,516]],.076,.023)
    stroke([[4,398],[17,365],[34,354],[67,351],[49,368],[37,395]],.056,.032)
    stroke([[4,484],[27,458],[41,425],[48,401],[59,389],[80,390],[91,404],[87,417]],.048,.024)
    stroke([[3,501],[21,510],[40,499],[59,475],[62,442],[52,410],[35,388],[32,368]])
    curl(44,391,21,24,1.2,3.54,.052,.064)
    curl(31,522,27,25,.86,3.41,.054,.08)
    curl(19,575,19,29,.46,2.69,.041,.046)
    for(let i=0;i<5;i++)leaf([7,393],[11+i*9,327+i*8],.066)
    for(let i=0;i<4;i++)leaf([26,523],[13+i*11,583-i*5],.095)
    for(let i=0;i<4;i++)leaf([6,482],[2+i*9,438+i*5],.088,.087)
    for(const m of [-1,1]) {
      const path=(coords,r,d,c)=>stroke(coords.map(([u,v])=>[125+m*u,v]),r,d,c)
      path([[0,389],[26,383],[42,375],[57,374],[66,386],[62,398],[40,405],[23,418]])
      path([[0,415],[18,402],[35,405],[46,417],[52,442],[41,469],[41,488]])
      path([[0,580],[21,574],[40,564],[53,547],[60,524],[57,491],[44,475],[25,463],[19,450]],.041,.043)
      curl(125+m*38,469,12,15,m>0?.4:.6,m>0?-1.98:2.98,.042,.055)
      for(let i=0;i<3;i++)leaf([125+m*24,572],[125+m*(50+6*i),557-i*12],.073)
      // Interlaced gilded cipher, open counters rather than a gold sticker.
      path([[0,515],[15,491],[24,480],[19,501],[24,516],[33,518],[37,510],[36,505]],.039,.098,gilt)
      path([[0,510],[15,530],[24,545],[30,548],[33,545]],.037,.087,gilt)
      path([[0,524],[5,534],[3,543],[0,545]],.031,.118,gilt)
      bead(125+m*22,480,.038,.099,gilt)
    }
    for(const u of [120,125,130])stroke([[u,544],[u,563]],.025,.10,gilt)
    for(const v of [544,562])stroke([[118,v],[132,v]],.023,.10,gilt)
    for(const v of [464,563]) {
      const row=v===464?456:575
      f.bar(at(125,v,.10),at(125,row,.018),.019*span,cast)
    }
    for(const m of [-1,1]) f.bar(at(125+m*33,534,.10),at(125+m*47,534,.018),.019*span,cast)
    // Broad acanthus stems spring from the hinge-side band.
    stroke([[224,315],[208,327],[200,358],[210,387],[215,411],[209,432],[194,450],[186,468],[181,502],[193,530],[208,552],[216,582],[225,593]],.053,.017)
    curl(201,443,23,29,.82,-1.8,.059,.042)
    curl(199,501,24,29,.52,2.91,.042,.044)
    curl(181,389,12,20,.48,-2.16)
    for(let i=0;i<5;i++)leaf([198,450],[176+i*9,411+(i-2)**2*4],.076)
    for(let i=0;i<4;i++)leaf([189,533],[177+i*13,564-(i-2)**2*6],.065)
    for(let k=0;k<17;k++) {
      const y=317+k*33.8, u=236
      stroke([[u,y],[u-7,y+6],[u-7,y+13],[u+7,y+21],[u+7,y+28],[u,y+34]],.029,.026)
      stroke([[u,y],[u+7,y+6],[u+7,y+13],[u-7,y+21],[u-7,y+28],[u,y+34]],.029,.026)
    }
    // Kalache's lower leaf: nested lozenges between opposed C-scrolls.
    for(const m of [-1,1]){
      const flip=coords=>coords.map(([u,v])=>[121+m*u,v])
      stroke(flip([[0,595],[10,637],[29,625],[37,608],[53,598],[58,619],[55,639],[41,649],[50,682],[30,673],[19,691],[26,706],[41,703],[53,733],[55,769],[40,783],[18,781],[0,794]]),.049,.011)
      stroke(flip([[0,641],[20,669],[27,699],[8,739],[0,783]]),.047,.015)
      stroke(flip([[0,662],[14,690],[0,715]]),.052,.052)
      stroke(flip([[0,796],[22,825],[31,850],[27,872],[0,891]]),.049,.022)
      stroke(flip([[66,595],[78,614],[86,638],[75,658],[69,691],[84,702],[100,699],[104,708],[101,748],[92,776],[74,793]]),.044,.021)
      curl(121+m*37,747,22,32,m>0?.46:.54,m>0?-2.01:3.01)
      curl(121+m*85,618,19,31,.35,2.78)
      curl(121+m*85,735,15,28,.58,2.85)
      curl(121+m*66,845,39,47,.46,2.98,.055)
      for(const row of [627,764,825])leaf([121,row],[121+m*24,row-24],.065)
    }
    stroke([[121,792],[121,891]],.044,.027)
    stroke([[92,852],[150,852]],.042,.022)
    stroke([[121,664],[121,715]],.04,.032)
    for(const [u,v,r] of [[120,390,.087],[125,579,.089],[54,587,.086],[185,585,.095],[121,690,.108],[121,852,.119]]) {
      bead(u,v,r)
      for(let j=0;j<6;j++)leaf([u,v],[u+11*Math.cos(j*PI/3),v+15*Math.sin(j*PI/3)],.068,.052)
    }
    for(const u of [33,210])stroke([[u,793],[u+9,755],[u,720],[u+10,681],[u,631],[u+8,595]],.038,.017)
    for(let i=0;i<7;i++)leaf([8+i*2,247],[74-i*7,217+i*9],.049,.202-i*.004,gilt)
    for(const m of [-1,1]) {
      for(let i=0;i<7;i++){
        const u=121+m*(26+i*6)
        const v=548-5*i
        leaf([u,v],[u+m*(6+i*.77),v-12],.051,.078)
      }
    }
  }
}

// Reserve the old six always-on materials for the structural model. Group
// the small mouldings by frontage; the existing walk visibility pass clips
// a distant wing (and its shadow casters) as a unit, not one draw per pane.
export function palaceDetails(work) {
  const regions=new Map(),templates=new Map(),sectors=new Map()
  const glass=glazing(work.origin.parent)
  const collect=(name,mesh)=>{
    if(!sectors.has(name))sectors.set(name,[])
    sectors.get(name).push(mesh.isInstancedMesh?mesh:mesh.geometry)
  }
  // A viewpoint north of the *back* of the 24.25 m entrance tunnel
  // cannot see the front of the south range. Do not cull at the outer
  // wall: a grazing ray along one wing must still see the other wing.
  function setRange(mesh,sector,range){
    if(sector.startsWith('Площадь ')||sector.startsWith('Крыльцо ')){
      mesh.userData.range=310
      mesh.userData.minimumParentZ=-125.75
    }else mesh.userData.range=range
  }
  const finish=renderFinish(work.origin.parent)
  let plaster
  function dress(mesh){
    if(mesh.material.name!=='Palace Square: masonry')return
    if(!plaster){
      plaster=mesh.material.clone()
      plaster.map=finish.map
      plaster.color.copy(finish.color)
    }
    mesh.material=plaster
  }
  return {
    add(name,range,emit,copyOffset){
      if(!regions.has(name))regions.set(name,{range,tasks:[],copyOffset})
      regions.get(name).tasks.push(emit)
    },
    // All three storeys in a bay reuse a single solid template. The
    // transform carries the actual axis, width and bearing of that bay.
    // Avoid allocating hundreds of copies of the same rings and scrolls.
    bay(tile,key,frame,x,width,draw,y=0,z=0,depth=1,distant){
      if(!templates.has(key))templates.set(key,{draw,distant,tiles:new Map()})
      const {tiles}=templates.get(key)
      if(!tiles.has(tile))tiles.set(tile,[])
      const [a,,b]=frame.p(x,0,z),[u,,v]=frame.p(x+width,0,z),[p,,q]=frame.p(x,0,z+depth)
      tiles.get(tile).push(new T.Matrix4().set(u-a,0,p-a,a, 0,1,0,y, v-b,0,q-b,b, 0,0,0,1))
    },
    flush(){
      for(const mesh of work.origin.children)if(mesh.name.startsWith('Зимний дворец / '))dress(mesh)
      for(const [name,{range,tasks,copyOffset}] of regions){
        const begin=work.origin.children.length
        for(const draw of tasks)draw()
        work.flush('Зимний дворец · '+name)
        for(const mesh of work.origin.children.slice(begin)){
          setRange(mesh,name,range)
          collect(name,mesh)
          if(mesh.material.name==='Palace Square: glass')mesh.material=glass
          else dress(mesh)
          if(copyOffset){
            const copy=mesh.clone()
            copy.position.x=copyOffset
            work.origin.add(copy)
          }
        }
      }
      for(const [key,{tiles,draw,distant}] of templates){
        let far
        if(distant){
          distant(work.frame())
          work.flush('Профили')
          const simple=work.origin.children.at(-1)
          work.origin.remove(simple)
          far=simple.geometry
        }
        draw(work.frame())
        work.flush('Переплёты')
        const source=work.origin.children.at(-1)
        work.origin.remove(source)
        for(const [tile,matrices] of tiles){
          const mesh=new T.InstancedMesh(source.geometry,plaster,matrices.length)
          matrices.forEach((value,i)=>mesh.setMatrixAt(i,value))
          mesh.name='Зимний дворец · '+tile+' / переплёты '+key
          setRange(mesh,tile,56)
          if(far)mesh.userData.lod={at:tile==='Площадь 0'?92:42,far}
          mesh.castShadow=mesh.receiveShadow=true
          collect(tile,mesh)
          work.origin.add(mesh)
        }
      }
      // All pieces of a facade sector must switch together. A long wing
      // used to lose its end mullions while the near glazing was still lit.
      for(const layers of sectors.values()){
        const bounds=new T.Box3()
        for(const target of layers){
          if(!target.boundingBox)target.computeBoundingBox()
          bounds.union(target.boundingBox)
        }
        for(const target of layers)target.boundingBox.copy(bounds)
      }
      sectors.clear()
      regions.clear()
      templates.clear()
    },
  }
}

export function palaceVault(f,x,w){
  const r=w/2,end=-24.25,spring=6.28,h=2.28
  const p=(a,z)=>[x+r*Math.cos(a),spring+h*Math.sin(a),z]
  // The arc at the far end is open on the surveyed courtyard, 24.2 m
  // behind the south facade. Do not close this with a dark backing panel.
  for(let i=0;i<18;i++){
    const a=PI*i/18,b=PI*(i+1)/18
    f.quad([p(a,-2.6),p(b,-2.6),p(b,end),p(a,end)],0xa49888,'masonry',undefined,[.68,.68,1,1])
    const A=p(a,end),B=p(b,end)
    f.quad([B,[B[0],8.87,end],[A[0],8.87,end],A],0x719e8e)
  }
  f.box(x,.007,(end+.04)/2,w,.028,.04-end,0x645f59)
  for(const z of [-3.02,-8.12,-13.22,-18.32,-23.42]){
    const rib=Array.from({length:19},(_,i)=>p(PI*i/18,z))
    section(f,rib,.217,.34,0xc0b4a1,'masonry')
    for(const s of [-1,1]){
      const u=x+s*(r-.04)
      f.box(u,spring/2,z,.17,spring,.34,0xb8ab96)
      f.box(u,spring-.12,z,.36,.25,.58,0xd3c5af)
      f.box(u,.36,z,.33,.72,.54,0x857867)
    }
  }
  for(const s of [-1,1]){
    const u=x+s*(r+.18)
    f.box(u,spring/2,(end-2.6)/2,.36,spring,-end-2.6,0xa99e8c)
    f.box(u,.41,(end-2.6)/2,.52,.79,-end-2.6,0x756b62)
    f.box(u,spring-.12,(end-2.6)/2,.58,.20,-end-2.6,0xc6bbaa)
  }
}

// Narrow balcony and return rail behind the front rank of columns, visible
// above the inner order in Kalache's oblique photograph.
export function palaceBalcony(f,details) {
  const left=-5.35,right=3.15,w=right-left,x=(right+left)/2
  // Projecting clock case on the same axis above the balcony. The time
  // is fixed; this is architectural detail, not a live local clock.
  const dial=(a,r,d)=>[x+r*Math.sin(a),24.68+r*Math.cos(a),d]
  f.bar(dial(0,0,1.26),dial(0,0,1.436),.963,0xbda577,'metal',.92,36)
  f.bar(dial(0,0,1.431),dial(0,0,1.472),.831,0x353838,'metal',.831,36)
  // The gold Roman indices stand proud of the dark dial. Do not sample
  // the panorama for lettering: every stroke has its own side walls.
  const digits=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  digits.forEach((label,i)=>{
    const a=PI*i/6
    const width=c=>c==='I'?.056:.114
    let u=-Array.from(label).reduce((w,c)=>w+width(c),0)/2
    for(const c of label){
      const w=width(c),mid=u+w/2
      const pt=(r,k)=>[x+r*Math.sin(a)+k*Math.cos(a),24.68+r*Math.cos(a)-k*Math.sin(a),1.481]
      for(const sign of c==='I'?[0]:[-1,1]){
        const v=sign*.04
        f.bar(pt(.563,c==='V'?mid:mid-v),pt(.788,mid+v),.017,0xe4b556,'metal',.019,4)
      }
      u+=w
    }
  })
  for(const [a,r] of [[-PI/3,.48],[PI/3,.69]])f.bar(dial(a,0,1.517),dial(a,r,1.517),.044,gilt,'metal',.023)
  f.ball(x,24.68,1.54,.085,.085,.076,gilt,'metal',6)
  f.box(x,9.23,.665,w,.19,1.43,0xdfd5c4)
  f.box(x,9.34,.73,w+.12,.102,1.485,ivory)
  f.box(x,10.36,1.344,w,.067,.068,cast,'metal')
  f.box(x,9.55,1.344,w,.044,.049,cast,'metal')
  for(const u of [left,right]){
    f.box(u,10.36,.672,.067,.067,1.344,cast,'metal')
    f.box(u,9.55,.672,.044,.044,1.344,cast,'metal')
    for(let i=0;i<=6;i++)f.box(u,9.88,i*.224,.026,.978,.027,cast,'metal')
  }
  for(let i=1;i<40;i++)f.box(left+w*i/40,9.88,1.344,i%4?.024:.047,.98,.036,cast,'metal')
  details.add('Ковка',66,()=>{
    for(let i=0;i<20;i++){
      const c=left+w*(i+.5)/20
      section(f,[[c,9.55,1.345],[c+.196,9.96,1.345],[c,10.36,1.345],
        [c-.196,9.96,1.345],[c,9.55,1.345]],.024,.024)
      f.ball(c,9.96,1.361,.038,.045,.026,gilt,'metal',5)
    }
  })
}

// Curved baroque crown, projecting fillet, keystone and shell ribs.
// The offsets are local to the measured opening, not a uniform facade grid.
export function windowCrown(f,x,r,y1,ground,arched,sculpted=false) {
  const cream=0xf0e3ce, shade=0xb3a38b, gold=0xc4974d
  const w=r+.32,h=ground?.44:.345
  const path=[]
  for(let i=-4;i<=4;i++) {
    const t=i*.25
    const rise=arched?1-t*t:1-Math.abs(t)
    path.push([x+w*t,y1+.22+rise*h,.125])
  }
  const ridge=arched?path:[path[0],path[4],path[8]]
  section(f,ridge,.139,.242,cream,'masonry')
  // Recessed tympanum, with an attached return at each end. The lower
  // moulding and the shell sit on masonry, not floating above the arch.
  for(let i=1;i<ridge.length;i++) {
    const [a,c]=ridge[i-1],[b,d]=ridge[i]
    f.quad([[a,y1+.096,.067],[b,y1+.096,.067],[b,d,.067],[a,c,.067]],0xd7c8af)
  }
  f.box(x,y1+.092,.048,w*2,.087,.133,shade)
  for(const s of [-1,1]){
    f.box(x+s*w,y1+.158,.106,.24,.222,.237,shade)
    f.box(x+s*w,y1+.25,.153,.28,.066,.32,cream)
  }
  if(sculpted)return
  const y=y1+.23
  const fn=(u,v,d)=>[x+u*r,y+h*v,d]
  for(let i=-3;i<=3;i++){
    const a=fn((i-.75)*.095,.59-.05*i*i,.238)
    const b=fn((i+.75)*.095,.59-.05*i*i,.238)
    const c=fn(0,-.17,.23),tip=fn(i*.049,.39-.034*i*i,.343)
    for(const [p,q] of [[a,c],[c,b],[b,a]])f.quad([p,q,tip],gold)
    f.quad([a,b,c],shade)
  }
}
