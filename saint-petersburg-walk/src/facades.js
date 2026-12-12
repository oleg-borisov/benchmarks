import * as T from 'three'
import { bounds, colorHash, random, clamp } from './geography.js'
import { Batch, texture, canvas, Instances } from './geometry.js'

// Restrained plaster, brick and granite palette. Each floor has its own trim,
// glazing, sills, stone joints and lighting. One atlas, no per-window draw calls.
const palette = [
  '#d8b576', '#d2c8a9', '#b6c4b1', '#d8ad97', '#b4c3ce', '#a16b52', '#d0ccbd', '#e3c88e',
]
const roofColors = ['#555f62','#4a5553','#495964','#60716d','#785148','#535861','#475b62']
const skyPaint = ['#566372','#38434a','#52636a','#45515a','#515656','#36352c','#596c74','#263336']
const tint = (hex, f) => new T.Color(hex).multiplyScalar(f)
const randomOf = (array, rng) => array[Math.floor(rng()*array.length)]

function makeAtlas() {
  const tile=160, w=tile*6, h=tile*palette.length*3
  const p=canvas(w,h), rng=random(8277)
  const rect=(color,x,y,a,b)=>{p.fillStyle=color;p.fillRect(x,y,a,b)}
  const line=(color,x,y,a,b,size=1)=>{
    p.beginPath();p.strokeStyle=color;p.lineWidth=size;p.moveTo(x,y);p.lineTo(a,b);p.stroke()
  }
  for(let style=0;style<palette.length;style++)for(let level=0;level<3;level++){
    const wall=palette[style], trim=style===5?'#cfa88b':'#ece4d3'
    p.save()
    p.translate(0,tile*(style*3+level))
    p.beginPath();p.rect(0,0,w,tile);p.clip()
    rect(wall,0,0,w,tile)
    if(level===0||style===5){
      const size=style===5?4.6:20
      for(let y=0;y<tile;y+=size){
        const edge='rgba(64,46,29,.28)'
        rect(edge,0,y,w,1.3);rect('rgba(255,255,255,.32)',0,y+1.3,w,1)
        for(let x=Math.round(y/size)%2?size*1.6:0;x<w;x+=size*3.2) {
          rect(edge,x,y,1,size);rect('rgba(255,255,255,.2)',x+1,y,1,size)
        }
      }
    }
    for(let i=0;i<6;i++) {
      p.save();p.translate(i*tile,0)
      const door=level===0&&i===2, arch=level===0&&(style%3!==1||door)
      const top=level===2?34:27, bottom=door?157:level===0?122:128
      const x1=door?42:48,x2=tile-x1,pane=x2-x1
      const surround=(pad,col)=>{
        p.fillStyle=col;p.beginPath();p.moveTo(x1-pad,bottom+pad)
        if(arch){
          p.lineTo(x1-pad,top+pane/2)
          p.arc(tile/2,top+pane/2,pane/2+pad,Math.PI,0,false)
        } else {
          p.lineTo(x1-pad,top-pad);p.lineTo(x2+pad,top-pad)
        }
        p.lineTo(x2+pad,bottom+pad);p.closePath();p.fill()
      }
      p.save();p.translate(5,6);surround(7,'rgba(63,47,37,.32)');p.restore()
      surround(8,trim);surround(3,'#a59f91');surround(1,'#4e4c40')
      const glass=p.createLinearGradient(0,top,0,bottom)
      glass.addColorStop(0,randomOf(skyPaint,rng));glass.addColorStop(.51,randomOf(skyPaint,rng))
      glass.addColorStop(.56,'#243139');glass.addColorStop(1,'#292822')
      surround(0,glass)
      p.save();p.clip()
      // Partial curtains and repeated reflected horizon.
      if (rng()<.36) {
        const c= rng()<.5?'rgba(234,216,190,.43)':'rgba(115,130,135,.54)'
        for(let j=0;j<4;j++)rect(c,x1+2+4*j,top,3,bottom-top)
        for(let j=0;j<4;j++)rect(c,x2-5-4*j,top,3,bottom-top)
      }
      for(let j=0;j<6;j++){
        const a=x1+j*pane/6
        rect('rgba(2,8,15,.20)',a,top+(.42+rng()*.16)*(bottom-top),pane/6,bottom-top)
      }
      const sash=door?'#504131':'#cecab9'
      for(const x of [x1+2,79,x2-4]){
        rect('rgba(4,4,4,.5)',x+1,top+1,4,bottom-top)
        rect(sash,x,top,2.4,bottom-top)
      }
      for(const y of [top+30,bottom-4]) {
        rect('#211e1a',x1,y+2,pane,4);rect(sash,x1,y,pane,3)
      }
      if(door){
        rect('#423227',x1,top+32,pane,bottom-top-31)
        for (const x of [x1+5,84]) for(const y of [top+37,top+84]){
          rect('#705444',x,y,29,39);rect('#362a21',x+2,y+2,25,35);rect('#594333',x+4,y+4,23,33)
        }
        rect('#c39159',73,104,4,10)
      }
      p.restore()
      if(!door){
        rect('rgba(25,24,17,.4)',x1-9,bottom+8,pane+26,6)
        rect(trim,x1-12,bottom+4,pane+24,6)
        rect('#f9efdc',x1-14,bottom+3,pane+28,2)
      }
      if(level===1){
        rect('rgba(51,41,20,.48)',x1-12,top-12,pane+31,7)
        rect(trim,x1-15,top-16,pane+30,6)
        rect('#f2e9db',x1-16,top-17,pane+32,2)
        if(style%3===0){
          line(trim,31,11,80,2,4);line(trim,80,2,129,11,4)
        }
        if((i+style)%4===1){
          rect('#5c4c40',33,127,99,5);rect('#eee1ce',31,124,99,4)
          for(let x=34;x<=128;x+=6)line('#2a2922',x,94,x,124,1.5)
          rect('#2b2924',33,93,97,3);rect('#312e28',33,116,97,2)
        }
      }
      if(style%3===2){
        rect('#c0b9a2',1,0,18,160);rect(trim,2,0,13,160)
        rect('#fffcdf',3,0,2,160)
      }
      p.restore()
    }
    if(level===0){
      rect('rgba(20,29,31,.42)',0,141,w,19);rect('#9b8c76',0,141,w,3)
      rect('rgba(33,21,10,.26)',0,155,w,5)
    }
    if(level===2||level===0){
      rect('rgba(41,32,28,.44)',0,0,w,level===2?17:9)
      rect(trim,0,0,w,level===2?9:5);rect('rgba(71,53,33,.52)',0,1,w,1.5)
      if(level===2)for(let i=0;i<w;i+=8)rect('#ece8da',i,9,5,4)
    }
    for(let i=0;i<130;i++)rect('rgba(57,42,37,.04)',rng()*w,0,rng()*8,rng()*tile)
    p.restore()
  }
  const data=p.getImageData(0,0,w,h)
  for(let i=0;i<data.data.length;i+=4){
    const value=(rng()-.5)*16
    for(let j=0;j<3;j++)data.data[i+j]+=value
  }
  p.putImageData(data,0,0)
  return texture(p.canvas)
}

