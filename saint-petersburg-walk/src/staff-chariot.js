// CC BY-SA 4.0: fitted controls from photographs by Tsyganov Sergey and Kora27.
// See STAFF-CHARIOT.md. This is a sculpted interpretation of the visible poses,
// not a scan of the backs. Coordinates are relative to the lip of the pedestal.
const PI=Math.PI, TAU=2*PI, {sin,cos}=Math
const alloy=0x838361, edge=0x9a9368, patina=0x6a714f, recess=0x3c4537
const sides=[-1,1]
const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
const delta=(a,b)=>add(a,b,-1)
const cross=([a,b,c],[u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u]
const unit=p=>{const n=Math.hypot(...p)||1;return p.map(v=>v/n)}
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1]
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const ground=x=>.212*(1-Math.abs(x)/8)

// Emit swept, sectioned forms. Parallel transport avoids the twisting and
// elbow seams of a stack of aligned cylinders. U x V follows the path, so the
// front faces wind outwards, including the caps. No UVs or photographic data.
function foundry(T,detail){
  const pos=[],rgb=[],idx=[],palette=new Map()
  function vertex(p,color,f=1) {
    if(!palette.has(color))palette.set(color,new T.Color(color))
    const {r,g,b}=palette.get(color)
    const v=pos.length/3
    pos.push(...p);rgb.push(r*f,g*f,b*f)
    return v
  }
  function sweep(rows,color=alloy,count=8,axis=X,pleats=0,fixed=null,relief=null){
    const n=detail?count:Math.max(4,Math.floor(count*.58))
    let u=axis,previous=0
    for(let i=0;i<rows.length;i++){
      const p=rows[i],r=p[3],w=p[4]??r
      const t=fixed??unit(delta(rows[Math.min(rows.length-1,i+1)],rows[Math.max(i-1,0)]))
      let v=cross(t,u)
      if(Math.hypot(...v)<.001)v=cross(t,Math.abs(t[1])<.9?Y:Z)
      v=unit(v)
      u=cross(v,t)
      const off=pos.length/3
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const fold=pleats?cos(a*pleats-.24*i):0
        const d=1+.069*fold+(relief?relief(a,p):0)
        const q=add(add(p,u,r*cos(a)*d),v,w*sin(a)*d)
        vertex(q,color,(.93+.065*sin(a+1.4)+.065*fold)*(p[5]??1))
        if(i){
          const a=j,b=(j+1)%n
          idx.push(previous+a,previous+b,off+b,previous+a,off+b,off+a)
        }
      }
      previous=off
      if(!i||i===rows.length-1){
        const c=vertex([p[0],p[1],p[2]],color)
        for(let j=0;j<n;j++){
          const a=off+j,b=off+(j+1)%n
          if(i)idx.push(c,a,b);else idx.push(c,b,a)
        }
      }
    }
  }
  // Subdivide the anatomical contours while retaining their surveyed sections.
  function round(rows,color,n,axis=X,normal=null,relief=null){
    if(!detail){
      const far=rows.length>7?rows.filter((_,i)=>!(i%2)||i===rows.length-1):rows
      return sweep(far,color,Math.min(n,12),axis,0,normal)
    }
    const curve=[rows[0]]
    for(let i=1;i<rows.length;i++){
      const before=rows[Math.max(0,i-2)],after=rows[Math.min(i+1,rows.length-1)]
      const left=rows[i-1],right=rows[i]
      curve.push(left.map((x,j)=>(9*(x+right[j])-before[j]-after[j])/16),right)
    }
    sweep(curve,color,n,axis,0,normal,relief)
  }
  function bead(x,y,z,w,h,d,c=alloy,n=8){
    const section=detail?[[-.97,.24],[-.65,.767],[0,1],[.65,.76],[.97,.24]]:
      [[-.90,.45],[0,1],[.9,.45]]
    sweep(section.map(([k,r])=>[x,y+h*k,z,w*r,d*r]),c,n)
  }
  function hoop(p,u,v,w,c=alloy,n=16){
    const count=detail?n:Math.max(8,Math.floor(n*.61))
    sweep(series(count+1,i=>[...add(add(p,u,cos(TAU*i/count)),v,sin(TAU*i/count)),w]),c,6,cross(u,v))
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(idx)
    geo.computeVertexNormals();geo.computeBoundingSphere()
    return geo
  }
  return {sweep,round,bead,hoop,detail,finish}
}

