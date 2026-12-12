import { C } from './cityMasonry.js'

// Elevations run from left to right as seen from across the Moika. The axis
// fractions, not just the number of openings, vary by storey. See MOIKA-R4.md.
const shell=C('#eee9dc'), stone=C('#d8d1c0'), shadow=C('#8e8375'), granite=C('#89786b')
const iron=C('#303233'), brass=C('#9e8054'), oak=C('#54392b'), copper=C('#90443b')
const zinc=C('#70777a'), glass=C('#46575e'), dark=C('#292724')
const from=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const mix=(a,b,t)=>a+(b-a)*t

// Do not split the wall halfway between two irregularly spaced axes and
// then recenter the window: that would shift it. Leave the residual masonry.
function row(f,xs,y0,y1,fn,left=0,right=f.L){
  xs.forEach((v,i)=>{
    const x=v*f.L
    const a=i?(v+xs[i-1])*f.L/2:left,b=i+1<xs.length?(v+xs[i+1])*f.L/2:right
    const r=Math.min(x-a,b-x)
    if(r<=0)throw new Error('Unordered Moika window centres')
    f.panel(f.body,a,x-r,y0,y1,0,f.wall)
    f.panel(f.body,x+r,b,y0,y1,0,f.wall)
    const open=opts=>f.opening(x-r,x+r,y0,y1,{sash:oak,trim:shell,rows:2,...opts})
    fn(open,x,i,a,b,x-r,x+r)
  })
}

// Circular segment: a solid curved hood with a fillet, or a full raised
// attic above the roofline. All surfaces including the top return are mesh.
function segment(f,cx,y,w,rise,attic=false){
  const n=attic?30:10,r=w*w/(8*rise)+rise/2
  const at=t=>y+rise-r+Math.sqrt(Math.max(0,r*r-t*t))
  const batch=attic?f.finish:f.detail
  const back=attic?-1.27:.03,front=attic?.15:.19
  for(let i=0;i<n;i++){
    const a=w*(i/n-.5),b=w*((i+1)/n-.5)
    const A=cx+a,B=cx+b,l=at(a),h=at(b)
    f.quad(batch,[A,y,front],[B,y,front],[B,h,front],[A,l,front],attic?f.wall:stone)
    if(attic)f.quad(batch,[A,y,back],[A,l,back],[B,h,back],[B,y,back],shadow)
    f.beam(batch,A,l,B,h,attic?.22:.104,back,front+.16,shell)
    f.beam(batch,A,l+.09,B,h+.09,attic?.078:.041,back,front+.204,attic?zinc:shadow)
    if(attic&&i%2===0)f.block(f.detail,A-.048,A+.048,l-.207,l-.095,front,front+.113,shell)
  }
  f.band(y-.076,.08,.28,stone,cx-w/2,cx+w/2)
}


// A convex rolled plaster rim and a simplified oval boss. These approximate
// the four portrait medallions; no likeness has been inferred from pixels.
function medallion(f,x,y,r,depth){
  const pt=(i,rad,d)=>[x+rad*r*Math.cos(i*Math.PI/12),y+rad*r*Math.sin(i*Math.PI/12),depth+d]
  for(let i=0;i<24;i++){
    f.quad(f.detail,pt(i,1,0),pt(i+1,1,0),pt(i+1,.89,.091),pt(i,.89,.091),shell)
    f.quad(f.detail,pt(i,.89,.091),pt(i+1,.89,.091),pt(i+1,.77,.059),pt(i,.77,.059),stone)
    f.quad(f.detail,pt(i,.77,.059),pt(i+1,.77,.059),pt(i+1,.27,.112),pt(i,.27,.112),stone)
    f.quad(f.detail,pt(i,.27,.112),pt(i+1,.27,.112),pt(i+1,0,.146),pt(i,0,.146),shell)
  }
}

