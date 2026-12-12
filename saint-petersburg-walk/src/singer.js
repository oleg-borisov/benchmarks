import * as T from 'three'
import { Batch } from './geometry.js'
import { glazing } from './citySurface.js'
import { singerPlan as plan, singerAxes } from './singerPlan.js'
import { fabric, each, both, granite, weathered, base, stone, copper, deep, pale, slate, gold, ash,
  bronze, dark, iron, oak, sky, glass, warm, end } from './singerForms.js'
import { figure, railing, sconce, bookshop, nameplate } from './singerOrnament.js'
import { lantern } from './singerLantern.js'

const {belt,eave,attic,mansard}=plan
const {cos,sin,PI}=Math

// Extrados, intrados, soffit and the glazing share the same sampled curve.
// Each arch bounds a real void in the wall and has a continuous stone return.
// At street level the large rusticated voussoirs follow the reveal.
function opening(f,x,r,lo,top,rise,extent,d,back,col,isDoor=false) {
  const {solid:b,pane,quad,box,panel,trim:t}=f
  const bottom=extent[0],ceiling=extent[1],spring=top-rise
  const lower=ceiling===belt,arched=rise>0,shop=lower&&!isDoor&&r>1
  const n=arched?(lower||rise>1.3?16:12):1
  const [a,c]=extent.slice(2)
  const l=x-r,h=x+r
  // Wall colour is deliberately not applied to the glazing.
  for(const [u,v] of [[a,l],[h,c]])box(b,u,v,bottom,ceiling,d-.3,d,col)
  box(b,l,h,bottom,lo,d-.3,d,col)
  box(b,l-.045,h+.045,lo-.108,lo,back,d+.071,lower?base:ash)
  for(const u of [l,h]) {
    quad(b,[u,lo,d],[u,spring,d],[u,spring,back],[u,lo,back],lower?base:ash)
    box(b,u-.051,u+.051,lo,spring,back-.08,back+.097,lower?bronze:oak)
    box(t,u-.049,u+.049,lo,spring,d-.095,d+.049,col)
  }
  const arc=(i,w=0,z=d)=>[x-(r+w)*cos(i*PI/n),spring+(rise+w)*sin(i*PI/n),z]
  each(n,i=>{
    const p=arc(i),q=arc(i+1),u=arc(i,0,back),v=arc(i+1,0,back)
    quad(b,p,q,[q[0],ceiling,d],[p[0],ceiling,d],col)
    quad(b,u,p,q,v,lower?base:ash)
    if(!arched)return
    quad(shop?f.crystal:pane,[u[0],spring,back],[v[0],spring,back],v,u,isDoor?iron:lower?sky:glass)
    if(shop){
      const rear=back-1.071
      quad(b,[u[0],spring,rear],[v[0],spring,rear],[v[0],v[1],rear],[u[0],u[1],rear],end)
      quad(b,[u[0],u[1],rear],[v[0],v[1],rear],v,u,base)
    }
    quad(b,arc(i,.008,d+.034),arc(i+1,.008,d+.034),arc(i+1,.13,d+.052),arc(i,.13,d+.052),col)
    quad(b,arc(i,.008,back+.065),arc(i+1,.008,back+.065),arc(i+1,-.068,back+.063),arc(i,-.068,back+.063),lower?bronze:oak)
    if(lower&&i%2===0) {
      const k=i+.027,j=i+1.977
      quad(t,arc(k,.145,d+.133),arc(j,.145,d+.133),arc(j,.442,d+.167),arc(k,.442,d+.167),granite)
      quad(t,arc(k,.145,d),arc(k,.145,d+.133),arc(k,.442,d+.167),arc(k,.442,d),end)
      quad(t,arc(k,.145,d),arc(j,.145,d),arc(j,.145,d+.133),arc(k,.145,d+.133),base)
    }
  })
  // Clear shop fronts have a real back wall and a short row of lit bookcases.
  if(shop) {
    panel(f.crystal,l,h,lo,spring,back,sky)
    const z=back-1.071
    box(b,l-.02,h+.02,lo,spring,z-.03,z,dark)
    for(const u of [l,h])quad(b,[u,lo,z],[u,lo,back],[u,spring,back],[u,spring,z],end)
    quad(b,[l,lo,z],[h,lo,z],[h,lo,back],[l,lo,back],base)
    for(let i=0;i<4;i++){
      const y=lo+.066+i*.433
      box(b,l+.04,h-.04,y,y+.048,z,z+.412,oak)
      each(15,j=>{
        const u=x+(j-7)*r/8.37
        const hue=[granite,copper,base,bronze,ash,slate,oak,stone][(i*5+j*7+Math.round(x))%8]
        const hw=(.06+.011*((i+j)%3))
        box(t,u-hw,u+hw,y+.05,y+.26+((i*3+j)%5)*.032,z+.01,z+.308,hue)
        panel(t,u-hw+.009,u+hw-.009,y+.104,y+.12,z+.31,ash)
      })
    }
    for(const u of [x-.591,x+.591])f.oval(f.bulb,u,spring-.64,z+.3,.131,.079,.12,warm)
  } else panel(pane,l,h,lo,spring,back,isDoor?iron:lower?sky:glass)
  const stats=f.stats
  if(isDoor)stats.doors++;else stats.windows++
  if(arched)stats.arches++
}