// Each row: eye, muzzle, breast medallion, raised knee and hoof. Rounded
// and regularised individually after the four-view fit, not a mirrored pair.
// Shoulder spread and the six receding quarters are estimated from obliques.
const team=[
  [[-5.01,3.77,-1.21],[-5.34,3.42,-.83],[-4.82,2.53,-1],[-4.41,1.4,-.60],[-4.44,.73,-.86]],
  [[-3.07,3.84,-.91],[-3.11,3.33,-.31],[-3.09,2.49,-.70],[-3.47,1.5,-.57],[-3.54,.76,-.83]],
  [[-1.46,3.77,-.68],[-1.69,3.29,-.20],[-1.53,2.55,-.67],[-1.10,1.42,-.18],[-1.11,.76,-.43]],
  [[1.65,3.80,-.62],[1.86,3.30,-.16],[1.56,2.44,-.51],[1.26,1.47,-.24],[1.21,.76,-.25]],
  [[3.09,3.79,-.89],[3.03,3.33,-.34],[3.13,2.45,-.69],[3.68,1.48,-.56],[3.71,.85,-.73]],
  [[5.05,3.87,-1.55],[5.54,3.30,-.82],[4.93,2.39,-1.03],[4.54,1.48,-.91],[4.45,.72,-.81]],
]

