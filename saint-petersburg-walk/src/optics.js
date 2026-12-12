import * as T from 'three'

// Single full-screen pass: restrained barrel distortion, depth-aware light shafts,
// local sharpening and a soft shoulder on bright masonry, before monitor transfer.
export function makeOptics(renderer,camera,scene,environment,opts){
  const half=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{
    type:half?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  })
  const postScene=new T.Scene(), postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={
    aoPower:{value:1},viewScale:{value:new T.Vector2()},img:{value:target.texture},zMap:{value:target.depthTexture},
    inverseSize:{value:new T.Vector2()}, sunUV:{value:new T.Vector2()},
    exposure:{value:1}, glow:{value:0}, lens:{value:0}, sharp:{value:0},
  }
  const pass=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D img,zMap;
    uniform vec2 inverseSize, sunUV;
    uniform float exposure, glow,lens,sharp;
    uniform vec2 viewScale;
    uniform float aoPower;
    float depthAt(vec2 uv) {
      float d=texture2D(zMap,uv).r;
      return .115*2100./(2100.-d*(2100.-.115));
    }
    vec3 positionAt(vec2 uv) {
      float z=depthAt(uv);
      return vec3((uv*2.-1.)*z*viewScale,-z);
    }
    float ambientAt(vec2 uv) {
      if(aoPower<.1)return 1.;
      vec3 center=positionAt(uv);
      if(center.z < -245.) return 1.;
      vec2 dx=vec2(inverseSize.x,0.),dy=vec2(0.,inverseSize.y);
      vec3 l=center-positionAt(uv-dx),r=positionAt(uv+dx)-center;
      vec3 b=center-positionAt(uv-dy),t=positionAt(uv+dy)-center;
      vec3 norm=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
      float radius=clamp(-center.z*.035,1.,4.);
      float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
      vec2 radiusUV=clamp(radius/(viewScale*(-center.z)*2.),inverseSize*2.,vec2(.07));
      float occ=0.;
      vec2 ray=vec2(cos(offset),sin(offset));
      // Rotate the kernel by the golden angle instead of evaluating 24
      // trigonometric functions per pixel. Same 12 directions and radii.
      const mat2 spiral=mat2(-.73737,.67549,-.67549,-.73737);
      for(int i=0;i<12;i++){
        float f=(float(i)+.5)/12.;
        vec2 delta=ray*(.08+f*f*.92)*radiusUV;
        ray=spiral*ray;
        vec3 dir=positionAt(uv+delta)-center;
        float dist=length(dir);
        occ+=max(0.,(dot(norm,dir)-.015*radius)/(dist+.001)-.08)*(1.-smoothstep(.0,radius,dist));
      }
      return 1.-min(.42,occ*.227)*aoPower;
    }
    float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
    vec3 plate(vec3 x) {
      vec3 y=max(vec3(0.),x-.003);
      y=(y*(2.08*y+.22))/(y*(2.02*y+.98)+.24);
      return clamp(y,0.,1.);
    }
    void main(){
      vec2 r=v-.5;
      float r2=dot(r,r);
      vec2 uv=.5+r*(1.+lens*.24*(r2-.5));
      vec3 col=texture2D(img,uv).rgb;
      vec2 x=vec2(inverseSize.x,0.), y=vec2(0.,inverseSize.y);
      vec3 a=texture2D(img,uv-x).rgb,b=texture2D(img,uv+x).rgb;
      vec3 c=texture2D(img,uv-y).rgb,d=texture2D(img,uv+y).rgb;
      vec3 avg=(a+b+c+d)*.25;
      float contrast=abs(luma(a-b))+abs(luma(c-d));
      col=mix(col,avg,.35*smoothstep(.15,.55,contrast));
      col+=clamp((col-avg)*sharp*.72,-.06,.08);
      if(glow>0.){
        vec2 delta=(sunUV-uv);
        float light=0.;
        for(int i=1;i<=9;i++){
          vec2 pos=uv+delta*(float(i)*.089);
          light+=smoothstep(.99998,.999999,texture2D(zMap,pos).r);
        }
        col+=vec3(1.,.69,.40)*glow*light*.025*exp(-3.9*length(delta));
      }
      col*=ambientAt(uv);
      col=mix(vec3(luma(col)),col,1.045);
      col=plate(col*exposure*(1.-(.37+.26*lens)*r2));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(max(vec3(0.),col+grain*.006),1.);
      #include <colorspace_fragment>
    }`,
  })
  postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
  const sunPos=new T.Vector3()
  function resize(w,h){
    const scale=Math.tan(camera.fov*Math.PI/360)
    u.viewScale.value.set(scale*camera.aspect,scale)
    u.aoPower.value=opts.quality==='low'?0:1
    target.setSize(w,h)
    u.inverseSize.value.set(1/w,1/h)
  }
  function render(){
    camera.updateMatrixWorld()
    sunPos.copy(camera.position).addScaledVector(environment.sunDir,300).project(camera)
    u.sunUV.value.set(sunPos.x*.5+.5,sunPos.y*.5+.5)
    u.glow.value=opts.sunshafts&&sunPos.z<1&&Math.abs(sunPos.x)<1.9&&Math.abs(sunPos.y)<1.9?
      environment.common.daylight.value:0
    u.sharp.value=opts.sharpness
    u.exposure.value=.96*2**opts.exposure
    u.lens.value=opts.lens
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    renderer.setRenderTarget(null);renderer.render(postScene,postCamera)
  }
  return {render,resize}
}
