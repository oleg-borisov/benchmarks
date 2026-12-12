// Historic street fronts, surveyed against OSM outer rings. The building volume,
// roof and collisions stay with addBlocks; these displaced skins follow the wall.
// Samples refer to 960 px-wide previews of the *same* full-resolution photographs.
// Source files, credits and licence choices: FRONTAGES.md.
const photos = {
  'guard-corps': 520.5, 'guard-wing': 636, 'small-south': 635.75,
  'small-north': 640, 'great-hermitage': 550.25, 'hermitage-theatre': 594.25,
  pushkin: 635.75, stroganov: 635.86, 'stroganov-nevsky': 472.45,
}

// Square-to-quadrilateral projective map: correct converging verticals as
// well as converging floors. On oblique views a four-corner affine quad kinks
// straight courses along a diagonal. The small grid also carries the relief.
function homography([ax,ay,bx,by,cx,cy,dx,dy]) {
  const x1=bx-cx, y1=by-cy, x2=dx-cx, y2=dy-cy
  const x3=ax-bx+cx-dx, y3=ay-by+cy-dy, det=x1*y2-x2*y1
  const g=(x3*y2-x2*y3)/det, h=(x1*y3-x3*y1)/det
  return (u,v)=>{
    const a=1-u-v,b=u*(1+g),c=v*(1+h)
    return [(a*ax+b*bx+c*dx)/(a+b+c),(a*ay+b*by+c*dy)/(a+b+c)]
  }
}

function profile(knots,t) {
  for(let i=1;i<knots.length;i++){
    const [x,y]=knots[i-1],[x1,y1]=knots[i]
    if(t>=x&&t<=x1)return y+(y1-y)*(t-x)/(x1-x)
  }
  return 0
}

// Transfer only the sampled rectangle of each photo to the GPU, at 1:1.
// Source images on disk are full-frame. No screenshot is used as a texture.
function photoMap(T,key,bounds) {
  const tex=new T.TextureLoader().load('./assets/materials/'+key+'.webp',map=>{
    const im=map.image,w=im.width,h=im.height
    const [u0,v0,u1,v1]=bounds
    const left=Math.max(0,Math.floor(w*u0)-6), right=Math.min(w,Math.ceil(w*u1)+6)
    const top=Math.max(0,Math.floor(h*(1-v1))-6), bottom=Math.min(h,Math.ceil(h*(1-v0))+6)
    const atlas=document.createElement('canvas')
    atlas.width=right-left;atlas.height=bottom-top
    const ctx=atlas.getContext('2d',{alpha:false})
    if(!ctx)return
    ctx.drawImage(im,left,top,atlas.width,atlas.height,0,0,atlas.width,atlas.height)
    map.image=atlas
    map.repeat.set(w/atlas.width,h/atlas.height)
    map.offset.set(-left/atlas.width,(bottom-h)/atlas.height)
    map.needsUpdate=true
  })
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=12
  return tex
}