function horse(g,[eye,nose,brooch,knee,hoof],i){
  const {sweep,bead,hoop,detail}=g
  const [x,y,z]=brooch
  const side=Math.sign(x),lift=Math.sign(knee[0]-x),skew=x*.074
  const point=(u,h,d,...rest)=>[x+u+skew*d,h,z+d,...rest]
  const coat=i%3===0?0x838361:i%3===1?0x868865:0x7e8261
  // Croup, flank, ribcage, breast, rising neck.
  sweep([point(0,2.07,-3.47,.19,.24),point(0,2.17,-3.25,.515,.54),
    point(0,2.19,-2.83,.636,.656),point(0,2.14,-2.16,.56,.58),
    point(0,2.15,-1.64,.627,.67),point(0,2.23,-1.03,.674,.716),
    point(0,2.24,-.79,.587,.662),point(0,2.22,-.525,.466,.491),
    point(0,2.27,-.409,.163,.213)],coat,16)
  // One continuous breast-to-poll surface. The two rising sternum lobes,
  // flared shoulders and arch of the neck are ridges *of this surface*.
  const forward=unit([nose[0]-eye[0],0,nose[2]-eye[2]])
  const right=cross(Y,forward)
  const poll=add(eye,forward,-.238)
  const chest=(u,h,d,...r)=>[x+u,h,z+d,...r]
  const neck=(t,h,r,d)=>[x+(poll[0]-x)*t+skew*.189*sin(t*PI),h,
    z-.68+(poll[2]-z+.68)*t-.056*sin(t*PI),r,d]
  function muscle(a,p){
    const u=Math.abs(cos(a)),v=-sin(a),h=p[1]
    const bulge=(m,w)=>Math.exp(-((m/w)**2))
    const breast=bulge(h-2.084,.417)*(bulge(u-.427,.238)*.124-bulge(u,.169)*.068)
    const tendon=bulge(h-2.97,.543)*bulge(u-.605+.321*(h-2.97),.194)*.079
    const shoulder=bulge(h-2.353,.297)*bulge(u-.913,.104)*.125
    return (breast+tendon)*Math.max(v,0)+shoulder
  }
  g.round([chest(-.179*skew,1.492,-.798,.178,.134),
    chest(-.143*skew,1.578,-.723,.344,.341),chest(-.122*skew,1.789,-.657,.461,.487),
    chest(-.12*skew,2.082,-.627,.543,.594),chest(-.036*skew,2.349,-.632,.553,.581),
    chest(0,2.553,-.656,.491,.593),neck(.199,2.807,.435,.566),
    neck(.424,3.073,.386,.524),neck(.675,3.328,.344,.426),
    neck(.887,3.568,.319,.354),neck(1,eye[1]+.045,.289,.312),
    neck(1,eye[1]+.146,.146,.119)],coat,26,X,Y,muscle)
  for(const s of sides){
    // The leg lifted alternates within each side; the planted foot reaches
    // the actual sloping plinth, rather than hanging just over its edge.
    if(s===lift){
      const [a,b,c]=knee,[l,h,d]=hoof
      g.round([chest(s*.43,2.386,-.624,.167),chest(s*.48,2.044,-.601,.219),
        chest(s*.489,1.782,-.577,.212),chest(s*.501,1.611,-.381,.225),
        [a,b+.069,c-.163,.146],[a,b,c,.138],[a,b-.135,c+.009,.093],
        [l,h+.198,d+.102,.071],[l,h+.12,d+.047,.106],[l,h,d,.071]],coat,11)
      sweep([[l,h+.117,d+.045,.069],[l,h+.041,d+.016,.081],
        [l,h-.049,d-.068,.123],[l,h-.093,d-.14,.125],[l,h-.082,d-.179,.094]],patina,9)
      if(detail){
        for(const j of sides)g.round([chest(s*.491+j*.173,1.786,-.563,.032),
          chest(s*.507+j*.169,1.64,-.347,.045),[a+j*.109,b+.052,c-.103,.041],
          [a+j*.081,b-.029,c+.051,.016]],coat,6)
        bead(a,b+.023,c+.069,.088,.101,.093,coat,7)
      }
    }else{
      const lx=side===s&&Math.abs(x)>4?.594:.414
      const hh=ground(x+s*lx)
      sweep([point(s*.414,2.172,-.688,.211),point(s*.411,1.726,-.626,.205),
        point(s*.396,1.332,-.562,.136),point(s*.378,1.133,-.505,.094),
        point(s*.38,.99,-.498,.114),point(s*lx,.444,-.461,.079),
        point(s*lx,hh+.171,-.457,.093),point(s*lx,hh+.088,-.39,.096)],coat,8)
      sweep([point(s*lx,hh+.147,-.411,.092),point(s*lx,hh-.02,-.35,.14,.181)],patina,8)
    }
    const step=(s===lift?.245:-.421)
    const hx=x+s*.483+skew*(-3.12+step),hy=ground(hx)
    sweep([point(s*.303,2.37,-2.963,.262),point(s*.361,1.94,-2.857,.337,.42),
      point(s*.422,1.53,-2.647,.198),point(s*.469,.993,-3.197+step*.59,.128),
      point(s*.478,.829,-3.185+step*.72,.089),point(s*.483,hy+.216,-3.12+step,.083),
      point(s*.483,hy+.105,-3.12+step,.099)],coat,9)
    sweep([point(s*.483,hy+.144,-3.12+step,.091),point(s*.483,hy-.022,-3.032+step,.134,.188)],patina,7)
  }
  sweep([point(0,2.462,-3.22,.147),point(.03,2.331,-3.485,.172),
    point(.089*side,1.804,-3.667,.206),point(.25*side,1.302,-3.682,.158),
    point(.21*side,.694,-3.896,.13),point(.303*side,.412,-3.935,.038)],patina,8,X,3)
  // Tip the long facial bridge toward the fitted muzzle. The jaw, creases
  // above the eye and curled edges of the nostrils have their own profiles.
  const head=(u,h,d,...r)=>[...add(add(add(eye,right,u),Y,h),forward,d),...r]
  const muzzle=(u,h,d,...r)=>[...add(add(add(nose,right,u),Y,h),forward,d),...r]
  const gap=Math.hypot(nose[0]-eye[0],nose[2]-eye[2]),drop=eye[1]-nose[1]
  function cheek(a,p){
    const h=p[1]-eye[1]
    return .117*Math.abs(cos(a))**4*Math.exp(-(((h+.115)/.118)**2))
  }
  g.round([head(0,-.166,-.441,.183,.194),head(0,-.113,-.274,.254,.285),
    head(0,-.112,-.143,.307,.341),head(0,-.078,.006,.298,.301),
    head(0,-drop*.285,.249*gap,.244,.234),head(0,-drop*.577,.491*gap,.193,.181),
    head(0,-drop*.807,.705*gap,.172,.143),muzzle(0,.039,-.094,.177,.142),
    muzzle(0,.002,-.009,.19,.133),muzzle(0,-.019,.054,.164,.099),
    muzzle(0,-.06,.081,.111,.048)],coat,17,right,forward,cheek)
  g.round([head(0,-.275,-.177,.193,.132),head(0,-.315,-.033,.239,.176),
    head(0,-.396,.161,.193,.152),muzzle(0,-.131,-.167,.149,.106),
    muzzle(0,-.193,-.061,.139,.081),muzzle(0,-.185,.019,.089,.056)],coat,12,right,forward)
  for(const s of sides){
    const bend=.049*sin(i*1.418+s)
    sweep([head(.105*s,.113,-.143,.101,.092),head(.167*s,.242,-.127,.074,.066),
      head((.193+bend)*s,.341,-.123,.067,.041),
      head((.198+bend)*s,.457,-.093,.008,.01)],coat,8,right)
    if(!detail)continue
    sweep([head(.15*s,.241,-.067,.011),head(.185*s,.316,-.076,.042),
      head((.196+bend)*s,.432,-.075,.006)],patina,6,right)
    bead(...head(s*.261,0,.067),.05,.051,.056,recess,8)
    bead(...head(s*.284,.002,.091),.031,.026,.026,alloy,7)
    g.round([head(s*.19,-.081,.167,.018),head(s*.264,.034,.113,.038),
      head(s*.281,.063,.071,.036),head(s*.248,.109,-.008,.027),
      head(s*.213,.096,-.144,.011)],coat,7,right)
    sweep([head(s*.272,-.041,.103,.015),head(s*.291,-.042,.059,.019),
      head(s*.302,-.014,.026,.008)],edge,5,right)
    bead(...muzzle(.148*s,.074,-.005),.052,.049,.051,recess,7)
    g.round([muzzle(.191*s,.011,-.054,.012),muzzle(.174*s,.096,-.059,.027),
      muzzle(.123*s,.133,-.021,.031),muzzle(.081*s,.089,.057,.024),
      muzzle(.093*s,.045,.057,.009)],edge,7,right)
    sweep([head(s*.202,-.241,.156,.014),muzzle(s*.157,-.012,-.186,.019),
      muzzle(s*.17,-.043,-.102,.021),muzzle(s*.161,-.083,-.052,.009)],patina,5,right)
    sweep([head(s*.268,-.088,.118,.023),head(s*.281,-.179,.092,.03),
      head(s*.279,-.273,.069,.032),head(s*.239,-.336,.018,.018)],coat,7)
    sweep([head(s*.221,-.221,.154,.014),head(s*.201,-.287,.187,.016),
      muzzle(.162*s,.011,-.163,.009)],edge,5)
    g.round([chest(s*.49,2.682,-.738,.027),chest(s*.498,2.661,-.483,.027),
      chest(s*.373,y+.113,-.212,.033),chest(s*.186,y+.06,-.078,.029),
      chest(0,y,-.021,.031)],edge,6)
  }
  if(detail){
    // Separate locks descend non-uniformly on each shoulder. Each lock returns
    // into the nape, so its root and tip do not float on the skyline.
    const flip=i%2?1:-1
    for(let j=0;j<9;j++){
      const t=j/9
      const u=eye[0]*(1-t)+x*t+.112*flip*sin(PI*t)
      const h=eye[1]+.092-t*1.053
      const d=(poll[2]-.176)*(1-t)+(z-1.071)*t
      const a=flip*(.144+.083*sin(17*t+i))
      sweep([[u,h+.063,d,.095],[u+a*.399,h-.019,d-.104,.107],
        [u+a,h-.143,d-.165,.104],[u+1.352*a,h-.239,d-.085,.056],
        [u+1.24*a,h-.302,d+.059,.01]],patina,7)
    }
    hoop(brooch,[.103,0,0],[0,.103,0],.024,edge,10)
    bead(x,y,z,.067,.069,.066,alloy)
    for(let j=0;j<6;j++){
      const a=j*PI/3
      bead(x+.108*cos(a),y+.108*sin(a),z+.009,.044,.044,.027,edge,5)
    }
    g.round([chest(0,y,0,.029),chest(0,2.191,-.05,.031),chest(0,1.942,-.099,.028),
      chest(0,1.721,-.192,.027),chest(0,1.593,-.401,.021)],alloy,6)
  }
}