function bracket(f,x,y,d,r=.31){
  const {metal:t,blade,oval}=f
  oval(t,x,y,d,r*.43,r*.591,r*.408,pale)
  both(s=>each(3,j=>blade(t,x,y-.085,d,x+s*r*(.593+j*.246),y+r*(.79-.32*j),d+.132,.079,j===0?deep:copper)))
  blade(t,x,y+.12,d,x,y-.313,d+.082,.079,copper)
}

function baseFloor(f,x,a,c,d,main,narrow,gate) {
  const {solid:b,trim:t,box}=f
  const r=narrow?.59:f.round?1.296:main?1.59:gate?1.707:1.886
  const back=d-(gate?.748:main?.48:.392),sill=main||gate?.022:1.129
  if(narrow){
    for(const [y,h] of [[-.12,4.234],[4.234,belt]])
      opening(f,x,r,y<0?sill:4.963,h-.691,0,[y,h,a,c],d,back,granite)
  }else{
    opening(f,x,r,sill,7.314,1.43,[-.12,belt,a,c],d,back,granite,main||gate)
    if(main) bookshop(f,x,2*r,back+.028)
    if(gate){
      box(b,x-r,x+r,.012,4.504,back-.06,back+.013,dark)
      each(21,i=>{
        const u=x+(i-10)*r/10.64
        box(t,u-.021,u+.021,.047,4.514,back,back+.083,iron)
      })
      for(const y of [.23,2.573,4.365])box(b,x-r,x+r,y,y+.086,back,back+.115,iron)
    }
    if(!main&&!gate) {
      box(b,x-r,x+r,3.825,4.412,back-.044,back+.084,dark)
      for(const y of [3.84,4.38])box(t,x-r,x+r,y,y+.029,back+.078,back+.109,gold)
    }
    bracket(f,x,7.527,d+.181,.444)
  }
  for(const [u,v] of [[a,x-r],[x+r,c]]){
    box(b,u,v,-.126,1.033,d-.061,d+.196,base)
    box(b,u,v,1.033,1.171,d-.054,d+.24,granite)
    each(9,i=>{
      const y=1.192+i*.52
      const p=d+(i%2?.041:.151)
      box(b,u,v,y+.022,y+.441,d-.023,p,i%2?granite:weathered)
      for(const [h,k] of [[y+.022,y-.006],[y+.441,y+.47]])
        f.quad(b,[u,h,p],[v,h,p],[v,k,p-.036],[u,k,p-.036],granite)
    })
    box(b,u,v,5.852,5.974,d-.035,d+.188,granite)
  }
  box(b,a,c,belt-.32,belt-.209,d-.12,d+.394,end)
  box(b,a,c,belt-.21,belt,d-.09,d+.723,base)
  box(b,a,c,belt-.047,belt+.054,d+.49,d+.779,iron)
}

