"""Small subset of the OSM XML model for the walk's geodata pipeline."""
from pathlib import Path
import xml.etree.ElementTree as ET
import json
from shapely import Polygon, Point, LineString, box, make_valid, unary_union
from shapely.ops import polygonize
from shapely.geometry.polygon import orient

X0, Y0 = 30.31581635, 59.93904325
DX, DZ = 55902, 111411
def xy(lon,lat):
    return ((float(lon)-X0)*DX, (Y0-float(lat))*DZ)

def coords(points):
    return [[round(x,2), round(z,2)] for x,z in points]
def rings(p):
    p=orient(p,sign=1)
    return [coords(r.coords[:-1]) for r in [p.exterior,*p.interiors]]

def elements(g, kind='Polygon'):
    if g.is_empty:
        return
    if g.geom_type==kind:
        yield g
    elif hasattr(g,'geoms'):
        for sub in g.geoms:
            yield from elements(sub,kind)

def dump(path,ob):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(ob,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(path.name,len(ob),path.stat().st_size)

def tags(e):
    return {t.get('k'): t.get('v') for t in e.findall('tag')}

def number(s):
    if s is None:
        return None
    try:
        return float(s.split(';')[0].removesuffix(' m').replace(',','.'))
    except ValueError:
        return None

class Extract:
    def __init__(self):
        self.nodes={}
        self.node_tags={}
        self.ways={}
        self.rels={}
    def read(self,f):
        for _,e in ET.iterparse(f,events=('end',)):
            i=e.get('id')
            if e.tag=='node':
                self.nodes[i]=xy(e.get('lon'),e.get('lat'))
                if len(e):
                    self.node_tags[i]=tags(e)
                e.clear()
            elif e.tag=='way':
                self.ways[i]=([n.get('ref') for n in e.findall('nd')],tags(e))
                e.clear()
            elif e.tag=='relation':
                if e.find('tag[@k="type"][@v="multipolygon"]') is not None:
                    self.rels[i]=([(n.get('ref'),n.get('role')) for n in e.findall('member') if n.get('type')=='way'],tags(e))
                e.clear()
    def line(self,i):
        return [self.nodes[n] for n in self.ways[i][0]]
    def area(self,i):
        if i[0]=='w':
            return make_valid(Polygon(self.line(i[1:])))
        members,t=self.rels[i[1:]]
        outs=[]; ins=[]
        for w,role in members:
            if w not in self.ways: continue
            (ins if role=='inner' else outs).append(LineString(self.line(w)))
        def faces(lines):
            return unary_union(list(polygonize(lines)))
        return faces(outs).difference(faces(ins))
    def polygons(self):
        for i,(mem,t) in self.rels.items():
            yield 'r'+i, t
        for i,(nodes,t) in self.ways.items():
            if len(nodes)>3 and nodes[0]==nodes[-1]:
                yield 'w'+i, t

CORE=Path(__file__).resolve().parents[1]