function sconce(f,x,y){
  f.block(f.finish,x-.098,x+.098,y-.747,y+.452,.147,.263,iron)
  f.block(f.detail,x-.073,x+.073,y-.261,y+.217,.201,.446,iron)
  for(const d of [-1,1]){
    f.beam(f.detail,x,y-.423,x+d*.398,y+.133,.059,.213,.32,iron)
    f.beam(f.detail,x+d*.398,y+.133,x+d*.421,y+.566,.048,.213,.306,iron)
    f.rosette(x+d*.413,y+.268,.153,.303,iron,8)
    f.block(f.detail,x+d*.414-.062,x+d*.414+.062,y+.557,y+.719,.257,.368,brass)
  }
  f.rosette(x,y-.106,.182,.45,iron,9)
}
function balcony(f,x,y,width,depth=1.04){
  const a=x-width/2,b=x+width/2
  f.block(f.finish,a,b,y-.18,y,-.02,depth,stone)
  f.block(f.finish,a-.04,b+.04,y-.065,y+.012,-.02,depth+.07,shell)
  for(const z of [.085,.87,.98])f.block(f.finish,a,b,y+z,y+z+.043,depth-.09,depth-.016,iron)
  const n=Math.ceil(width/.157)
  for(let i=0;i<=n;i++){
    const s=mix(a,b,i/n)
    f.block(f.detail,s-.016,s+.016,y,y+1,depth-.073,depth-.036,iron)
    if(i%3===0){
      const v=.12
      for(const sign of [-1,1]){
        f.beam(f.detail,s,y+.22,s+sign*v,y+.5,.023,depth-.062,depth-.017,iron)
        f.beam(f.detail,s+sign*v,y+.5,s,y+.78,.023,depth-.062,depth-.017,iron)
      }
      f.block(f.detail,s-.032,s+.032,y+.463,y+.534,depth-.045,depth,brass)
    }
  }
  for(const end of [a,b]){
    for(let i=0;i<6;i++)f.block(f.detail,end-.019,end+.019,y,y+1,i*depth/6,i*depth/6+.038,iron)
    for(const z of [.085,.98])f.block(f.finish,end-.026,end+.026,y+z,y+z+.043,0,depth,iron)
  }
  const brackets=Math.max(2,Math.round(width/1.26))
  from(brackets,i=>{
    const s=mix(a+.19,b-.19,i/(brackets-1))
    f.block(f.finish,s-.092,s+.092,y-.53,y-.18,0,depth*.53,shadow)
    f.block(f.finish,s-.13,s+.13,y-.32,y-.18,0,depth*.81,stone)
  })
}

function grating(f,l,h,b,t,d){
  const n=Math.round((h-l)/.155)
  for(let i=0;i<=n;i++){
    const x=mix(l,h,i/n)
    f.block(f.detail,x-.014,x+.014,b,t,d-.014,d+.014,iron)
  }
  for(const y of [b+.13,(b+t)/2,t-.13])
    f.block(f.detail,l,h,y-.021,y+.021,d-.024,d+.024,iron)
}

// Recessed gate, with a second closed plane several metres behind a pierced
// iron grille; the opening isn't a teleport through the solid OSM property.
function gate(f,open,w,t,rise,trim){
  const {cx,l,h,ys}=open({width:w,top:t,arch:rise,door:true,recess:2.32,trim})
  grating(f,l,h,.055,ys,-.207)
  f.block(f.finish,l,h,ys-.057,ys+.042,-.26,-.161,iron)
  f.block(f.finish,cx-.038,cx+.038,.04,ys,-.26,-.161,iron)
  for(let i=1;i<12;i++){
    const a=Math.PI*i/12
    f.beam(f.detail,cx,ys,cx+w*.5*Math.cos(a),ys+rise*Math.sin(a),.024,-.225,-.178,iron)
  }
  for(let i=0;i<=8;i++)f.rosette(mix(l+.11,h-.11,i/8),ys*.53,.093,-.162,iron,6)
}

function awning(f,x,y,w){
  const roof=t=>[x+t*w,y+.23*(1-4*t*t)]
  for(let i=0;i<10;i++){
    const [a,l]=roof(i/10-.5),[b,h]=roof((i+1)/10-.5)
    f.beam(f.finish,a,l,b,h,.04,-.03,1.05,iron)
    f.beam(f.detail,a,l-.032,b,h-.032,.086,1,1.074,dark)
  }
  for(const end of [x-w/2+.088,x+w/2-.088]){
    f.block(f.finish,end-.029,end+.029,y-.52,y,.01,.101,iron)
    f.block(f.finish,end-.028,end+.028,y-.083,y,.01,.979,iron)
    const p=(u,v)=>[end,v,u]
    for(const delta of [-.022,.022]){
      const q=(u,v)=>{const a=p(u,v);a[0]+=delta;return a}
      f.quad(f.detail,q(.07,y-.55),q(.94,y-.06),q(.77,y-.06),q(.07,y-.42),iron)
    }
  }
}

function pipe(f,x,y0=0,y1=f.H){
  f.block(f.finish,x-.066,x+.066,y0+.21,y1,.15,.272,stone)
  for(let y=y0+.62;y<y1;y+=2.97)f.block(f.detail,x-.09,x+.09,y-.03,y+.03,-.01,.31,shadow)
  f.block(f.finish,x-.1,x+.1,y1-.36,y1,.08,.444,zinc)
  f.block(f.finish,x-.077,x+.077,y0+.1,y0+.32,.1,.414,zinc)
}