// Classical figures at the ends. Their inner hands meet the turned muzzles;
// torsos incline outward, the farther leg rests behind the nearer one.
function attendant(g,s){
  const {sweep,bead,detail}=g
  const p=(x,y,z,...r)=>[s*x,y,z,...r]
  const y=s<0?2.765:2.86, x=s<0?6.78:6.59
  const lx=s<0?7.25:7.41
  for(const a of sides){
    const fx=6.396+.41*a,fy=ground(fx)
    sweep([p(6.375+.152*a,1.336,-1.13,.205),p(6.38+.313*a,1.067,-1.163+.183*a,.195),
      p(6.38+.481*a,.762,-1.157+.287*a,.138),p(6.39+.473*a,.608,-1.185+.264*a,.161),
      p(fx,fy+.173,-1.31+.365*a,.087),p(fx,fy+.043,-1.358+.34*a,.103)],alloy,9)
    bead(...p(fx,fy+.063,-1.241+.34*a),.112,.105,.254,patina)
  }
  sweep([p(6.347,1.12,-1.13,.555,.389),p(6.373,1.382,-1.12,.466,.317),
    p(6.397,1.66,-1.094,.324,.252)],patina,detail?24:9,X,9)
  // The decoration follows the curve of the cuirass instead of sitting on
  // separate beads. Its upper rim rolls into the throat and shoulders.
  g.round([p(6.379,1.481,-1.126,.367,.258),p(6.403,1.606,-1.089,.316,.242),
    p(6.431,1.809,-1.065,.271,.237),p(6.478,2.035,-1.065,.338,.25),
    p(6.526,2.242,-1.026,.429,.299),p(6.575,2.381,-1.001,.416,.232),
    p(x-.106,2.466,-.98,.241,.172),p(x,2.563,-.947,.147,.129)],alloy,19,X,Y,
    (a,p)=>(.056*cos(4*a-PI)+.086*cos(19*p[1]+.745*cos(3*a)))*Math.max(-sin(a),0))
  const hand=s<0?p(5.41,3.26,-1.10):p(5.43,3.29,-1.31)
  g.round([p(6.271,2.277,-1.027,.192),p(6.182,2.417,-.984,.183),
    p(6.042,2.538,-.975,.149),p(5.815,2.703,-1.013,.11),
    add(hand,[s*.243,-.308,.061]).concat(.144),
    add(hand,[s*.064,-.074,.039]).concat(.079),[...hand,.091]],alloy,10)
  bead(...hand,.11,.087,.116)
  g.round([p(6.79,2.273,-1.016,.199),p(6.917,2.093,-1.076,.164),
    p(6.94,1.973,-1.086,.164),p(6.898,1.727,-1.046,.102),
    p(7.044,1.655,-.961,.133),p(lx,1.652,-.826,.091)],alloy,10)
  bead(...p(lx,1.67,-.824),.116,.114,.11)
  sweep([p(6.132,2.557,-1.034,.177),p(6.05,2.455,-.958,.254),
    p(6.05,2.295,-1.013,.221),p(6.051,2.056,-1.092,.236),
    p(5.88,1.904,-1.227,.25),p(5.99,1.736,-1.388,.074)],patina,16,X,6)
  sweep([p(x,2.451,-.987,.14),p(x,2.62,-.954,.134),p(x-.021,y-.051,-.919,.139)],alloy,9)
  // High chin and tilted cheek plane of the outer figures.
  const face=(u,h,d,...r)=>p(x+u,y+h,-.856+d,...r)
  g.round([face(-.102,-.174,-.001,.106,.114),face(-.069,-.089,.008,.187,.169),
    face(-.034,.028,-.004,.191,.183),face(.021,.116,-.053,.184,.174),
    face(.079,.199,-.082,.104,.115)],alloy,13,X,Y)
  bead(...face(.046,.089,-.081),.222,.19,.219,patina,12)
  sweep([face(.044,-.066,-.188,.106),face(.191,.126,-.176,.126),
    face(.198,.284,-.092,.099),face(.127,.339,.054,.026)],edge,8)
  const staffTip=s<0?p(7.87,3.315,-.294):p(7.76,3.14,-.398)
  const staffBase=p(2*lx-Math.abs(staffTip[0]),ground(lx)-.005,-1.314)
  sweep([[...staffBase,.031],p(lx,1.661,-.82,.031),[...staffTip,.025]],alloy,7)
  bead(...staffTip,.058,.065,.057,edge)
  sweep([[...staffTip,.019],add(staffTip,[s*.049,.101,.032]).concat(.078,.039),
    add(staffTip,[s*.134,.359,.099]).concat(.008)],alloy,6)
  if(detail){
    for(const a of sides){
      g.round([p(6.531,2.256,-.731,.017),p(6.517+.164*a,2.215,-.746,.028),
        p(6.526+.296*a,2.283,-.811,.031),p(6.56+.346*a,2.367,-.904,.013)],alloy,7)
      sweep([p(6.42+.267*a,1.626,-1.012,.025),p(6.424+.186*a,1.695,-.887,.03),
        p(6.434+.117*a,1.899,-.821,.018)],edge,6)
      for(let j=0;j<3;j++){
        const d=.065*j+.031*a
        sweep([p(6.102+d,2.525,-.942,.048),p(6.004+d,2.343,-.793,.068),
          p(6.066+d,2.173,-.838,.059),p(5.912+d,1.967,-1+.109*a,.024)],a<0?patina:alloy,6)
      }
    }
    sweep([face(-.166,.021,.064,.031),face(-.164,.052,.132,.019),
      face(-.126,.044,.154,.023)],recess,6)
    sweep([face(-.167,.027,.063,.044),face(-.225,.024,.138,.035),
      face(-.22,.019,.164,.016)],alloy,6)
    sweep([face(-.219,.047,-.044,.031),face(-.122,.132,.09,.04),
      face(.013,.149,.116,.033),face(.151,.128,.045,.021)],edge,6)
    for(let j=0;j<8;j++){
      const d=j/7
      sweep([face(.191,-.043+.304*d,-.148+.158*d,.031),
        face(.327-.21*d*d,.033+.294*d,-.184+.217*d,.057),
        face(.434-.332*d*d,.044+.302*d,-.178+.287*d,.019)],alloy,6)
    }
    for(let i=0;i<11;i++){
      const a=i*PI/10
      const t=cos(a)
      sweep([p(6.405+.342*t,1.599,-1.105+.25*sin(a),.059),
        p(6.378+.415*t,1.415,-1.11+.317*sin(a),.073),
        p(6.358+.528*t,1.246,-1.1+.361*sin(a),.054)],edge,6)
      bead(...p(6.381+.36*t,1.526,-1.103+.308*sin(a)),.044,.047,.049,patina,5)
    }
  }
}