// Storeys 3 to 5 share one tall stone aperture; the Art Nouveau risalits
// extend to the sixth floor and have profiled semicircular hoods instead.
function upper(f,x,a,c,d,main,narrow) {
  const {solid:b,trim:t,box,beam,quad}=f
  const r=narrow?.567:f.round?1.294:main?1.794:1.867
  const back=d-(main?.24:.384),top=main?24.748:19.371
  const base=8.494
  const r0=main?1.716:1.213
  if(narrow) {
    for(const [k,h] of [[belt,12.021],[12.021,15.992],[15.992,attic]]){
      opening(f,x,r,k+.731,h-.764,0,[k,h,a,c],d,back,stone)
      box(b,x-.8,x+.8,k+.532,k+.729,d-.015,d+.251,ash)
    }
  }else{
    opening(f,x,r,base,top,r0,[belt,main?25.946:attic,a,c],d,back,stone)
    // Each floor is divided by a shadow line, an inset gold spandrel and two
    // real oak mullions. Frames recede behind the living edge of the opening.
    const bottom=[base,12.452,16.414,...(main?[20.36]:[])]
    bottom.forEach((y,i)=>{
      const h=bottom[i+1] || top-r0
      both(s=>{
        const p=x+s*r*.368
        box(b,p-.054,p+.054,y,h,back-.033,back+.104,oak)
        box(t,p-.028,p+.028,y,h,back+.101,back+.138,bronze)
      })
      if(i){
        box(b,x-r,x+r,y-.666,y,back-.012,back+.143,i===3?oak:ash)
        box(b,x-r,x+r,y-.562,y-.152,back+.138,back+.164,i===3?bronze:gold)
        railing(f,x-r+.025,x+r-.025,y,main&&i===2?d+.942:d+.103,main&&i===2)
      }
    })
    const spring=top-r0
    box(t,x-r,x+r,spring-.049,spring+.049,back-.048,back+.089,oak)
    if(main) {
      for(let j=1;j<=5;j++){
        const angle=j*PI/6
        beam(b,x,spring-.116,x+r*cos(angle),spring+r0*sin(angle),.077,back,back+.111,oak)
      }
      const at=(i,r,z)=>[x+r*cos(i*PI/20),spring+r0*sin(i*PI/20)*r/(f.round?1.26:1.79),z]
      each(20,i=>{
        for(const [k,p,z,col] of [[.06,.185,.217,ash],[.19,.342,.425,copper],[.334,.472,.321,stone],
            [.474,.562,.359,ash],[.558,.721,.405,stone],[.722,.821,.453,copper]]){
          const z0=d+z
          quad(b,at(i,r+k,z0),at(i,r+p,z0),at(i+1,r+p,z0),at(i+1,r+k,z0),col)
          quad(b,at(i,r+k,d-.075),at(i,r+k,z0),at(i+1,r+k,z0),at(i+1,r+k,d-.075),col)
        }
      })
      both(s=>figure(f,x+s*(r+.396),d+.48,s))
      if(!f.round)bracket(f,x,25.764,d+.159,.54)
    }else bracket(f,x,19.588,d+.199,.398)
  }
  // Alternate chamfered granite joints are short of the opening, not stripes
  // laid across glass. The reveal stays clean when seen from the side.
  for(const [u,v] of [[a,x-r],[x+r,c]]){
    each(20,i=>{
      const y=8.46+i*.472
      box(t,u,v,y,y+.022,d-.015,d+.012,ash)
    })
    for(const y of [11.84,15.791])box(t,u,v,y,y+.163,d-.024,d+.066,ash)
  }
  if(main){
    const l=x-r-.025,h=x+r+.025
    nameplate(f,l,h,d+.558)
    both(s=>{
      const p=x+s*(r+.178)
      box(b,p-.161,p+.161,belt,9.585,d-.09,d+.59,granite)
      box(b,p-.188,p+.188,9.546,9.634,d-.09,d+.644,ash)
    })
  }else{
    box(b,a,c,8.106,8.666,d-.016,d+.301,stone)
    if(!narrow)each(4,i=>bracket(f,x+(i-1.5)*.863,8.363,d+.322,.192))
  }
}

