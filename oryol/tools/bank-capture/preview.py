"""Reproduce the *isolated* held-out mesh render from the installed JS entry point.
The actual input photograph is deliberately NOT mounted as a texture in the scene.
"""

from pathlib import Path
import os, json, threading, functools, http.server
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[2]


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


pagehtml = """<!doctype html><html><meta charset=utf-8><style>body{margin:0}</style>
<script type="importmap">{"imports":{"three":"./node_modules/three/build/three.module.js"}}</script>
<script type="module">
import * as T from 'three'
import {build} from './src/capture/bank.js'
window.render=async config=>{
 const {group}=await build({baseURL:"./public/bank-capture/"})
 group.position.set(0,0,0);group.rotation.y=0
 const scene=new T.Scene()
 scene.add(group);scene.background=new T.Color(0xced4dc)
 const {width:w,height:h,R,t,lens:[f,cx,cy,k]}=config, rows=R.flat(), margin=1.08
 const camera=new T.PerspectiveCamera(2*Math.atan(h*margin/(2*f))*180/Math.PI,w/h,.05,500),matrix=new T.Matrix4()
 matrix.set(...rows.slice(0,3),0,...rows.slice(3,6).map(x=>-x),0,...rows.slice(6,9).map(x=>-x),0,0,0,0,1)
 camera.setRotationFromMatrix(matrix.transpose());camera.position.set(...t)
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
 renderer.setSize(w,h)
 document.body.replaceChildren(renderer.domElement)
 const target=new T.WebGLRenderTarget(Math.round(w*margin*2),Math.round(h*margin*2),{samples:4})
 renderer.setRenderTarget(target);renderer.render(scene,camera)
 const raster=new T.Scene()
 const lens=new T.ShaderMaterial({
   uniforms:{img:{value:target.texture},axes:{value:new T.Vector2(w/f,h/f)},k:{value:k},margin:{value:margin}},
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 coord;
    uniform sampler2D img;uniform vec2 axes;uniform float k,margin;
    void main(){
      vec2 p=(coord-.5)*axes,q=p;
      for(int i=0;i<6;i++)q=p/(1.+k*dot(q,q));
      gl_FragColor=texture2D(img,.5+q/axes/margin);
      #include <colorspace_fragment>
    }`
 })
 raster.add(new T.Mesh(new T.PlaneGeometry(2,2),lens))
 renderer.setRenderTarget(null);renderer.render(raster,new T.OrthographicCamera(-1,1,1,-1,.1,10))
}
</script></html>"""
server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Server, directory=str(base))
)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        config = json.loads((base / "data/bank-check.json").read_text())["bc31"]
        assert config["lens"][1:3] == [config["width"] / 2, config["height"] / 2]
        p = b.new_page(viewport=dict(width=config["width"], height=config["height"]))
        errors = []
        p.on("pageerror", lambda v: errors.append(str(v)))
        p.on("console", lambda v: errors.append(v.text) if v.type == "error" else None)
        p.route(
            "**/pyqa.html", lambda r: r.fulfill(content_type="text/html", body=pagehtml)
        )
        p.goto("http://127.0.0.1:%s/pyqa.html" % server.server_port)
        p.evaluate("config=>window.render(config)", config)
        assert not errors, errors
        p.screenshot(path=base / "public/bank-capture/check-render.jpg", quality=97)
        b.close()
finally:
    server.shutdown()
    server.server_close()
