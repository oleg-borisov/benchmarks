import * as T from 'three'
import { Batch } from './geometry.js'

// Repeated cast details share one indexed geometry per type and two LODs.
// Local x follows the square frontage, z is positive towards the square.
const plaster=new T.Color('#e6dfc9'), high=new T.Color('#f3efdf'), hollow=new T.Color('#a89c83')
const base=new T.Color('#aa8261'), mid=new T.Color('#c7bca4'), dark=new T.Color('#867965')
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
const tau=2*Math.PI
const tone=(color,t)=>color.clone().multiplyScalar(t)

function box(b,a,c,y,h,back,d,col){
  b.quad([a,y,d],[c,y,d],[c,h,d],[a,h,d],col)
  b.quad([a,y,back],[a,y,d],[a,h,d],[a,h,back],col)
  b.quad([c,y,d],[c,y,back],[c,h,back],[c,h,d],col)
  b.quad([a,h,d],[c,h,d],[c,h,back],[a,h,back],col)
  b.quad([a,y,back],[c,y,back],[c,y,d],[a,y,d],col)
}

// Rings compiled with continuous shared vertices along a turned profile.
function turn(b,x,z,rows,n,col){
  const origin=b.xyz.length/3,step=rows.length
  each(n,i=>{
    const a=i*tau/n,c=Math.cos(a),s=Math.sin(a)
    for(const [h,r,t=r,shade=1] of rows)
      b.vertex(x+c*r,h,z+s*t,0,0,tone(col,shade))
    for(let j=1;j<step;j++){
      const l=origin+i*step+j-1,r=origin+((i+1)%n)*step+j-1
      b.indices.push(l,l+1,r+1,l,r+1,r)
    }
  })
}

function disk(b,x,y,r,s,z,d,col,n=12){
  const p=(i,t)=>[x+r*Math.cos(i*tau/n),y+s*Math.sin(i*tau/n),t]
  each(n,i=>{
    b.quad(p(i,z),p(i+1,z),p(i+1,d),p(i,d),col)
    const k=b.xyz.length/3
    for(const a of [p(i,d),p(i+1,d),[x,y,d]])b.vertex(...a,0,0,col)
    b.indices.push(k,k+1,k+2)
  })
}

// Raised two-sided ridge (spiral, feather, hair curl, leaf or acanthus).
function vein(b,x,y,u,v,r,z,h,col){
  const scale=r/Math.hypot(u-x,v-y),dx=(v-y)*scale,dy=(x-u)*scale
  const p=[(x+u)/2+dx,(y+v)/2+dy,z],q=[(x+u)/2-dx,(y+v)/2-dy,z]
  const a=[x,y,z],c=[u,v,z],tip=[(x+u)/2,(y+v)/2,h]
  b.quad(p,a,tip,c,col)
  b.quad(q,c,tip,a,col)
}

function volute(b,x,y,side,near){
  disk(b,x,y,.321,.335,-1.192,.104,mid,near?24:12)
  if(!near)return
  const pt=(i,r,z)=>{
    const a=.5*Math.PI-3.74*Math.PI*i/32
    return [x+side*(.29-.246*i/32+r)*Math.cos(a),
      y+(.29-.246*i/32+r)*Math.sin(a),z]
  }
  each(32,i=>{
    b.quad(pt(i,-.037,.101),pt(i+1,-.037,.101),pt(i+1,0,.159),pt(i,0,.159),plaster)
    b.quad(pt(i,0,.159),pt(i+1,0,.159),pt(i+1,.037,.101),pt(i,.037,.101),high)
  })
  disk(b,x,y,.044,.044,.107,.166,high,8)
}

function ionic(b,near){
  const d=-.57
  const n=near?96:20
  box(b,-.81,.81,11.316,11.391,-1.34,.192,hollow)
  turn(b,0,d,near?[[11.385,.752],[11.425,.794],[11.481,.801],[11.526,.742],
    [11.578,.688],[11.646,.754],[11.683,.742],[11.742,.682]]:
    [[11.385,.785],[11.624,.778],[11.742,.682]],near?28:16,base)

  // Twenty-four actual scoops between narrow fillets, not a stripe map.
  // Keep the shaft tapered, shade the neck and inner side of the recess.
  const rings=near?[[11.723,.677,.71],[12.143,.674,.97],[20.24,.551,.956],[20.816,.541,.582]]:
    [[11.723,.677,.901],[20.816,.541,.831]]
  const start=b.xyz.length/3
  each(n,i=>{
    const a=i*tau/n,co=Math.cos(a),si=Math.sin(a)
    const cut=near?[0,.019,.052,.019][i%4]:0
    const light=(.69+.31*Math.max(0,si))*(1-2.7*cut)
    for(const [y,r,shade] of rings)b.vertex((r-cut)*co,y,d+(r-cut)*si,0,0,tone(high,shade*light))
    for(let k=1;k<rings.length;k++){
      const l=start+i*rings.length+k-1,r=start+(i+1)%n*rings.length+k-1
      b.indices.push(l,l+1,r+1,l,r+1,r)
    }
  })
  turn(b,0,d,near?[[20.702,.54],[20.754,.588],[20.806,.598],[20.851,.538],
    [20.924,.586],[21.028,.667],[21.183,.686],[21.337,.683]]:
    [[20.7,.54],[21.347,.686]],near?26:14,plaster)
  if(near)each(13,i=>{
    const x=(i-6)*.079
    vein(b,x-.016,20.86,x+.013,21.118,.038,-.007,.129,plaster)
  })
  for(const s of [-1,1])volute(b,s*.524,21.154,s,near)
  box(b,-.788,.788,21.397,21.546,-1.334,.181,plaster)
  if(near)box(b,-.854,.854,21.523,21.594,-1.385,.217,high)

  // Twelve small tablets in the entablature, one above each shaft.
  box(b,-.674,.674,22.58,23.338,-.025,.092,mid)
  disk(b,0,22.899,.257,.293,.091,.171,plaster,near?16:8)
  if(near)for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const a=i*.316
      vein(b,s*(.213+.19*Math.cos(a)),22.621+.086*i,
        s*(.533-.048*i),22.913+.095*i,.078,.092,.183,high)
    }
  }
}

