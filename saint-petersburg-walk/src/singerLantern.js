import { singerPlan as plan } from './singerPlan.js'
import { each, both, deep, pale, copper, gold, dark, bronze, glass, slate } from './singerForms.js'

const {sin,cos,PI}=Math
const tau=2*PI

// The two bronze supports lean away from the pole and carry the inclined band.
// Profiles abstract drapery and stance; their faces are not surveyed sculptures.
function bearer(f,x,y,z,s) {
  const {trim:t,solid:b,loft,oval,blade}=f
  loft(b,x,y,z,[[0,1.14,.91,.33*s],[.25,.84,.83,.49*s],
    [1.01,.57,.52,.535*s],[1.49,.345,.33,.442*s],[1.94,.398,.33,.597*s],
    [2.28,.19,.175,.84*s]],copper,14,6)
  oval(b,x+s*1.02,y+2.34,z,.243,.29,.26,pale,10)
  oval(t,x+s*1.112,y+2.41,z-.05,.198,.208,.27,deep)
  for(const a of [-1,1]) {
    const l=x+s*.67
    loft(t,l,y+1.93,z+a*.28,[[0,.115],[.25,.139,.114,-.142*s,a*.133],
      [.79,.086,.093,-.126*s,a*.123],[1.09,.078,.115,-.06*s,a*.104]],pale,8)
    each(5,j=>blade(t,l+s*.36,y+.92,z+a*j*.123,l+s*(.98-.122*j),y-.52,
      z+a*j*.241,.122,j%2?copper:pale))
  }
}

function globe(f,x,z){
  const y=plan.globeCentre,r=plan.globeDiameter/2,n=36
  const {solid:b,crystal:g,quad}=f
  const tilt=.49,ct=cos(tilt),st=sin(tilt)
  const point=(t,a,offset=0)=>{
    const u=(r+offset)*sin(t)*cos(a),v=(r+offset)*sin(a)
    return [x+ct*u-st*v,y+ct*v+st*u,z+(r+offset)*cos(t)*cos(a)]
  }
  function strip(t,u,a,c,d,batch,col){
    quad(batch,point(t,a,d),point(u,a,d),point(u,c,d),point(t,c,d),col)
  }
  each(n,i=>{
    const t=i*tau/n,u=(i+1)*tau/n
    each(16,j=>{
      const a=-PI/2+j*PI/16,c=a+PI/16
      strip(t,u,a,c,0,g,glass)
      if(i%2===0)strip(t-.014,t+.014,a,c,.016,b,copper)
    })
    for(const a of [-1.08,-.645,.645,1.08])strip(t,u,a-.01,a+.01,.013,b,slate)
    for(const [a,c,k,col] of [[-.267,.267,.044,gold],[-.309,-.257,.086,bronze],[.257,.309,.086,bronze]])
      strip(t,u,a,c,k,b,col)
  })
}

// Long guard feathers sweep outwards and up, secondaries fold towards the body.
function eagle(f,x,z) {
  const {solid:b,trim:t,loft,oval,blade}=f
  const y=plan.lantern+.59
  loft(b,x,y,z,[[.02,.08],[.25,.29,.3],[.778,.403,.37],[1.08,.246,.21],[1.26,.178,.168]],deep,12)
  oval(b,x-.06,y+1.35,z+.057,.217,.22,.231,copper)
  blade(b,x-.095,y+1.379,z+.09,x-.409,y+1.286,z+.154,.081,bronze)
  for(const s of [-1,1]){
    for(let j=0;j<10;j++) {
      const px=x+s*(.28+.064*j),py=y+.518+.033*j
      blade(b,px,py,z,x+s*(1.28+.099*j),y+.084+j*.31,z+.19,.18,j%2?deep:copper)
    }
    for(let j=0;j<6;j++)each(4,i=>{
      const u=x+s*(.235+j*.141+i*.1),v=y+.342+j*.131+i*.083
      blade(t,u,v,z+.16,u+s*(.17+.056*j),v+.095*i+.021*j,z+.245,.109,i%2?copper:deep)
    })
    for(let j=0;j<7;j++){
      const u=x+s*j*.152
      blade(b,u,y+.21,z-.036,u+s*.094,y-.925+j*.128,z+.24,.123,j%2?copper:deep)
    }
  }
}

