#!/usr/bin/env python3
"""Audit connection of the broad city walking grid using the real app.
Coarse path samples complement, not replace, manual street-level review.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, sys, tempfile
p=Path(sys.argv[1]).resolve()
hook="ready=true;panel('intro');requestAnimationFrame(animate);"
source=p.read_text(encoding='utf-8')
assert hook in source
with tempfile.NamedTemporaryFile(prefix='city-audit-',suffix='.html',dir=p.parent,delete=False) as copy:
 copy.write(source.replace(hook,'window.cityAudit={renderer,player,details};'+hook,1).encode('utf-8'))
 temp=Path(copy.name)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
    args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
  tab=b.new_page(viewport={'width':960,'height':650})
  err=[]; tab.on('pageerror',lambda e:err.append(str(e)))
  tab.on('console',lambda m:err.append(m.text[:500]) if m.type=='error' else None)
  network=[]; tab.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
  url=temp.as_uri()+('?terrain=survey' if '--terrain' in sys.argv else '')+'#square'
  tab.goto(url)
  tab.wait_for_function('!!window.cityAudit',timeout=85000)
  results=tab.evaluate("""()=>{
    const f=cityAudit.renderer.city.field;
    const G=3.5,A=Zone.cityArea(),x0=A.minX+2,z0=A.minZ+2;
    const W=Math.floor((A.maxX-2-x0)/G)+1,L=Math.floor((A.maxZ-2-z0)/G)+1;
    const walkable=new Uint8Array(W*L),visited=new Uint8Array(W*L),queue=new Int32Array(W*L);
    const xy=(x,z)=>[x0+x*G,z0+z*G];
    const valid=(x,z)=>x>=0&&z>=0&&x<W&&z<L;
    const cell=(x,z)=>[Math.round((x-x0)/G),Math.round((z-z0)/G)];
    const free=(x,z,r)=>A.contains(x,z)&&f.free(x,z,r);
    for(let i=0;i<W;i++)for(let j=0;j<L;j++)walkable[i*L+j]=+free(...xy(i,j),.42);
    const init=()=>{const [X,Z]=cell(cityAudit.player.x,cityAudit.player.z);
      for(let d=0;d<6;d++)for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
       if(!valid(X+i,Z+j))continue;
       const k=(X+i)*L+Z+j;if(walkable[k])return k;
      }return -1;};
    const start=init();if(start<0)throw Error('No start cell near square');
    queue[0]=start;visited[start]=1;let head=0,end=1;
    while(head<end){
     const key=queue[head++],x=Math.floor(key/L),z=key%L;
     for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
      const X=x+dx,Z=z+dz;if(!valid(X,Z))continue;
      const k=X*L+Z;if(!walkable[k]||visited[k])continue;
      if(!free(...xy(x+dx*.5,z+dz*.5),.40))continue;
      visited[k]=1;queue[end++]=k;
     }
    }
    function distance(x,z,max=7){
     const [X,Z]=cell(x,z);
     for(let r=0;r<=max;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(Math.abs(i)!==r&&Math.abs(j)!==r)continue;
      if(!valid(X+i,Z+j))continue;
      const k=(X+i)*L+Z+j;if(visited[k]){
       const [p,q]=xy(X+i,Z+j);
       return +Math.hypot(p-x,q-z).toFixed(1);
      }
     }return null;
    }
    const checks=Object.fromEntries(Zone.stops.filter(s=>!s.shore).map(s=>[s.id,distance(s.view[0],s.view[1])]));
    const closeups=Object.fromEntries(cityAudit.details.filter(s=>!s.shore).map(s=>[s.id,{nearby:distance(s.view[0],s.view[1]),exact: free(s.view[0],s.view[1],.5)}]));
    const all=PRIPYAT_MAP.buildings,exteriors=all.map(b=>[b.id,b.points.some(([x,z])=>distance(x,z,2)!==null)]);
    const toCheck=exteriors.filter(x=>!x[1]).map(x=>x[0]);
    const cellArea=G*G;
    const whole=walkable.reduce((a,b)=>a+b,0);
    return {cellMetres:G,landmarks:checks,landmarkAccessNearestMetres:checks,walkableGridCells:whole,
      connectedGridCells:end,closeupCameras:closeups,approxReachableAreaSqKm:+(end*cellArea/1e6).toFixed(3),
      buildingsWithNearbyPath:all.length-toCheck.length,buildingsWithoutPathAtCoarseResolution:toCheck,
      terrain:!!f.elevation};
  }""")
  assert all(v is not None for v in results['landmarkAccessNearestMetres'].values()),results
  assert results['buildingsWithNearbyPath']>=290,results
  assert not err and not network,(err,network)
  print(json.dumps(results,indent=2,ensure_ascii=False))
  b.close()
finally:
 temp.unlink(missing_ok=True)
