/* Old Bench 3D SCAN [FREE] by MrUnity, CC BY 4.0. See tools/PHONE.md.
 * Static scan, analogous street furniture; this is not a survey of this city.
 * Input from tools/phone.py: signed position/normal/tangent, unsigned UV and
 * triangle indices. Geometry and decoded maps are shared across placements.
 */
(() => {
  'use strict';
  let source;
  function readScan(){
    const T=THREE, b=window.BENCH_SCAN;
    const bytes=Uint8Array.from(atob(b.geometry),ch=>ch.charCodeAt(0));
    const geometry=new T.BufferGeometry();
    let cursor=0;
    function values(components,unsigned,count=b.vertices){
      const size=components*count;
      const view=unsigned ? new Uint16Array(bytes.buffer,cursor,size) : new Int16Array(bytes.buffer,cursor,size);
      cursor+=size*2;
      return view;
    }
    for(const [name,n] of [['position',3],['normal',3],['tangent',4],['uv',2]]){
      const uv=name==='uv', denom=uv?65535:32767;
      const data=Float32Array.from(values(n,uv),x=>x/denom);
      geometry.setAttribute(name,new T.BufferAttribute(data,n));
    }
    geometry.setIndex(new T.BufferAttribute(values(3,true,b.triangles),1));
    geometry.computeBoundingSphere();
    const loader=new T.TextureLoader();
    function texture(src,colorSpace){
      const tex=loader.load(src);
      tex.flipY=false;tex.anisotropy=4;tex.colorSpace=colorSpace;
      return tex;
    }
    // Weathered boards and old paint should not look like polished metal.
    const material=new T.MeshStandardMaterial({
      map:texture(b.color,T.SRGBColorSpace),normalMap:texture(b.normal,T.NoColorSpace),
      roughness:.86,metalness:.035,side:T.DoubleSide
    });
    material.name='MrUnity / weathered timber and painted supports';
    return {geometry,material};
  }

  window.addBench=function addBench(w,x,z,yaw=0,y=w.field.surfaceY(x,z,w.field.ground(x,z))){
    const T=THREE,scan=(source ||= readScan());
    const b=w.builder(x,z,yaw);
    b.block(0,0,1.96,.625);
    // Keep contact under the two legs even off the directional shadow map.
    if(w.materials.contact){
      for(const s of [-1,1]) b.plane(.914*s,y+.025,0,.62,1.067,0x966f4d,'contact',0,-Math.PI/2);
    }
    const node=new T.Mesh(scan.geometry,scan.material);
    node.position.set(x,y-.009+w.field.groundY(x,z),z);
    node.rotation.y=yaw;
    node.updateMatrix();
    node.matrixAutoUpdate=false;
    node.receiveShadow=node.castShadow=true;
    node.name='detail:bench';
    node.userData.credits=window.BENCH_SCAN.credits;
    w.root.add(node);
    // World.bind expects world-coordinate vertices; our shared geometry is local.
    w.nodes.push({node,layer:'detail',low:true,x,z,r:scan.geometry.boundingSphere.radius});
    return node;
  };
})();