function victory(g){
  const {sweep,bead,hoop,detail}=g
  // Wind-blown, pleated peplos. The stance and staff are both off axis.
  sweep([[0,4.76,-5.24,.816,.529],[.023,5.384,-5.241,.781,.568],
    [.009,5.795,-5.202,.617,.526],[-.013,6.192,-5.145,.523,.423],
    [-.021,6.526,-5.08,.41,.329],[0,6.88,-4.977,.548,.349],
    [.024,7.045,-4.978,.611,.306],[.034,7.166,-4.924,.225,.241]],alloy,detail?32:10,X,12)
  sweep([[.39,4.663,-4.746,.164],[.43,5.237,-4.694,.194],
    [.361,5.569,-4.663,.245],[.156,5.939,-4.967,.246]],edge,11)
  const hand=[1.06,7.81,-4.13]
  sweep([[.42,6.999,-5.04,.175],[.763,7.132,-5.003,.179],
    [1.046,7.326,-4.858,.153],[1.107,7.445,-4.557,.129],
    [1.078,7.705,-4.189,.081],[...hand,.091]],alloy,9)
  bead(...hand,.123,.119,.099,alloy,9)
  sweep([[-.39,6.991,-4.961,.193],[-.621,6.793,-4.816,.153],
    [-.813,6.641,-4.575,.127],[-.892,6.615,-4.254,.127],
    [-.98,6.599,-3.91,.083],[-1.058,6.577,-3.794,.087]],alloy,10)
  bead(-1.049,6.567,-3.798,.105,.061,.17,edge)
  hoop([-1.091,6.522,-3.433],[.324,-.016,.03],[.061,-.04,.386],.044,alloy,22)
  sweep([[0,7.064,-4.914,.146],[.031,7.344,-4.877,.146],[.008,7.464,-4.85,.161]])
  sweep([[.008,7.270,-4.758,.097,.097],[.01,7.366,-4.811,.171,.189],
    [.009,7.522,-4.828,.214,.218],[.011,7.706,-4.845,.195,.197],
    [0,7.771,-4.842,.134,.161]],alloy,12)
  bead(.022,7.697,-4.891,.237,.146,.254,patina,10)
  bead(.008,7.476,-4.594,.035,.075,.058,edge)
  for(const sign of sides){
    // The primaries form an arc swept back and down. The overlapping upper
    // coverts leave a live silhouette when seen across the square.
    const wing=(u,y,z,...r)=>[u*sign,y,z,...r]
    const n=detail?8:5
    for(let k=0;k<n;k++){
      const a=k/(n-1)
      sweep([wing(.258,6.643,-5.281,.119),wing(.49+a*.545,7.017+.518*a,-5.636,.19),
        wing(.66+a*.518,6.861+.479*a,-5.898,.163),
        wing(.725+.548*a,6.172+.372*a,-6.183,.167),
        wing(.871+.611*a,5.363+.286*(1-a),-6.724,.033)],alloy,6)
    }
    sweep([wing(.287,6.697,-5.168,.171),wing(.762,7.249,-5.562,.191),
      wing(1.047,7.528,-5.783,.137),wing(1.269,7.169,-5.998,.149),
      wing(1.479,5.452,-6.694,.027)],edge,8)
    if(detail){
      for(let j=0;j<3;j++)for(let k=0;k<6;k++){
        const a=k/5
        const u=.492+.708*a+.037*j, y=7.186+.435*a-.186*j, d=-5.486-.197*a-.129*j
        sweep([wing(u,y,d,.056),wing(u+.025,y-.121,d-.021,.096),
          wing(u+.067,y-.306,d-.099,.019)],j%2?edge:alloy,6)
      }
      bead(sign*.088,7.52,-4.624,.038,.019,.016,recess)
      for(let j=0;j<7;j++){
        const a=j*.289
        sweep([[sign*.225*sin(a),7.65-.035*j,-4.891+.227*cos(a),.061],
          [sign*.251*sin(a+.27),7.744-.025*j,-4.892+.252*cos(a+.27),.057],
          [sign*.26*sin(a+.48),7.785-.018*j,-4.889+.27*cos(a+.48),.013]],edge,5)
      }
    }
  }
  if(detail)for(let i=0;i<5;i++){
    const m=i*.168
    sweep([[-.483,6.393-m,-4.961,.018],[-.375-.044*i,6.253-m,-4.943,.031],
      [-.183,6.11-m,-4.72,.044],[.107,6.202-m,-4.673,.044],
      [.304,6.218-m,-4.821+.062*i,.009]],alloy,7)
    if(i<3)sweep([[-.47,7.079-m,-4.881,.033],[-.207,7.014-m,-4.652,.051],
      [.114,6.854-m,-4.641,.047],[.402,6.88-m,-4.875,.019]],alloy,6)
  }
  // Ring and double-headed eagle. The ring is open in both LODs.
  sweep([[.845,5.047,-4.87,.031],[...hand,.039],[1.034,8.084,-4.03,.026]],edge,7)
  hoop([1.041,8.154,-4.082],[.204,0,.026],[0,.211,.018],.041,edge,24)
  sweep([[1.029,8.163,-4.1,.022],[1.07,8.395,-4.021,.034],
    [1.111,8.49,-4.001,.237,.096],[1.129,8.641,-3.986,.245,.097],
    [1.147,8.713,-3.962,.085]],alloy,9)
  bead(1.15,8.917,-3.947,.154,.236,.127,alloy,9)
  for(const s of sides){
    const wing=(u,h,d,...extra)=>[1.15+s*u,h,d,...extra]
    sweep([wing(.045,8.851,-3.959,.117),wing(.222,9.107,-3.993,.115),
      wing(.372,9.073,-4.007,.152),wing(.627,8.795,-4.017,.043)],alloy,8)
    if(detail)for(let i=0;i<6;i++)sweep([wing(.177+i*.038,9.004,-3.927,.055),
      wing(.276+i*.081,8.774-.025*i,-3.939,.015)],patina,6)
    sweep([wing(.03,9.024,-3.951,.056),wing(.084,9.146,-3.951,.044),
      wing(.157,9.194,-3.933,.065),wing(.231,9.16,-3.92,.024)],alloy,7)
  }
  sweep([[1.149,9.097,-3.963,.046],[1.217,9.309,-3.806,.033],
    [1.25,9.38,-3.72,.104],[1.288,9.464,-3.665,.018]],edge,8)
}