function repeatLeaves(b,side,y,r){
  // Separate pairs of folded leaves grow up both sides of each loop.
  each(7,i=>{
    const a=(i+.28)*Math.PI/7,t=(i+1.12)*Math.PI/7
    const u=.395*Math.sin(a),v=y-r*Math.cos(a)
    for(const s of [-1,1]){
      const x=(.395+s*.105)*Math.sin(t),h=y-(r+.084*s)*Math.cos(t)
      vein(b,side*u,v,side*x,h,.064,.083,.176+i*.003,s===1?plaster:mid)
    }
  })
}

function garland(b,near){
  box(b,-.052,.052,2.247,8.059,.008,.107,mid)
  box(b,-.545,.545,5.953,6.994,.001,.108,hollow)
  for(const x of [-.243,.243]){
    box(b,x-.217,x+.217,6.028,6.929,.096,.159,plaster)
    if(near){
      box(b,x-.173,x+.173,6.089,6.866,.148,.165,mid)
      box(b,x-.145,x+.145,6.121,6.837,.163,.175,plaster)
    }
  }
  box(b,-.609,.609,9.264,9.573,0,.132,plaster)
  box(b,-.715,.715,9.544,9.628,0,.216,mid)
  // Three linked laurel loops hung below paired rectangular tablets.
  for(const [y,r] of [[3.021,.535],[4.161,.605],[5.387,.62]]){
    const p=(i,w,z)=>[(.399+w)*Math.cos(tau*i/16),y+(r+w)*Math.sin(tau*i/16),z]
    each(16,i=>{
      b.quad(p(i,-.051,.095),p(i,.061,.095),p(i+1,.061,.095),p(i+1,-.051,.095),mid)
    })
    if(near)for(const side of [-1,1])repeatLeaves(b,side,y,r)
  }
  // Winged head and wreath, derived from the close-up on the normal view.
  turn(b,0,.138,[[7.044,.076,.077],[7.187,.098,.118],[7.267,.166,.149],
    [7.427,.248,.192],[7.581,.23,.186],[7.759,.219,.146],[7.817,.103,.08]],near?16:8,mid)
  for(const s of [-1,1]){
    for(let i=0;i<(near?6:2);i++)
      vein(b,s*(.121+i*.028),7.803-i*.029,s*(.626-i*.058),7.264+i*.025,.099,.085,.239,plaster)
    if(near){
      vein(b,0,7.548,s*.187,7.579,.032,.311,.369,high)
      vein(b,s*.042,7.479,s*.159,7.498,.021,.325,.335,dark)
      vein(b,s*.04,7.508,s*.151,7.511,.027,.325,.352,plaster)
      vein(b,0,7.3,s*.089,7.298,.025,.296,.336,plaster)
      for(let i=0;i<6;i++){
        const a=i*.367
        disk(b,s*(.036+.216*Math.sin(a)),7.507+.25*Math.cos(a),.062,.081,
          .145,.294-.025*i,i%2?plaster:mid,7)
      }
    }
  }
  if(near){
    vein(b,0,7.536,0,7.352,.051,.323,.394,plaster)
    vein(b,-.072,7.277,.072,7.277,.009,.314,.32,dark)
  }
  const p=(i,w,z)=>[w*Math.cos(tau*i/18),8.482+w*Math.sin(tau*i/18),z]
  each(18,i=>{
    b.quad(p(i,.246,.063),p(i,.388,.063),p(i+1,.388,.063),p(i+1,.246,.063),mid)
    if(near){
      const a=p(i,.27),c=p(i+1,.405)
      vein(b,a[0],a[1],c[0],c[1],.068,.064,.148,plaster)
    }
  })
  for(const s of [-1,1])vein(b,0,8.146,s*.536,7.972,.081,.049,.153,plaster)
}

export function addGuardCasts(scene,stats,ring){
  const [x,z]=ring[12],[u,v]=ring[11],len=Math.hypot(u-x,v-z)
  const dx=(u-x)/len,dz=(v-z)/len
  const mat=new T.MeshStandardMaterial({roughness:.833,vertexColors:true,side:T.DoubleSide})
  function instances(build,n,step,title){
    const geometry=near=>{
      const b=new Batch()
      build(b,near)
      return b.mesh(new T.Group(),mat).geometry
    }
    const mesh=new T.InstancedMesh(geometry(true),mat,n)
    mesh.userData.lod={at:84,far:geometry(false)}
    mesh.name='Фасад / Штаб Гвардейского корпуса / '+title
    const m=new T.Matrix4().makeRotationY(-Math.atan2(dz,dx))
    each(n,i=>{
      const t=len/2+step*(i-(n-1)/2)
      mesh.setMatrixAt(i,m.setPosition(x+dx*t,0,z+dz*t))
    })
    mesh.castShadow=mesh.receiveShadow=true
    mesh.computeBoundingSphere()
    stats.triangles+=n*mesh.geometry.index.count/3
    scene.add(mesh)
  }
  instances(ionic,12,5.14,'Ионический ордер')
  instances(garland,8,5.145,'Венки и маски')
  stats.columns+=12
}
