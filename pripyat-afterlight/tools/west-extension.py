#!/usr/bin/env python3
"""Install or refresh a single optional urban tile. Does not fetch anything.

python tools/west-extension.py --input /tmp/osm-map.json --refresh
python tools/west-extension.py --apply
python tools/west-extension.py --check

Existing centre stays intact; regenerate this part after pripyat_osm.py.
The default --apply uses only WEST-EXTENSION.json. Raw OSM responses must
stay outside of the repository (they include unrelated contributor data).
"""
import argparse,json,math
from pathlib import Path
here=Path(__file__).resolve().parent
data_file=here/'WEST-EXTENSION.json'
map_file=here.parent/'pripyat-map.js'
origin=[51.4061,30.0574]
walk=[-1398,-427,-1200,-239]
source='https://api.openstreetmap.org/api/0.6/map.json?bbox=30.0350,51.4075,30.0416,51.4106'
def build(path):
 # Matching the local tangent-plane projection in tools/pripyat_osm.py.
 d=math.pi/180; a=6378137; f=1/298.257223563
 k=1-f*(2-f)*math.sin(origin[0]*d)**2
 dx=d*a*math.cos(origin[0]*d)/math.sqrt(k)
 dz=d*a*(1-f*(2-f))/k**1.5
 raw=json.loads(path.read_text(encoding='utf-8'))['elements']
 ways={e['id']:e for e in raw if e['type']=='way'}
 pts={e['id']:[(e['lon']-origin[1])*dx,(origin[0]-e['lat'])*dz]for e in raw if e['type']=='node'}
 def poly(id,closed=False):
  P=[pts[i]for i in ways[id]['nodes']]
  if closed:
   assert P[0]==P[-1]
   P=P[:-1]
   if sum(a[0]*b[1]-b[0]*a[1]for a,b in zip(P,P[1:]+P[:1]))>0:P.reverse()
  return P
 def rounded(P):return [[round(x,2),round(z,2)]for x,z in P]
 roof=poly(84141722,True);yard=poly(448514557,True)
 assert len(roof)==28 and len(yard)==7
 assert ways[84141722]['tags'].get('building')=='kindergarten'
 assert ways[448514557]['tags'].get('name:en')=='Goldfish'
 assert all(walk[0]<x<walk[2] and walk[1]<z<walk[3] for x,z in roof)
 # Only the far western corner of the schoolyard falls outside this tile.
 outline=[]
 for u,v in zip(yard,yard[1:]+yard[:1]):
  if u[0]>=walk[0]:outline.append(u)
  if (u[0]-walk[0])*(v[0]-walk[0])<0:
   outline.append([walk[0],u[1]+(v[1]-u[1])*(walk[0]-u[0])/(v[0]-u[0])])
 joint=7295068635
 for id in (781380676,278114805):
  assert ways[id]['tags'].get('highway')=='track'
  assert ways[id]['tags'].get('access') not in ('no','private')
  assert joint in ways[id]['nodes']
 approach=poly(781380676);trail=poly(278114805)
 assert approach[0]==pts[joint] and len(approach)==2
 i=next(i for i,v in enumerate(trail) if v[1]<=walk[3])
 assert 0<i<len(trail)
 u,v=trail[i-1:i+1]
 cropped=[[u[0]+(v[0]-u[0])*(walk[3]-u[1])/(v[1]-u[1]),walk[3]],*trail[i:]]
 assert all(walk[0]<=x<=walk[2] and walk[1]<=z<=walk[3] for x,z in cropped+outline)
 objs=[84141722,448514557,781380676,278114805]
 return dict(attribution='© OpenStreetMap contributors',copyright='https://www.openstreetmap.org/copyright',
  license='ODbL-1.0',licenseUrl='https://opendatacommons.org/licenses/odbl/1-0/',
  source=source,origin=origin,walkArea=walk,
  versions={f'w{id}':ways[id]['version']for id in objs},
  campusUnclipped=rounded(yard),
  connection=dict(id='w781380676',type='track',joint='n7295068635',old=[[-1200,-262.49],[-1174.04,-253.66]],points=rounded(approach)),
  buildings=[dict(id='w84141722',type='kindergarten',points=rounded(roof),levels=2,roofColor='darkgrey')],
  areas=[dict(id='w448514557',type='kindergarten',points=rounded(outline))],
  roads=[dict(id='w278114805',type='track',points=rounded(cropped))])
def apply(tile,update):
 t=map_file.read_text(encoding='utf-8')
 prefix,body=t.split('window.PRIPYAT_MAP=',1)
 base=json.loads(body.strip().removesuffix(';'))
 assert base['origin']==tile['origin']==origin and base['extent']==1200
 areas=base.setdefault('walkAreas',[])
 if walk not in areas:areas.append(walk)
 con=tile['connection']
 existing=[o for o in base['roads'] if o['id']==con['id']]
 assert len(existing)==1 and existing[0]['points'] in (con['old'],con['points'])
 assert existing[0]['type']==con['type']and existing[0]['points'][-1]==con['points'][-1]
 if not update:assert existing[0]['points']==con['points']
 existing[0]['points']=con['points']
 for key in ('buildings','areas','roads'):
  for obj in tile[key]:
   match=[p for p in base[key] if p['id']==obj['id']]
   if match:assert match==[obj]
   elif update:base[key].append(obj)
   else:raise ValueError('Missing '+obj['id'])
 if update:
  map_file.write_text(prefix+'window.PRIPYAT_MAP='+json.dumps(base,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
 else:assert walk in json.loads(body.strip().removesuffix(';')).get('walkAreas',[])
 print('West tile ready:',walk,'west road endpoint',tile['roads'][0]['points'][-1])
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--input',type=Path)
 action=p.add_mutually_exclusive_group(required=True)
 for name in ['refresh','apply','check']:action.add_argument('--'+name,action='store_true')
 a=p.parse_args()
 if a.refresh:
  if not a.input:p.error('--refresh requires --input')
  data_file.write_text(json.dumps(build(a.input),indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
 else:
  tile=json.loads(data_file.read_text(encoding='utf-8'))
  if a.input:assert tile==build(a.input)
  apply(tile,a.apply)