function carriage(g){
  const {sweep,bead,hoop,detail}=g
  for(const s of sides){
    const point=(u,h,d,...r)=>[s*u,h,d,...r]
    const center=point(1.385,1.594,-6.485)
    hoop(center,[0,1.401,0],[0,0,1.401],.147,patina,32)
    for(let j=0;j<(detail?16:8);j++){
      const a=j*TAU/(detail?16:8)
      sweep([[...center,.078],[...add(center,[0,1.403*cos(a),1.403*sin(a)]),.045]],alloy,5)
    }
    sweep([point(.162,1.815,-3.911,.068),point(1.186,2.328,-2.16,.048),
      point(3.973,2.722,-2.113,.041)],patina,6)
  }
  sweep([[-1.61,1.594,-6.485,.182],[1.61,1.594,-6.485,.182]],alloy,8,Y)
  sweep([[0,1.68,-6.485,.741],[0,2.381,-6.211,1.106,1.24],[0,3.742,-6.211,1.383,1.523],
    [0,4.138,-6.207,1.452,1.617],[0,4.731,-6.171,1.526,1.721],
    [0,5.014,-6.137,1.715,1.798],[0,5.145,-6.119,1.722,1.837]],patina,22)
  for(const y of [4.085,4.772,5.107]){
    const r=1.427+(y-4.1)*.278
    hoop([0,y,-6.128],[r,0,0],[0,0,r+.11],.083,edge,26)
  }
  sweep([[0,2.17,-6.322,.146],[0,1.731,-4.104,.167],[0,1.893,-1.023,.113],[0,2.144,-.354,.104]],alloy,9)
  bead(.008,2.191,-.287,.157,.148,.144,alloy,9)
  if(detail){
    hoop([.008,2.192,-.141],[.116,0,0],[0,.105,0],.035,edge,13)
    bead(.008,2.194,-.148,.091,.086,.036,recess,7)
  }
  if(detail){
    // Raised central eagle and overlapping leaf courses on the front rail.
    bead(0,4.445,-4.424,.144,.247,.134,alloy,10)
    for(const s of sides){
      const p=(u,y,z,...attrs)=>[s*u,y,z,...attrs]
      sweep([p(.032,4.568,-4.45,.053),p(.113,4.721,-4.38,.074),
        p(.176,4.695,-4.342,.037)],edge,7)
      sweep([p(.096,4.47,-4.456,.056),p(.312,4.615,-4.491,.152),
        p(.527,4.576,-4.578,.161),p(.811,4.298,-4.68,.042)],alloy,8)
      for(let j=0;j<7;j++){
        const d=.082*j
        sweep([p(.163+d,4.573-d*.14,-4.354-d*.44,.054),
          p(.233+d,4.403-d*.067,-4.342-d*.34,.068),
          p(.345+d,4.273-d*.169,-4.422-d*.37,.017)],edge,6)
      }
      for(let j=0;j<10;j++){
        const a=j*.073
        const leaf=(b,y,r)=>p(1.749*sin(a+b),y,-6.14+1.846*cos(a+b),r)
        sweep([leaf(0,5.05,.043),leaf(.061,5.083,.062),leaf(.121,5.169,.018)],alloy,6)
      }
    }
  }
  if(detail)for(let i=0;i<27;i++){
    const a=TAU*i/27
    const p=(r,y,w)=>[r*sin(a),y,-6.19+(r+.123)*cos(a),w]
    sweep([p(1.154,2.487,.043),p(1.356,3.278,.121),p(1.425,3.958,.034)],alloy,6)
    bead(...p(1.697,5.064,.092),.073,.115,edge,6)
  }
}