function roofline(f,tint,vents,rail=false){
  f.cornice(f.H,.99)
  f.band(f.H+.045,.076,.584,tint)
  if(rail){
    const n=Math.ceil(f.L/.94)
    for(let i=0;i<=n;i++)f.block(f.detail,i*f.L/n-.018,i*f.L/n+.018,
      f.H,f.H+.72,-.38,-.344,iron)
    f.block(f.finish,0,f.L,f.H+.697,f.H+.735,-.39,-.332,iron)
  }
  for(const [t,w] of vents){
    const x=t*f.L
    f.block(f.finish,x-w/2,x+w/2,f.H-.13,f.H+3.01,-5.3,-4.47,stone)
    f.block(f.finish,x-w/2-.062,x+w/2+.062,f.H+2.96,f.H+3.15,-5.38,-4.39,tint)
    f.block(f.detail,x-w/2,x+w/2,f.H+3.02,f.H+3.079,-4.39,-4.362,dark)
  }
}

function dormer(f,x){
  const y=f.H+1.01
  f.block(f.finish,x-.711,x+.711,y-.44,y+.83,-3.94,-1.92,zinc)
  f.panel(f.lights,x-.509,x+.509,y-.064,y+.565,-1.91,glass)
  for(const s of [-.52,0,.52])f.block(f.finish,x+s-.043,x+s+.043,y-.103,y+.609,-1.92,-1.814,shell)
  for(const v of [-.102,.593])f.block(f.finish,x-.577,x+.577,y+v-.05,y+v+.05,-1.92,-1.815,shell)
  f.quad(f.finish,[x-.72,y+.825,-1.92],[x+.72,y+.825,-1.92],[x,y+1.31,-1.92],[x-.72,y+.825,-1.92],stone)
  for(const dir of [-1,1])f.beam(f.finish,x+dir*.82,y+.786,x,y+1.348,.11,-3.91,-1.81,zinc)
}

// №14. The centre of the composition is right of the facade midpoint.
// Only the top storey has the pair of lights above the gate.
function pushchin(f){
  const {L,H}=f
  const axes=[.063,.157,.248,.336,.424,.546,.671,.757,.851,.938]
  row(f,axes,-.1,4.38,(open,x,i,a,b)=>{
    if(i===5)gate(f,open,3.04,3.46,.63,shell)
    else if(i===4||i===6){
      open({width:1.28,top:3.37,door:true,recess:.53})
      awning(f,x,3.34,2.1)
    }else{
      const {l,h}=open({width:1.31,bottom:1.27,top:3.35,bars:1,rows:1})
      f.band(-.1,.814,.083,granite,a,b)
      f.block(f.finish,l-.03,h+.03,1.27,1.48,-.024,.213,iron)
      for(let y=.88;y<=4;y+=.4){
        f.block(f.detail,a,l-.079,y,y+.026,0,.022,stone)
        f.block(f.detail,h+.079,b,y,y+.026,0,.022,stone)
      }
    }
  })
  row(f,axes,4.38,8.91,(open,x,i)=>{
    const hero=i>=4&&i<=6
    open({width:1.332,bottom:i===5?4.8:5.02,top:7.81,head:i===5?'peak':false})
    if(i===4||i===6)segment(f,x,8,2.11,.38)
    if(hero){
      f.band(4.44,.106,.174,stone,x-.98,x+.98)
      f.band(4.56,.36,.058,stone,x-.67,x+.67)
    }
  })
  const top=[.063,.157,.248,.336,.424,.515,.577,.671,.757,.851,.938]
  row(f,top,8.91,H,open=>open({width:1.31,bottom:9.06,top:11.52}))
  for(const [a,b] of [[1,2],[2,3],[7,8],[8,9]]){
    const x=(axes[a]+axes[b])*L/2
    medallion(f,x,8.056,.474,.066)
    f.block(f.detail,x-.108,x+.108,7.355,7.81,.034,.144,stone)
  }
  for(const y of [4.1,4.31,8.933])f.band(y,.112,.178,shell)
  for(const x of [.405,.457,.49,.60,.635,.688])f.block(f.detail,x*L-.065,x*L+.065,8.684,8.954,.004,.161,stone)
  for(let y=.76;y<H-.7;y+=.396)f.band(y,.349,.115,shell,.008,.654)
  balcony(f,.546*L,4.763,4.68)
  for(const x of [.379,.716])pipe(f,x*L)
  roofline(f,zinc,[[.436,.689]],true)
  segment(f,.547*L,H+.11,L*.35,1.89,true)
  for(const x of [.248,.757])dormer(f,x*L)
}