export function lantern(f) {
  const {solid:b,trim:t,crystal:g,quad,loft,box,oval,blade}=f
  const x=f.L/2-.16,z=-5.44,y=plan.lantern
  // Recessed core below the lantern. Outermost axes hold the ironwork and
  // the eagle on a forward corbel. No picture of the globe or the dome.
  const base=[[y-3.85,3.187],[y-.674,3.332],[y-.565,3.624],[y-.35,3.635],
    [y-.27,3.414],[y-.108,3.44],[y,3.596],[y+.242,3.588],[y+.51,3.42]]
  loft(b,x,0,z,base,copper,48)
  const radius=h=>3.409-.0259*Math.pow(h-.42,2)
  const point=(a,h,o=0)=>[x+(radius(h)+o)*sin(a),y+h,z+(radius(h)+o)*cos(a)]
  const profile=[.46,1.31,2.38,3.44,4.52,5.55,6.14,6.61,6.89]
  const strip=(target,a,u,v,w,d,col)=>{
    quad(target,point(a,v,d),point(u,v,d),point(u,w,d),point(a,w,d),col)
  }
  const facets=48
  each(facets,i=>{
    const a=tau*(i-.5)/facets,u=tau*(i+.5)/facets
    for(let j=1;j<profile.length;j++){
      const h=profile[j-1],k=profile[j]
      strip(g,a,u,h,k,-.043,glass)
      if(i%6===3){
        strip(b,a,u,h,k,.059,copper)
        for(const e of [a,u])quad(b,point(e,h,-.052),point(e,h,.059),point(e,k,.059),point(e,k,-.052),pale)
      }
      if(i%2===0)strip(b,a-.011,a+.011,h,k,.029,deep)
    }
    for(const h of [.72,1.063,3.564,3.773,5.39,5.58,6.61])
      strip(b,a,u,h-.038,h+.038,.007,copper)
  })
  // Visible structure behind the metal and glass envelope, including spiral steps.
  loft(b,x,y,z,[[.18,.108],[7.12,.108]],dark,10)
  each(39,i=>{
    const a=i*.341,h=.478+i*.154
    const p=(u,r)=>[x+r*sin(u),y+h,z+r*cos(u)]
    quad(t,p(a,.1),p(a,1.114),p(a+.34,1.114),p(a+.34,.1),slate)
  })
  // Copper crown, volutes below the collar and hammered vertical scallops.
  loft(b,x,y,z,[[6.676,2.363],[6.77,2.435],[6.92,2.438],[7.018,2.273],
    [7.221,2.156],[8.216,1.651],[8.59,1.325],[8.77,1.101],[8.783,.02]],copper,48)
  each(28,i=>{
    const a=i*tau/28
    const p=(u,h,r)=>[x+r*sin(u),y+h,z+r*cos(u)]
    for(const [h,r,k,s] of [[7.096,2.264,7.411,2.179],[7.411,2.179,8.589,1.379]]){
      for(const sign of [-1,1])
        quad(b,p(a,h,r+.115),p(a+sign*.09,h,r-.045),p(a+sign*.09,k,s-.037),p(a,k,s+.065),sign>0?copper:pale)
    }
  })
  each(8,i=>{
    const a=(i+.5)*tau/8
    for(const [h,r] of [[.91,.37],[6.23,.42]]){
      const [u,v,w]=point(a,h,.096)
      oval(t,u,v,w,r,r*1.17,r,deep)
      both(s=>{
        const q=point(a+.174*s,h+.28,.068)
        blade(t,u,v,w,...q,.121,pale)
      })
    }
  })
  loft(b,x,y,z,[[8.22,.93],[11.81,.567],[12.124,.624],[12.171,.061]],deep,16)
  both(s=>bearer(f,x,y+8.568,z,s))
  globe(f,x,z)
  box(b,x-.46,x+.46,y-.48,y+.19,z+3.282,z+5.109,copper)
  eagle(f,x,z+5.023)
}