function cast(T,detail){
  const g=foundry(T,detail)
  team.forEach((anchors,i)=>horse(g,anchors,i))
  sides.forEach(s=>attendant(g,s))
  carriage(g)
  victory(g)
  return g.finish()
}

// The frontal Kora27 photograph shows eleven draped bays between twelve
// upright bindings, not twelve circle-and-dot motifs. Units come from the
// measured span of the ridge above; the small relief depths are inferred.
export const attic={sill:24.56,height:1.215,half:8.924,step:1.565}
function frieze(T,detail){
  const g=foundry(T,detail),{sweep,bead}=g
  function binding(x){
    const p=(u,y,z,...r)=>[x+u,y,z,...r]
    sweep([p(0,.026,-.036,.15,.13),p(0,.292,-.034,.137,.138),
      p(0,.713,-.034,.142,.133),p(0,.98,-.026,.167,.147)],patina,11)
    // The top and foot bands reach the recessed stone carrying the frieze.
    for(const y of [.137,.866])sweep([p(0,y-.039,-.019,.18,.16),
      p(0,y+.031,-.018,.179,.159)],edge,12)
    if(!detail)return
    for(let i=-2;i<=2;i++){
      const u=i*.067,z=.119-.059*(i/2)**2
      sweep([p(u,.032,z,.029),p(u*.91,.485,z+.007,.029),
        p(u*1.099,1.036,z,.031)],alloy,6)
    }
    for(const s of sides)sweep([p(s*.131,.199,.135,.029),p(0,.548,.157+.013*s,.032),
      p(-s*.117,.826,.136,.03)],edge,6)
    for(const y of [.235,.749])sweep([p(-.171,y,.085,.023),p(-.097,y,.155,.026),
      p(.097,y,.155,.026),p(.171,y,.085,.024)],alloy,6)
  }
  function garland(x){
    const p=(u,y,z,...r)=>[x+u,y,z,...r]
    const path=(t,u,y,z,r,w)=>p(.674*t+u,.181+.579*t*t+y,.064-.083*t*t+z,r,w)
    const n=detail?16:8
    sweep(series(n+1,i=>path(i*2/n-1,0,0,0,.115,.139)),alloy,9,Z)
    // Helmet, flared lower rim and the soft-edged crest behind it.
    sweep([p(0,.604,-.019,.223,.171),p(0,.719,-.018,.199,.155),
      p(0,.871,-.031,.172,.143),p(0,.979,-.038,.108,.119),
      p(0,1.055,-.042,.035,.063)],alloy,11,X,4)
    sweep([p(-.211,.608,.067,.041),p(-.134,.659,.139,.035),p(0,.676,.171,.037),
      p(.134,.659,.139,.035),p(.211,.608,.067,.041)],edge,6)
    for(const s of sides){
      sweep([p(0,.427,-.041,.068,.084),p(s*.206,.455,-.036,.083,.086),
        p(s*.424,.65,-.049,.082,.074),p(s*.54,.898,-.11,.052)],patina,6,Z)
      sweep([p(s*.204,.738,-.072,.074),p(s*.316,.905,-.084,.089),
        p(s*.463,1.061,-.099,.044)],alloy,6)
      if(!detail)continue
      bead(...p(s*.411,.986,-.088),.066,.084,.093,edge,6)
      sweep([p(s*.156,.695,.112,.021),p(s*.139,.841,.088,.024),
        p(s*.035,.981,.062,.015)],edge,6)
      // Leaves lie along the catenary, not in a line across the opening.
      for(let j=0;j<7;j++){
        const t=s*(.038+j*.128)
        const a=j%2===0?1:-1
        sweep([path(t,0,.038*a,.075,.039),path(t+s*.086,0,-.015,.104,.065),
          path(t+s*.142,0,-.077*a,.075,.013)],j%2?edge:patina,5)
      }
    }
    if(detail)bead(...p(0,.176,.172),.061,.097,.046,edge,6)
  }
  for(let i=0;i<12;i++){
    binding((i-5.5)*attic.step)
    if(i<11)garland((i-5)*attic.step)
  }
  return g.finish()
}