// Shift every surface of the centre bay along the actual OSM wall normal,
// including the recessed glass, then close the three newly exposed edges.
function projection(f,normal,a,b,d,draw){
  const parts=[f.body,f.finish,f.detail,f.lights],starts=parts.map(t=>t.xyz.length)
  draw()
  parts.forEach(({xyz},i)=>{
    for(let n=starts[i];n<xyz.length;n+=3){
      xyz[n]+=normal[0]*d;xyz[n+2]+=normal[1]*d
    }
  })
  for(const end of [a,b]){
    f.quad(f.finish,[end,0,0],[end,0,d],[end,f.H,d],[end,f.H,0],f.wall)
  }
  f.quad(f.finish,[a,f.H,0],[a,f.H,d],[b,f.H,d],[b,f.H,0],zinc)
  const n=Math.ceil((b-a)/.45)
  for(let i=0;i<=n;i++)f.post(mix(a,b,i/n),d-.151,.19)
}

// №16. Four bays left of the risalit, seven in it, two to the right.
// The basement grilles and the two half-windows over the entrance are real
// recesses, not stripes on the main storey's plaster.
function mansion(f,normal){
  const {L,H}=f
  const xs=[.046,.115,.197,.267,.33,.39,.476,.552,.62,.711,.77,.871,.941]
  const seam1=.297*L,seam2=.817*L
  function section(a,b,fromIndex,toIndex){
    const part=xs.slice(fromIndex,toIndex)
    row(f,part,6.83,11.38,(open,x,k)=>{
      const i=fromIndex+k
      const {l,h}=open({bottom:i>=6&&i<=8?6.86:7.1,top:9.862,width:1.317,
        trim:i<2?f.wall:shell,sash:dark,head:i<2?false:'cap'})
      if(i>=4&&i<11){
        for(const s of [l-.119,h+.119])f.block(f.detail,s-.067,s+.067,9.717,10.155,.052,.171,stone)
        f.band(10.137,.083,.301,shell,l-.289,h+.289)
      }
    },a,b)
    row(f,part,11.38,H,(open,x,i)=>open({bottom:12.08,top:14.94,width:1.274,
      trim:f.wall,sash:dark}),a,b)
    if(fromIndex===0){
      const cut=(xs[1]+xs[2])*L/2
      row(f,[(xs[0]+xs[1])/2],-.11,6.83,open=>gate(f,open,3.3,4.86,1.28,f.wall),a,cut)
      row(f,part.slice(2),-.11,3.69,(open,x,i,A,B)=>{
        if(i===0){open({width:1.122,top:2.983,door:true,trim:stone});awning(f,x,3.04,1.87)}
        else{
          f.panel(f.body,A,B,-.11,3.69,0,f.wall)
          f.band(-.1,.487,.1,granite,A,B)
        }
      },cut,b)
      row(f,part.slice(2),3.69,6.83,open=>open({bottom:4.031,top:5.173,width:1.124,rows:1}),cut,b)
    }else{
      row(f,part,-.11,2.464,(open,x,k,A,B)=>{
        if(fromIndex+k===11){
          open({door:true,top:2.281,width:1.292,recess:.51})
          f.block(f.finish,A-.012,B+.01,2.081,2.329,0,.871,copper)
          return
        }
        const {l,h}=open({bottom:.433,top:1.723,width:1.216,rows:1,bars:1})
        grating(f,l,h,.434,1.715,-.105)
        f.band(-.11,.43,.112,granite,A,B)
      },a,b)
      row(f,part,2.464,6.83,(open,x,k,A,B)=>{
        const {l,h}=open({width:1.236,bottom:2.686,top:5.254,sash:dark,trim:shell})
        if(fromIndex+k>=9)grating(f,l,h,2.689,5.25,-.149)
        for(let y=2.919;y<6.7;y+=.575){
          for(const [left,right] of (y<5.4?[[A,l-.09],[h+.09,B]]:[[A,B]]))
            f.block(f.detail,left,right,y,y+.025,0,.019,shadow)
        }
      },a,b)
      f.band(2.396,.146,.208,stone,a,b)
    }
    f.band(6.723,.129,.19,shadow,a,b)
    f.band(11.04,.234,.155,stone,a,b)
    f.band(11.28,.092,.259,shell,a,b)
    f.cornice(H,1,a,b)
  }
  section(0,seam1,0,4)
  section(seam2,L,11,13)
  projection(f,normal,seam1,seam2,.324,()=>{
    section(seam1,seam2,4,11)
    balcony(f,xs[7]*L,6.868,7.317,1.19)
    segment(f,xs[7]*L,H+.037,L*.266,2.57,true)
  })
  for(const t of [.006,.827])pipe(f,L*t)
  from(40,i=>f.block(f.detail,i*L/40,i*L/40+.035,H,H+.772,-.41,-.376,iron))
  f.block(f.finish,0,L,H+.744,H+.787,-.421,-.363,iron)
  f.block(f.finish,L*.88,L*.91,H-.12,H+3,-5,-4,shell)
  f.block(f.finish,L*.88-.077,L*.91+.077,H+2.94,H+3.095,-5.09,-3.91,copper)
}