function skin(T,scene,key,b) {
  const ring=b.rings[0], pos=[],uv=[],idx=[],bounds=[1,1,0,0]
  // Left and right here are from the street, looking at the building.
  function wall(left,right,rect,opts={}) {
    const [x0,z0]=ring[left],[x1,z1]=ring[right]
    const len=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/len,dz=(z1-z0)/len
    const [l,t,r,d]=rect,top=opts.top??b.height-.20,base=opts.base??.55
    const map=homography(opts.corners||[l,t,r,t,r,d,l,d])
    const xs=new Set([l,r]),ys=new Set([t,d]), mouldings=opts.bands||[]
    const add=(set,values,lo,hi)=>{for(const n of values)if(n>lo&&n<hi)set.add(n)}
    for(let i=1;i<18;i++)xs.add(l+(r-l)*i/18)
    for(let i=1;i<7;i++)ys.add(t+(d-t)*i/7)
    for(const [row] of mouldings)add(ys,[row],t,d)
    // Each shaft is a curved section of the actual photographic column;
    // capitals, bases and cornices project from the surrounding elevation.
    const rows=opts.columns||[],panels=opts.panels||[]
    for(const [centres,width,y0,y1] of rows){
      add(ys,[y0,y0+2,y0+5,y1-4,y1-2,y1],t,d)
      for(const x of centres)for(let k=0;k<=10;k++)add(xs,[x+width*Math.cos(k*Math.PI/10)],l,r)
    }
    for(const [centres,width,y0,y1] of panels) {
      add(ys,[y0,y0+1.5,y1-1.5,y1],t,d)
      for(const x of centres)add(xs,[x-width,x-width+1.5,x+width-1.5,x+width],l,r)
    }
    const xx=[...xs].sort((a,b)=>a-b),yy=[...ys].sort((a,b)=>a-b)
    const first=pos.length/3,step=xx.length
    for(const y of yy)for(const x of xx){
      const u=(x-l)/(r-l),v=(y-t)/(d-t)
      let s=(opts.offset??.265)+profile(mouldings,y)
      for(const [centres,width,y0,y1,rise] of rows){
        if(y<=y0||y>=y1)continue
        const cap=Math.min(1,(y-y0)/2,(y1-y)/2)
        for(const c of centres){
          const q=(x-c)/width
          if(Math.abs(q)<1)s+=rise*Math.sqrt(1-q*q)*cap
        }
      }
      for(const [centres,width,y0,y1,rise] of panels) {
        if(y<=y0||y>=y1)continue
        for(const c of centres)if(Math.abs(x-c)<width)
          s+=rise*Math.min(1,(width-Math.abs(x-c))/1.5,(y-y0)/1.5,(y1-y)/1.5)
      }
      // Bring the two end seams back to the corner of the original volume.
      if(x===l||x===r)s=.03
      const [px,py]=map(u,v),U=px/960,V=1-py/photos[key]
      pos.push(x0+dx*len*u-dz*s,top+(base-top)*v,z0+dz*len*u+dx*s)
      uv.push(U,V)
      bounds[0]=Math.min(bounds[0],U);bounds[1]=Math.min(bounds[1],V)
      bounds[2]=Math.max(bounds[2],U);bounds[3]=Math.max(bounds[3],V)
    }
    for(let j=1;j<yy.length;j++)for(let i=1;i<step;i++){
      const n=first+j*step+i
      idx.push(n-step-1,n-1,n,n-step-1,n,n-step)
    }
  }
  function finish() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
    const m=new T.MeshStandardMaterial({map:photoMap(T,key,bounds),roughness:.77,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
    const mesh=new T.Mesh(g,m)
    mesh.name='Фасад / '+key
    mesh.castShadow=true;mesh.receiveShadow=true
    scene.add(mesh)
  }
  return {wall,finish}
}

export function addFrontages(T,scene,project,buildings) {
  const byId=new Map(buildings.map(b=>[b.id,b]))
  const apply=(id,height,levels,color,plates)=>{
    const b=byId.get(id)
    if(!b)return
    Object.assign(b,{height,levels,color})
    for(const [name,draw] of Object.entries(plates)){
      const {wall,finish}=skin(T,scene,name,b)
      draw(wall);finish()
    }
  }

  // Palace Square 4. The central elevation and two set-back wings are
  // separate footprints within a single ring, not a flat panorama.
  apply('w41289421',24.2,4,'#e1c283',{
    'guard-corps':wall=>{
      wall(12,11,[120,132,826,403],{
        corners:[124,132,823,132,829,403,118,406],
        bands:[[132,0],[143,.04],[144,.47],[148,.48],[153,.12],[165,.12],[171,.42],[176,.36],[183,0],
          [290,0],[292,.16],[295,.27],[299,0],[399,0],[403,.12]],
        columns:[[[177,232,287,342,397,452,507,562,617,672,727,782],9.6,176,296,.72]],
        panels:[[[193,756],36,305,405,.23],[[197,755],22,319,405,-.19],
          [[309,365,420,477,533,590,644],10.1,312,343,-.12],
          [[309,365,420,477,533,590,644],10.1,362,399,-.12]],
      })
    },
    'guard-wing':wall=>{
      const end={corners:[581,237,714,212,714,482,581,482]}
      wall(14,13,[581,223,714,482],end)
      wall(10,9,[581,223,714,482],end)
      const side={corners:[528,212,578,237,578,484,528,484]}
      wall(11,10,[528,212,578,484],side)
      wall(13,12,[528,212,578,484],side)
      wall(9,6,[716,210,891,475],{
        corners:[716,211,890,366,890,470,716,480],
      })
    },
  })
  apply('r1067948',22.4,3,'#acc398',{
    'small-south':wall=>wall(5,4,[320,80,692,504],{
      corners:[313,85,685,184,688,505,312,509],
      bands:[[80,.17],[95,.36],[102,.10],[109,0],[187,0],[191,.21],[201,.23],[209,0],
        [322,0],[334,.42],[342,.43],[352,0],[478,0],[482,.17],[490,0]],
      columns:[[[358,383,476,529,638,667],9,350,504,.39]],
    }),
    'small-north':wall=>wall(15,14,[235,180,666,476],{
      bands:[[180,.12],[193,.09],[197,.38],[202,.38],[213,.04],[228,.25],[237,0],
        [367,0],[370,.19],[389,.21],[395,.41],[398,.42],[405,0]],
      columns:[[[338,381,425,469,513,557],10.1,231,376,.64]],
    }),
  })
  apply('r270634',23.6,3,'#d7ad79',{
    'great-hermitage':wall=>wall(0,15,[181,199,886,346],{
      bands:[[199,.07],[205,.36],[208,.39],[211,.03],[224,0],[229,.14],[231,0],
        [296,0],[299,.21],[303,.29],[306,0]],
      panels:[[[226,835],42,215,346,.12],[[534],64,217,346,.14]],
    }),
  })
  apply('r1084724',22.9,3,'#b8c6b8',{
    'hermitage-theatre':wall=>wall(8,3,[85,181,866,425],{
      bands:[[181,.29],[185,.36],[193,.04],[201,.10],[204,.31],[214,0],[332,0],[336,.15],[341,.29],[344,0],
        [373,0],[375,.09],[378,.09],[380,0]],
      columns:[[[265,326,388,449,510,570,630,691],8.3,210,340,.62]],
      panels:[[[144,233,293,354,416,476,537,598,659,719,808],9.5,281,328,-.095],
        [[144,233,293,354,416,476,537,598,659,719,808],9.5,381,425,-.095]],
    }),
  })
  apply('r1436618',14.7,3,'#e2bf7b',{
    pushkin:wall=>{
      const bands=[[210,.13],[219,.33],[223,.31],[229,.06],[236,.10],[244,0],
        [357,0],[362,.12],[366,.18],[370,0],[414,0],[416,.13],[419,.09]]
      wall(9,7,[75,210,389,419],{bands,panels:[[[199],21,381,419,-.13],[[198],41,347,362,.40]]})
      wall(7,6,[382,210,390,419])
      wall(6,4,[390,210,580,419],{bands,columns:[[[401,435,468,501,534,567],6,235,362,.20]]})
      wall(4,3,[580,210,588,419])
      wall(3,1,[580,210,877,419],{bands,panels:[[[758],21,381,419,-.13],[[764],39,347,362,.40]]})
    },
  })
  apply('r1028087',16.65,3,'#e3a58f',{
    stroganov:wall=>wall(1,0,[154,232,812,407],{
      bands:[[232,.35],[238,.31],[245,.17],[253,0],[365,0],[370,.35],[377,.33],[382,0]],
      columns:[[[426,461,498,533],6,245,371,.37]],
      panels:[[[480],81,356,372,.3]],
    }),
    'stroganov-nevsky':wall=>wall(4,1,[72,140,890,303],{
      bands:[[140,.46],[145,.33],[151,.15],[160,0],[260,0],[268,.2],[273,.24],[278,0]],
      columns:[[[381,424,439,521,536,579],7.5,150,274,.47]],
      panels:[[[478],62,264,303,.27],[[478],22,285,303,-.22]],
    }),
  })
  return {exclude:[],obstacles:[]}
}
