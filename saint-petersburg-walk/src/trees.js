import * as T from 'three'
import { canvas, texture, Instances, Batch } from './geometry.js'
import { random } from './geography.js'

const tau=2*Math.PI
const broadleafHull=new T.IcosahedronGeometry(1,0).getAttribute("position")
const farHull=new T.OctahedronGeometry(1,0).getAttribute("position")

// This is small-scale leaf colour and light penetration, not a cut-out tree
// or a branch. It wraps around closed, independently lit volumes of foliage.
function foliageMap() {
  const size=256,c=canvas(size,size),rng=random(82913)
  for(let i=0;i<640;i++){
    const x=rng()*size,y=rng()*size,tilt=rng()*tau
    const width=2.4+rng()*3.42,length=width*(1.25+rng()*.9)
    const light=29+13*i/640+15*rng()
    c.fillStyle='hsl('+(69+24*rng())+' 34% '+light+'%)'
    for(const dx of [-size,0,size])for(const dy of [-size,0,size]){
      if(x+dx< -12||x+dx>size+12||y+dy< -12||y+dy>size+12)continue
      c.beginPath();c.ellipse(x+dx,y+dy,width,length,tilt,0,tau);c.fill()
    }
  }
  return texture(c.canvas)
}

// Tiled ridges follow the taper of each woody segment. Macro-relief is in
// the trunk rings themselves, not a projection of a photographed tree.
function barkMap(){
  const n=256,bytes=new Uint8Array(n*n*4),rng=random(112)
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const u=x*tau/n,v=z*tau/n
    const a=31*u+.85*Math.sin(5*u+v)+.42*Math.sin(11*u-2*v)+.25*Math.sin(13*u+5*v)
    const b=71*u+.92*Math.sin(9*u+3*v)+.71*Math.sin(23*u-6*v)
    const depth=1-Math.pow((1+Math.cos(a))*.5,4)
    const brightness=Math.round(85+85*depth+24*Math.sin(b)+13*Math.cos(5*u+v)+33*rng())
    const k=(z*n+x)*4
    bytes[k]=bytes[k+1]=bytes[k+2]=Math.min(255,brightness)
    bytes[k+3]=255
  }
  const map=new T.DataTexture(bytes,n,n,T.RGBAFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

function skeleton(seed,leaf,wood,foliage){
  const rand=random(seed),geometryRand=random(seed+551), twigs=new Batch(), leaves=new Batch(), tips=new Batch()
  const trunks=new Batch(),distant=new Batch()
  const tone=new T.Color('#837562'), a=new T.Vector3(),b=new T.Vector3()
  const oak=seed===24391
  function limb(x,y,z,u,v,w,r0,r1,batch=twigs,sides){
    const dir=new T.Vector3(u-x,v-y,w-z).normalize()
    a.crossVectors(dir,new T.Vector3(1,0,0)).normalize()
    b.crossVectors(dir,a)
    const n=sides??(batch===trunks?4:r0>.075?7:4)
    function point(k,top){
      const theta=k*tau/n
      const axis=top?[u,v,w]:[x,y,z]
      const radius=(top?r1:r0)*(1+.059*Math.cos(3*theta+seed))
      return axis.map((c,i)=>c+radius*(a.getComponent(i)*Math.cos(theta)+b.getComponent(i)*Math.sin(theta)))
    }
    for(let i=0;i<n;i++){
      const bark=tone.clone().multiplyScalar(.78+.36*rand())
      batch.quad(point(i,false),point(i+1,false),point(i+1,true),point(i,true),bark,
        i/n,y*.59,(i+1)/n,(y+Math.hypot(u-x,v-y,w-z))*.59)
    }
  }
  // Closed, irregular crowns. Per-face charts avoid the collapsed UV seams of
  // a radial fan while shared radial directions keep the lighting continuous.
  function lobe(batch,x,y,z,r,phi,tint,far=false){
    const geometry=far?farHull:broadleafHull
    const tilt=.23+geometryRand()*1.14,c=Math.cos(phi),s=Math.sin(phi)
    const ct=Math.cos(tilt),st=Math.sin(tilt)
    const normals=batch.shading??=[]
    for(let i=0;i<geometry.count;i++){
      const a=geometry.getX(i),b=geometry.getY(i),d=geometry.getZ(i)
      const ny=b*ct-d*st,nx=a*c-(b*st+d*ct)*s,nz=a*s+(b*st+d*ct)*c
      const taper=1+.14*Math.sin(13*nx+34*ny+19*nz+phi)
      const u=i%3===0?.025:i%3===1?.96:.44
      const v=i%3===2?.935:.052
      const shade=tint.clone().multiplyScalar(.82+.34*ny+.09*Math.sin(6*nz+2*nx))
      const k=batch.xyz.length/3
      batch.vertex(x+r*nx*taper,y+r*ny*taper*(oak?.93:1.04),z+r*nz*taper,u,v,shade)
      normals.push(nx*.76,ny*.80+.20,nz*.76)
      batch.indices.push(k)
    }
  }
  // Alternating leaf blades folded along their midrib. They grow from actual
  // subsidiary twigs. The two profiles are representative, not a tree census.
  function blade(x,y,z,phi,light){
    const len=(oak?.149:.114)*(.85+.43*rand())
    const tint=new T.Color().setHSL(.19+.067*rand(),.32+rand()*.22,.25+.16*rand()).multiplyScalar(light)
    const c=Math.cos(phi),s=Math.sin(phi),slope=rand()*.99-.58
    const k=tips.xyz.length/3
    function point(t,r,lift){
      tips.vertex(x+len*(t*c-r*s),y+len*(t*slope+lift),z+len*(t*s+r*c),t,r,tint)
    }
    point(0,0,0);point(1,0,-.13)
    for(const sign of [-1,1]){
      const j=tips.xyz.length/3
      if(oak){
        point(.20,.19*sign,.04);point(.34,.13*sign,.08)
        point(.49,.26*sign,.11);point(.61,.15*sign,.05);point(.79,.22*sign,.02)
        tips.indices.push(k,j,j+1,k,j+1,j+2,k,j+2,k+1,k+1,j+2,j+3,k+1,j+3,j+4)
      }else{
        point(.12,.32*sign,.06);point(.45,.37*sign,.13)
        tips.indices.push(k,j,j+1,k,j+1,k+1)
      }
    }
  }
  function spray(x,y,z,phi,r,t){
    const dx=Math.cos(phi)*r,dy=(rand()-.69)*r,dz=Math.sin(phi)*r
    limb(x,y,z,x+dx,y+dy,z+dz,.012,.003,tips,3)
    for(const direction of [-1,0,1]){
      const angle=phi+direction*.75
      const bx=x+.69*dx,by=y+.69*dy,bz=z+.69*dz
      const ax=.39*Math.cos(angle),ay=.2*direction-.06,az=.39*Math.sin(angle)
      limb(bx,by,bz,bx+ax,by+ay,bz+az,.005,.002,tips,3)
      for(let i=0;i<7;i++){
        const f=.19+.135*i
        blade(bx+ax*f,by+ay*f,bz+az*f,angle+(i%2?.84:-.84)+rand()*.47,.77+.48*t)
      }
    }
  }

  const lean=(rand()-.5)*.49
  limb(0,-.03,0,.03,.69,.01,.34,.23,twigs,11)
  limb(.03,.61,.01,lean,2.4,.02,.236,.19,twigs,11)
  limb(lean,2.29,.02,.06,3.8,.07,.2,.153,twigs,9)
  limb(.06,3.7,.07,-.15,7.9,.12,.16,.036)
  limb(0,0,0,-.15,7.9,.12,.23,.035,trunks)
  for(let j=0;j<6;j++){
    const phi=j*tau/6+rand()*.36
    limb(.11*Math.cos(phi),.42,.11*Math.sin(phi),.54*Math.cos(phi),-.04,.54*Math.sin(phi),.126,.049,twigs,5)
  }
  for(let i=0;i<18;i++){
    const t=i/18,phi=i*2.39+rand()*.45,h=2.38+t*4.85
    const spread=(1.34+rand()*1.35)*(.87+.25*Math.sin(t*5))*(oak?1.18:.98)
    const x=spread*Math.cos(phi),z=spread*Math.sin(phi),y=h+.76+rand()*1.15
    const root=h<3.8?lean+(.06-lean)*(h-2.4)/1.4:.06-.21*(h-3.8)/4.1
    limb(root,h,.06,x*.52,y-.59,z*.52,.085,.044)
    limb(x*.52,y-.59,z*.52,x,y,z,.051,.018)
    if(i%3===0)limb(0,h,0,x,y,z,.095,.026,trunks)
    const hue=new T.Color().setRGB(.50+rand()*.18,.55+rand()*.20,.39+rand()*.21)
      .multiplyScalar(.75+.43*t)
    const size=.96+.43*rand()
    lobe(distant,x,y+.33,z,size*1.52,phi,hue,true)
    lobe(leaves,x,y+.33,z,size*1.36,phi,hue)
    if(i<14){
      for(const side of [-1,0,1]){
        const dir=phi+side*(.66+rand()*.58)
        spray(x,y,z,dir,1.59*size,t)
      }
    }
  }
  const collector=new T.Group()
  function crownGeometry(batch){
    const g=batch.mesh(collector,leaf).geometry
    g.setAttribute('normal',new T.Float32BufferAttribute(batch.shading,3))
    g.normalizeNormals()
    return g
  }
  return {
    farStem:trunks.mesh(collector,wood).geometry,farCrown:crownGeometry(distant),
    stem:new Instances(twigs.mesh(collector,wood).geometry,wood),
    crown:new Instances(crownGeometry(leaves),leaf),
    detail:new Instances(tips.mesh(collector,foliage).geometry,foliage),
  }
}

export function treeNursery(map=foliageMap()){
  const leaf=new T.MeshLambertMaterial({map,alphaTest:.52,side:T.DoubleSide,vertexColors:true})
  // Thin the outermost sprays. Oblique foliage reveals the twigs below
  // rather than drawing a solid straight line at the hull silhouette.
  leaf.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
      float border=(1.-smoothstep(.2,.6,facing))*(1.-smoothstep(24.,85.,length(vViewPosition)));
      diffuseColor.a*=1.-border*clamp(1.05-diffuseColor.g*1.98,.25,.73);
      #include <alphatest_fragment>`)
  }
  const bark=barkMap()
  const wood=new T.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.012,roughness:.88,vertexColors:true,side:T.DoubleSide})
  const foliage=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const trees=[skeleton(7313,leaf,wood,foliage),skeleton(24391,leaf,wood,foliage),skeleton(401,leaf,wood,foliage)]
  function add(x,z,height,width,angle,seed,rand){
    const tree=trees[seed%trees.length],tone=new T.Color().setRGB(.76+rand()*.3,.8+rand()*.33,.7+rand()*.34)
    for(const obj of [tree.stem,tree.crown,tree.detail])obj.add(x,0,z,width/7.9,height/11.2,width/7.9,tone,angle)
  }
  function finish(scene){
    const pools=[]
    for(const tree of trees){
      for(const m of tree.stem.build(scene,true,true,101,303)){
        m.userData.lod={at:74,far:tree.farStem};m.name='Сад / ствол и скелетные ветви'
      }
      for(const m of tree.crown.build(scene,true,false,101,345)){
        m.userData.lod={at:74,far:tree.farCrown};m.name='Сад / объёмная крона'
      }
      const {geometry,material,items}=tree.detail
      if(!items.length)continue
      const mesh=new T.InstancedMesh(geometry,material,items.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.name='Сад / побеги и листья'
      mesh.count=0;mesh.receiveShadow=true;mesh.visible=false
      scene.add(mesh);pools.push({mesh,items})
    }
    // Compact the nearest trees into at most three draws, not a draw for
    // every tree cell. A change of viewing direction needs no repacking.
    const transform=new T.Object3D()
    let prevX=Infinity,prevZ=Infinity,profile
    return function update({x,z},quality){
      if(profile===quality&&(x-prevX)**2+(z-prevZ)**2<.49)return
      prevX=x;prevZ=z;profile=quality
      const limit=({low:9,balanced:14,high:17,ultra:22})[quality]??14
      for(const {mesh,items} of pools){
        mesh.count=0
        for(const item of items){
          if((item.x-x)**2+(item.z-z)**2>limit**2)continue
          transform.position.set(item.x,0,item.z)
          transform.scale.set(item.sx,item.sy,item.sz)
          transform.rotation.y=item.angle
          transform.updateMatrix()
          mesh.setMatrixAt(mesh.count,transform.matrix)
          mesh.setColorAt(mesh.count++,item.color)
        }
        mesh.visible=mesh.count>0
        if(!mesh.visible)continue
        mesh.computeBoundingSphere()
        for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
          attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*mesh.count);attr.needsUpdate=true
        }
      }
    }
  }
  return {add,finish}
}