// One scalar per vertex describes how much sky is visible around this point.
// The sun remains a live scene light. Mottling follows the casting in object
// space rather than flowing over it as the user turns or walks.
function oxidise(geometry,code){
  if(!code)return geometry
  const {color,position}=geometry.attributes
  const sky=atob(code)
  if(sky.length!==color.count)return geometry
  for(let i=0;i<color.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const v=sky.charCodeAt(i)/255
    const stain=sin(13*x+5*y+3*sin(7*z))*sin(8*y-7*z-6*x)+.46*sin(39*y+23*x+11*z)
    const wear=sin(68*x+131*y-97*z)
    const light=(.235+1.141*v)*(.975+.116*stain+.077*wear)
    const oxide=(1-v)*.163+.058*stain
    color.setXYZ(i,color.getX(i)*light*(1-oxide),color.getY(i)*light,
      color.getZ(i)*light*(1+oxide*1.37))
  }
  return geometry
}

export const platformHeight=28.054
export function mountChariot(T,origin,entry,sky=[]) {
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.65})
  material.name='Palace Square: patinated copper'
  let index=0
  function place(builder,name,level,at){
    const mesh=new T.Mesh(oxidise(builder(T,true),sky[index++]),material)
    mesh.name='Главный штаб / '+name
    mesh.userData.lod={at,far:oxidise(builder(T,false),sky[index++])}
    const [x,y,z]=entry.p(0,level,.016), [u,,v]=entry.p(1,level,.016)
    mesh.position.set(x,y,z)
    mesh.rotation.y=Math.atan2(z-v,u-x)
    mesh.receiveShadow=mesh.castShadow=true
    origin.add(mesh)
  }
  place(cast,'Колесница Славы',platformHeight,164)
  place(frieze,'Фриз аттика',attic.sill,134)
}