// The three facets of №18 project from the reveal, not from an image plane.
// Evaluate each pane and its woodwork in the local, angled frame of its facet.
function oriel(f,x){
  const ring=[[-2.031,0],[-.832,1.141],[.832,1.141],[2.031,0]]
  for(let i=0;i<3;i++){
    const [u,d]=ring[i],[v,e]=ring[i+1],len=Math.hypot(v-u,e-d)
    const p=(s,y,r)=>[x+mix(u,v,s)-(e-d)*r/len,y,mix(d,e,s)+(v-u)*r/len]
    function panel(batch,a,b,y,h,depth,tint){
      f.quad(batch,p(a,y,depth),p(b,y,depth),p(b,h,depth),p(a,h,depth),tint)
    }
    const finish=f.finish
    f.quad(finish,p(0,6.45,0),p(1,6.45,0),[x+v*.49,5.723,0],[x+u*.49,5.723,0],f.wall)
    panel(finish,0,1,6.45,7.595,0,stone)
    panel(finish,.063,.937,6.56,7.41,.016,f.wall)
    panel(finish,0,1,7.42,10.64,-.068,oak)
    for(const a of [0,.902]){
      panel(finish,a,a+.098,7.463,10.65,0,stone)
      const edge=a?.902:.098
      f.quad(finish,p(edge,7.463,0),p(edge,7.463,-.115),p(edge,10.65,-.115),p(edge,10.65,0),shadow)
    }
    panel(f.lights,.121,.879,7.603,10.448,-.062,glass)
    panel(finish,.48,.52,7.603,9.78,-.038,oak)
    panel(finish,.105,.895,9.7,9.784,-.035,oak)
    for(const [a,y,k] of [[6.37,6.49,stone],[7.435,7.58,shell],[10.49,10.688,shell],[10.69,10.812,zinc]]){
      panel(finish,-.022,1.022,a,y,.049,k)
      f.quad(finish,p(-.022,a,.049),p(1.022,a,.049),p(1.022,a,-.081),p(-.022,a,-.081),shadow)
    }
    f.quad(finish,p(0,10.812,.053),p(1,10.812,.053),[x+v*.63,11.06,0],[x+u*.63,11.06,0],zinc)
  }
}

function bayHouse(f){
  const {L,H}=f
  const axes=[.058,.151,.244,.348,.451,.546,.637,.733,.834,.94]
  const bay=axes[1]*L
  row(f,axes.slice(0,3),0,3.737,(open,x,i,A,B)=>{
    if(i===1)open({door:true,top:3.26,width:2.229,trim:f.wall,recess:.65})
    else f.panel(f.body,A,B,-.12,3.737,0,f.wall)
  },0,.296*L)
  row(f,axes.slice(0,3),3.737,6.47,(open,x,i)=>{
    const main=i===1
    open({width:main?2.16:1.04,bottom:3.881,top:main?5.335:5.186,arch:main?.993:0,rows:1})
  },0,.296*L)
  const rest=axes.slice(3)
  row(f,rest,-.112,2.411,(open,x,i,A,B)=>{
    const {l,h}=open({bottom:.47,top:1.63,width:1.13,rows:1})
    grating(f,l,h,.503,1.61,-.098)
    f.band(-.11,.458,.133,granite,A,B)
  },.296*L)
  row(f,rest,2.411,6.47,open=>open({bottom:2.77,top:5.393,width:1.215}),.296*L)
  row(f,axes,6.47,11.49,(open,x,i,a,b,l,h)=>{
    if(i===1)f.panel(f.body,l,h,6.47,11.49,0,f.wall)
    else open({bottom:i>=5&&i<=7?6.91:7.151,top:10.225,width:1.325,head:i>2?'cap':false})
  })
  row(f,axes,11.49,H,open=>open({bottom:12.319,top:14.634,width:1.195}))
  for(const [y,h,d] of [[6.541,.196,.244],[6.774,.117,.294],[11.331,.086,.19]])f.band(y,h,d,shell)
  f.band(2.373,.094,.174,stone,.296*L,L)
  balcony(f,.637*L,6.902,7.94)
  oriel(f,bay)
  pipe(f,L*.296)
  pipe(f,L-.271)
  roofline(f,zinc,[[.28,.73],[.812,1.226]])
}