function cornice(f,x,a,c,d,narrow) {
  const {solid:b,trim:t,box}=f
  const n=narrow?1:3,u=(c-a)/n
  for(let i=0;i<n;i++){
    const p=a+i*u,q=p+u,mid=(p+q)/2
    const width=narrow?1.119:Math.min(1.16,u*.668)
    const l=mid-width/2,r=mid+width/2
    box(b,p,l,attic,eave,d-.19,d,ash)
    box(b,r,q,attic,eave,d-.19,d,ash)
    f.panel(f.pane,l,r,attic,eave,d-.147,sky)
    for(const v of [l,r])box(b,v-.044,v+.044,attic,eave,d-.152,d+.019,oak)
    box(t,l,r,attic+.17,attic+.258,d-.129,d+.001,oak)
    if(i||narrow) {
      box(b,p-.073,p+.073,attic,eave-.27,d-.015,d+.192,copper)
      bracket(f,p,eave-.693,d+.253,.234)
    }
    f.stats.windows++
  }
  box(b,a,c,attic-.208,attic+.072,d-.048,d+.121,ash)
  box(b,a,c,attic+.029,attic+.11,d-.048,d+.182,copper)
  for(const [k,h,z,col] of [[-.576,.176,.34,deep],[-.424,.184,.517,copper],
    [-.256,.112,.612,ash],[-.153,.158,.732,stone],[0,.058,.798,slate]])
    box(b,a,c,eave+k,eave+k+h,d-.084,d+z,col)
  const m=Math.ceil((c-a)/.33)
  each(m,i=>{
    const p=a+(i+.5)*(c-a)/m
    box(t,p-.055,p+.055,eave+.09,eave+.827,d-.016,d+.31,ash)
  })
  box(b,a,c,eave+.071,eave+.212,d-.22,d+.419,stone)
  box(b,a,c,eave+.837,eave+.976,d-.257,d+.422,stone)
}

function roof(f,x,a,c,main,narrow,gate) {
  const {solid:b,quad,box,beam}=f
  // A rounded mansard with standing seams. Dormers have sloping cheek pieces
  // and a framed inset pane; the general roof underneath never cuts through it.
  const profile=[[eave,-.19],[24.68,-.423],[25.92,-.931],[26.8,-1.741],[27.36,-2.681],[mansard,-4.59]]
  each(profile.length-1,i=>{
    const [y,d]=profile[i],[h,v]=profile[i+1]
    quad(b,[a,y,d],[c,y,d],[c,h,v],[a,h,v],slate)
    each(7,j=>{
      const p=a+(c-a)*j/7
      quad(f.trim,[p,y,d+.034],[p+.039,y,d+.034],[p+.039,h,v+.034],[p,h,v+.034],iron)
    })
    for(const s of [a,c])quad(b,[s,y,d],[s,h,v],[s,h,-4.622],[s,y,-4.622],ash)
  })
  quad(b,[a,mansard,-4.59],[c,mansard,-4.59],[c,mansard-.22,-9.538],[a,mansard-.22,-9.538],slate)
  if(main||narrow)return
  const r=gate?1.696:.64,h=gate?26.582:26.147
  const lo=eave+.266
  f.panel(f.pane,x-r,x+r,lo,h-.231,-.217,glass)
  box(b,x-.039,x+.039,lo,h-.19,-.225,-.116,oak)
  box(b,x-r,x+r,h-.718,h-.652,-.224,-.14,oak)
  both(s=>{
    const u=x+s*(r+.167)
    box(b,u-.171,u+.171,lo,h-.26,-1.628,.094,stone)
  })
  const crest=i=>[x+(i/6-1)*(r+.488),h+.313*cos((i/6-1)*PI*.845)]
  each(12,i=>{
    const p=crest(i),q=crest(i+1)
    beam(b,...p,...q,.186,-1.685,.198,stone)
    quad(b,[p[0],p[1],-.105],[q[0],q[1],-.105],[q[0],h-.347,-.105],[p[0],h-.347,-.105],ash)
  })
  f.stats.windows++
}