function paletteIndex(b,hash) {
  if(b.material==='brick')return 5
  if(!b.color)return hash%palette.length
  if(/^#[0-9a-f]{6}$/i.test(b.color)){
    const c=new T.Color(b.color)
    let id=0,best=Infinity
    palette.forEach((value,i)=>{
      const s=new T.Color(value)
      const d=(s.r-c.r)**2+(s.g-c.g)**2+(s.b-c.b)**2
      if(d<best){best=d;id=i}
    })
    return id
  }
  return ({yellow:0,beige:1,green:2,pink:3,blue:4,red:5,white:6,orange:7})[b.color]??hash%8
}

export function addBlocks(scene, buildings, reserved, collider) {
  const tiles=new Map()
  const details=new Instances(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.7}))
  const walls=new T.MeshStandardMaterial({map:makeAtlas(),vertexColors:true,roughness:.85,side:T.DoubleSide})
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide})
  for(const b of buildings) {
    if(reserved.has(b.id))continue
    const hash=colorHash(b.id),rnd=random(hash)
    const ring=b.rings[0], [a,c,d,e]=bounds(ring)
    const width=d-a, depth=e-c, small=Math.max(width,depth)<8||b.type==='garage'||b.type==='shed'
    const tile=Math.floor((a+d)/400)+':'+Math.floor((c+e)/400)
    if(!tiles.has(tile))tiles.set(tile,{walls:new Batch(),stone:new Batch()})
    const t=tiles.get(tile),style=paletteIndex(b,hash)
    const y0=Math.max(0,b.minHeight||b.minLevel*3.6||0),open=b.type==='roof'
    const height=clamp(b.height||((b.levels||(small?1:3+hash%3))*3.65+1.8), y0+1, 150)
    const levels=clamp(Math.round(b.levels||(height-y0)/4),1,12)
    const wallHeight=(height-y0)/levels
    const roof=tint(randomOf(roofColors,rnd),1.25)
    const wall=tint('#ffffff',.77+rnd()*.40)
    if(!open&&y0<1.9)collider.obstacle(b.rings)
    t.stone.floor(b.rings,height,roof)
    if(open)continue
    for(const loop of b.rings) {
      for(let i=0,j=loop.length-1;i<loop.length;j=i++) {
        const [x,z]=loop[j], [u,v]=loop[i]
        const len=Math.hypot(u-x,v-z)
        if(len<.02)continue
        const nx=(v-z)/len,nz=(x-u)/len
        const segments=Math.max(1,Math.round(len/3.55))
        const s0=(hash+i)%6/6
        const dim=len<1.55||small
        if(dim){
          t.stone.quad([x,y0-.15,z],[u,y0-.15,v],[u,height,v],[x,height,z],tint(palette[style],.83))
        }else{
          for(let level=0;level<levels;level++){
            const strip=style*3+(level===0?0:level===levels-1?2:1)
            const bottom=level*wallHeight+y0,top=bottom+wallHeight
            const total=palette.length*3
            t.walls.quad([x,bottom-(level?0:.15),z],[u,bottom-(level?0:.15),v],[u,top,v],[x,top,z],
              wall,s0,1-(strip+.994)/total,s0+segments/6,1-(strip+.006)/total)
          }
        }
        if(len>5&&!small) {
          const mx=(x+u)/2,mz=(z+v)/2,angle=Math.atan2(z-v,u-x)
          details.add(mx,height-.12,mz,len+.24,.25,.68,tint('#ddd3bb',.86),angle)
          details.add(mx,height+.08,mz,len+.4,.13,.89,roof,angle)
          details.add(mx,.32,mz,len,.68,.22,tint('#837968',.88),angle)
          if(len>12&&rnd()<.6) {
            details.add(mx-nx*2.7,height+.8,mz-nz*2.7,1.25,1.9,.8,tint('#827267',1),angle)
            details.add(mx-nx*2.7,height+1.75,mz-nz*2.7,1.38,.13,.94,roof,angle)
          }
          if(len>9){
            details.add(x+nx*.15,height*.49,z+nz*.15,.15,height*.99,.15,roof,angle)
          }
        }
      }
    }
  }
  for(const t of tiles.values()){
    t.stone.mesh(scene,stone);t.walls.mesh(scene,walls)
  }
  details.build(scene,true,true,180,215)
}