// Capella: iron side screens and two lamp piers. The centre is left open
// to the actual OSM court, not covered by a facade or an invisible wall.
// Local x follows the measured NE wing: vertices 47,13 are 15.72 m apart.
function screen(f){
  const a=f.L+3.17,b=a+15.72
  const postA=a+5.23,postB=b-5.23
  const z=-3.358
  for(const [left,right] of [[a,postA],[postB,b]]){
    const n=Math.ceil((right-left)/.143)
    for(let i=0;i<=n;i++){
      const x=mix(left,right,i/n)
      f.block(f.finish,x-.017,x+.017,.152,4.234,z-.03,z+.022,iron)
      if(i%2===0){
        f.block(f.detail,x-.036,x+.036,4.099,4.322,z-.04,z+.04,iron)
        f.beam(f.detail,x-.063,4.327,x,4.462,.063,z-.035,z+.035,iron)
        f.beam(f.detail,x+.063,4.327,x,4.462,.063,z-.035,z+.035,iron)
      }
    }
    for(const y of [.186,.69,3.353,3.96])f.block(f.finish,left,right,y,y+.056,z-.05,z+.05,iron)
    from(13,i=>f.post(mix(left,right,i/12),z,.139))
  }
  for(const x of [postA,postB]){
    f.post(x,z,.538)
    for(const [r,y,t,c] of [[.563,0,.4,granite],[.48,.4,.61,stone],[.42,.61,4.263,f.wall],
      [.495,4.24,4.39,shell],[.558,4.39,4.487,stone],[.375,4.49,4.747,iron],
      [.137,4.737,5.126,iron],[.245,5.112,5.241,iron],[.208,5.231,5.821,brass],
      [.307,5.809,5.915,iron],[.158,5.895,6.049,iron]]){
      f.block(f.finish,x-r,x+r,y,t,z-r,z+r,c)
    }
    f.block(f.finish,x-.335,x+.335,.708,4.108,z+.42,z+.461,stone)
    f.block(f.finish,x-.272,x+.272,.79,4.031,z+.461,z+.473,f.wall)
    for(const sign of [-1,1]){
      f.block(f.detail,x+sign*.2-.021,x+sign*.2+.021,5.22,5.852,z-.217,z+.226,iron)
      f.beam(f.detail,x+sign*.336,4.747,x,5.244,.055,z-.062,z+.063,iron)
    }
  }
}

function chapel(f,side){
  const {L,H}=f
  const left=side==='north',right=side==='south',cut=side==='corner'
  const xs=left?[.041,.103,.166,.228,.296,.369,.459,.535,.615,.69,.764,.839,.924]:
    right?[.104,.263,.421,.579,.737,.896]:cut?[.5]:from(7,i=>(i+.5)/7)
  const s0=4.254,s1=9.486
  row(f,xs,-.1,s0,(open,x,i,a,b)=>{
    const {l,h}=open({bottom:1.148,top:3.479,width:1.236,arch:.124,rows:3})
    for(let y=.697;y<4.041;y+=.406){
      const spans=y>1.036&&y<3.68?[[a,l-.086],[h+.086,b]]:[[a,b]]
      for(const [u,v] of spans)f.block(f.detail,u,v,y,y+.033,-.006,.03,shadow)
    }
    f.band(-.1,.751,.106,granite,a,b)
  })
  row(f,xs,s0,s1,(open,x,i)=>{
    open({bottom:cut?4.754:4.991,top:7.682,width:1.292,rows:3,recess:.414})
    if(!left||i>2){
      f.band(7.757,.241,.124,stone,x-.821,x+.821)
      f.rosette(x,7.916,.183,.156,shell,9)
      segment(f,x,8.107,2.126,.442)
    }
    for(const sign of [-1,1])f.block(f.detail,x+sign*.742-.067,x+sign*.742+.067,4.267,4.813,.015,.166,shell)
  })
  row(f,xs,s1,H,open=>open({bottom:9.536,top:11.776,width:1.252,rows:3,recess:.38}))
  for(const [y,h,d,c] of [[3.854,.133,.278,stone],[4.044,.138,.371,shell],
    [4.739,.132,.187,stone],[9.147,.319,.136,shell],[9.439,.088,.26,copper],
    [12.266,.128,.213,shell],[12.393,.661,.092,stone],[13.037,.117,.174,shell]])
    f.band(y,h,d,c)
  const n=Math.round(L/.865)
  for(let i=0;i<n;i++){
    const x=(i+.5)*L/n
    f.block(f.detail,x-.303,x+.303,12.433,13.021,.084,.116,shell)
    f.rosette(x,12.729,.201,.137,stone,9)
  }
  const vents=left?[[.101,1.414],[.26,.883],[.335,1.11],[.477,.904],[.66,.974],[.866,1.23]]:
    right?[[.321,2.41],[.553,1.094],[.843,.972]]:[]
  roofline(f,copper,vents)
  if(cut)balcony(f,L/2,4.746,2.154,.712)
  if(left){
    screen(f)
    pipe(f,L*.4)
    for(const t of [.124,.904])pipe(f,L*t)
  }else if(right)pipe(f,L*.617)
}