function wing(f,key) {
  const axes=singerAxes(key,f.L),canal=key==='canal',curved=key==='corner'
  axes.forEach((x,i)=>{
    const main=i===2||curved,gate=canal&&i===9,narrow=canal&&(i===8||i===10)
    // Two narrow windows in the north return flank the vehicle gate.
    const breaks=canal?[0,5.18,10.43,16.135,21.339,26.333,31.189,36.121,40.939,43.72,48.801,f.L]:
      curved?[0,f.L]:[0,5.44,10.565,16.734,21.919,f.L]
    const a=breaks[i],c=breaks[i+1],d=main&&!curved?.245:gate||narrow?.148:0
    baseFloor(f,x,a,c,d,curved||!canal&&main,narrow,gate)
    upper(f,x,a,c,d,main,narrow)
    if(!main)cornice(f,x,a,c,d,narrow)
    if(!curved)roof(f,x,a,c,main,narrow,gate)
    if(main&&!curved){
      f.box(f.solid,a,c,25.94,26.277,-1.548,d+.127,stone)
      // Cap the raised centre where it meets the curved roof on either side.
      f.quad(f.solid,[a,26.275,d+.127],[c,26.275,d+.127],
        [c,mansard,-4.59],[a,mansard,-4.59],slate)
    }
    if((main&&!curved)||gate)both(s=>sconce(f,x+s*(gate?2.16:2.387),d+.208))
    if(d>0){
      // A risalit comes in front of the mapped planar shell at pedestrian level.
      each(Math.ceil(c-a),j=>f.post(a+(j+.5)*(c-a)/Math.ceil(c-a),d-.171,.361))
    }
  })
  if(!curved)sconce(f,canal?.366:f.L-.366,.206)
}

export function registerSinger(register,scene){
  const parts={stonework:new Batch(),metal:new Batch(),crystal:new Batch(),bulb:new Batch(),stats:scene.userData.frontageStats}
  const section=(raw,key)=>{
    wing(fabric(raw,parts,key==='corner'),key)
    if(key==='corner')lantern(fabric(raw,parts))
  }
  const spans=['nevsky','corner','canal'].map(key=>[plan[key].left,plan[key].right,section,key])
  register('w102305449',eave,6,'#c4bcb4','Дом Зингера',spans,'#566162')
  if(!parts.crystal.indices.length)return
  const glazingMaterial=glazing(scene)
  Object.assign(glazingMaterial,{transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide})
  const metal=new T.MeshStandardMaterial({roughness:.52,metalness:.36,vertexColors:true,side:T.DoubleSide})
  const mineral=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,side:T.DoubleSide})
  const paving=scene.children.find(o=>o.userData.moist)?.userData.moist[3]
  if(paving?.map&&paving.normalMap){
    mineral.map=paving.map
    mineral.normalMap=paving.normalMap
    mineral.normalScale.set(.27,.27)
    // Linear mean of the existing CC0 Granite Tile 03 swatch is .131/.108/.088.
    mineral.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 minerals = texture2D(map, vMapUv).rgb * vec3(7.64,9.27,11.38);
        diffuseColor.rgb *= mix(vec3(1.), clamp(minerals, vec3(.23), vec3(2.1)), .64);
      `)
    }
  }
  const lights=new T.MeshBasicMaterial({color:0xffe6bc,side:T.DoubleSide})
  for(const [batch,material,suffix,range] of [[parts.stonework,mineral,'гранит',Infinity],
    [parts.metal,metal,'бронза',107],[parts.bulb,lights,'бра',112],
    [parts.crystal,glazingMaterial,'витрины и фонарь',Infinity]]){
    const mesh=batch.mesh(scene,material,false,true)
    mesh.name='Фасад / Дом Зингера / '+suffix
    if(Number.isFinite(range))mesh.userData.range=range
    parts.stats.triangles+=mesh.geometry.index.count/3
  }
}