// The transverse bays above the two arched passages are wider than the
// run of windows behind the gate; a curved pediment breaks each roof edge.
function courtEnd(f){
  const {L,H}=f
  const cx=L/2
  gate(f,opts=>f.opening(0,L,-.1,4.269,opts),3.372,3.8,1.396,stone)
  for(const [a,b] of [[4.269,9.475],[9.475,H]]){
    f.opening(0,L,a,b,{width:1.824,bottom:a+.417,top:b-1.383,rows:3,bars:3,sash:oak,trim:shell})
  }
  segment(f,cx,8.35,2.53,.612)
  for(const [y,h] of [[4.052,.216],[4.696,.148],[9.371,.119]])f.band(y,h,.246,shell)
  for(const x of [.21,L-.21])pipe(f,x)
  roofline(f,copper,[])
  segment(f,cx,H+.115,L*.916,1.185,true)
}

// In the court the forward entrance is ~7.5 m nearer the river than the
// paired upper lights. Each return follows the mapped vertices, including
// the corner cuts. Use one set of draw batches for the whole concert hall.
function hall(f,ring){
  const origin=ring[35],reach=ring[23]
  const ux=(reach[0]-origin[0])/f.L,uz=(reach[1]-origin[1])/f.L
  const materials=[f.body,f.finish,f.detail,f.lights]
  function span(i,j,emit){
    const [x,z]=ring[i],[u,v]=ring[j],width=Math.hypot(u-x,v-z)
    const vx=(u-x)/width,vz=(v-z)/width
    const starts=materials.map(t=>t.xyz.length)
    emit(width)
    // The shared elevation helper emits in world space. Convert just this
    // span back to metre offsets, then apply its actual local x,z basis.
    materials.forEach(({xyz},k)=>{
      for(let m=starts[k];m<xyz.length;m+=3){
        const dx=xyz[m]-origin[0],dz=xyz[m+2]-origin[1]
        const s=ux*dx+uz*dz,d=ux*dz-uz*dx
        xyz[m]=x+vx*s-vz*d
        xyz[m+2]=z+vz*s+vx*d
      }
    })
  }
  function panel(x,y,w,h){
    f.block(f.finish,x-w/2,x+w/2,y,y+h,0,.127,stone)
    f.block(f.finish,x-w/2+.088,x+w/2-.088,y+.09,y+h-.09,.121,.149,f.wall)
  }
  for(const [a,b,side] of [[35,33,-1],[25,23,1]])span(a,b,w=>{
    const x=side<0?w*.296:w*.704
    const r=w*.275
    f.panel(f.body,0,x-r,-.081,10.18,0,f.wall)
    f.panel(f.body,x+r,w,-.081,10.18,0,f.wall)
    f.opening(x-r,x+r,-.081,4.526,{width:3.34,door:true,top:3.692,arch:1.021,recess:side<0?.94:3.57,trim:stone})
    f.opening(x-r,x+r,4.526,10.18,{width:1.831,bottom:5.229,top:8.04,rows:3,bars:3,trim:shell,sash:oak})
    segment(f,x,8.209,2.284,.994)
    f.rosette(x,8.613,.361,.202,stone,10)
    const blind=w-x
    panel(blind,5.193,1.799,2.989)
    segment(f,blind,8.209,2.264,.994)
    for(const y of [4.354,4.659,5.036,9.875])f.band(y,.135,.241,shell,0,w)
  })
  // Main door and the two small side windows below the arched upper light.
  span(30,28,w=>{
    const cx=w/2
    for(const side of [-1,1]){
      const x=cx+side*w*.321
      const a=side<0?0:w*.681,b=side<0?w*.319:w
      f.opening(a,b,-.1,4.674,{width:.794,bottom:1.03,top:2.776,sash:oak,trim:stone,bars:1,rows:2})
      f.band(-.1,.717,.102,granite,a,b)
      f.panel(f.body,a,b,4.674,f.H,0,f.wall)
      panel(x,5.791,1.634,4.377)
      sconce(f,x,8.236)
      for(let y=.878;y<11.411;y+=.43){
        if(y<2.886)continue
        f.block(f.detail,a,b,y,y+.022,0,.021,shadow)
      }
    }
    const a=w*.319,b=w*.681
    f.opening(a,b,-.1,4.674,{width:2.746,door:true,top:3.932,arch:.664,trim:granite,recess:1.025})
    awning(f,cx,3.994,3.529)
    f.opening(a,b,4.674,f.H,{width:2.263,bottom:5.513,top:10.333,arch:1.085,
      trim:stone,recess:.457,sash:oak,rows:2})
    for(const x of [a,b])f.block(f.finish,x-.21,x+.21,4.625,11.154,.019,.182,stone)
    segment(f,cx,f.H-.011,w*.71,1.654,true)
    medallion(f,cx,f.H-.337,1.237,.61)
    f.rosette(cx,f.H-.337,.759,.758,stone,16)
    for(const y of [4.531,5.245,11.198])f.band(y,.181,.254,shell,0,w)
    f.cornice(f.H,1.129,0,w)
  })
  for(const [a,b] of [[33,32],[32,31],[31,30],[28,27],[27,26],[26,25]])span(a,b,w=>{
    const light=a===31||a===28
    if(light){
      f.panel(f.body,0,w,-.1,4.674,0,f.wall)
      f.opening(0,w,4.674,f.H,{width:1.001,bottom:5.553,top:10.113,arch:.768,
        trim:stone,recess:.33,sash:oak})
    }else f.panel(f.body,0,w,-.1,f.H,0,f.wall)
    f.band(-.1,.717,.105,granite,0,w)
    for(const y of [4.531,5.245,11.198])f.band(y,.181,.254,shell,0,w)
    f.cornice(f.H,1.129,0,w)
  })

  // Seven pairs, not fourteen equal bays. The upper volume closes behind
  // the reveal; there is no opaque slab across the glazed openings.
  const w=f.L/7,h=22.754
  f.block(f.finish,0,f.L,13.3,h,-12.17,-.87,f.wall)
  f.quad(f.finish,[0,13.3,-12.17],[0,h,-12.17],[f.L,h,-12.17],[f.L,13.3,-12.17],f.wall)
  for(let i=0;i<7;i++){
    const x=(i+.5)*w
    for(const s of [-1,1]){
      const a=s<0?x-w/2:x
      f.opening(a,a+w/2,10.18,h,{width:1.212,bottom:16.359,top:19.61,arch:.658,rows:2,bars:1,trim:shell,sash:oak})
    }
    f.band(16.13,.186,.244,shell,x-.872*w/2,x+.872*w/2)
    if(i===0||i===6){
      panel(x,11.971,2.832,2.992)
      for(let j=-1;j<=1;j++)f.rosette(x+j*.689,13.521,.392,.182,stone,8)
    }
    f.rosette(x,19.902,.37,.151,shell,13)
    for(let k=0;k<3;k++)f.rosette(x+.851*(k-1),21.231,.356,.073,stone,10)
    if(i)f.block(f.finish,x-w/2-.211,x-w/2+.211,10.174,h-.65,0,.171,f.wall)
  }
  for(const y of [10.176,15.284,20.312,20.721,21.742])f.band(y,.147,.268,shell)
  f.cornice(h,1.234)
  const lo=.234*f.L,hi=.766*f.L
  f.block(f.finish,lo,hi,h,h+1.692,-.638,.114,stone)
  f.block(f.finish,lo+.636,hi-.636,h+.281,h+1.455,.114,.141,f.wall)
  f.band(h+1.631,.193,.294,shell,lo-.128,hi+.128)
  for(const [a,b] of [[0,lo],[hi,f.L]]){
    f.band(h+1.231,.154,.172,shell,a,b)
    for(let i=0;i<19;i++){
      const x=mix(a,b,i/18)
      f.block(f.finish,x-.076,x+.076,h,h+1.263,-.207,.099,stone)
    }
  }
}

export function addMoika(register,byId){
  const mansionPlan=byId.get('w100613291')?.rings[0]
  if(mansionPlan){
    const [x,z]=mansionPlan[4],[u,v]=mansionPlan[0],length=Math.hypot(u-x,v-z)
    register('w100613291',17.48,3,'#e1ddc8','Мойка, 16',
      [[4,0,mansion,[(z-v)/length,(u-x)/length]]],'#755148')
  }
  register('w100550185',13.34,3,'#b3b4ba','Мойка, 14 • Дом Пущина',[[2,0,pushchin]],'#707778')
  register('w100613660',16.32,3,'#c7a660','Мойка, 18 • Дом с эркером',[[3,0,bayHouse]],'#67675f')
  const court=byId.get('w100616697')?.rings[0]
  if(court)register('w100616697',13.851,3,'#e1bf8a','Мойка, 20 • Певческая капелла',[
    [49,48,chapel,'north'],[48,47,chapel,'corner'],[47,45,chapel,'court'],[45,44,courtEnd],
    [35,23,hall,court],[15,14,courtEnd],[14,13,chapel,'court'],[13,12,chapel,'corner'],
    [12,11,chapel,'south']],'#934438')
}
