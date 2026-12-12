"""Validate the shipped data and stable regression anchors without going online."""
import argparse
import collections
import json
from pathlib import Path
from shapely import Point, Polygon, LineString
from osm_base import CORE, xy

def verify(data):
    def read(key):
        return json.loads((data/(key+'.json')).read_text(encoding='utf-8'))
    buildings,areas,roads,props=map(read,['buildings','areas','roads','props'])
    def poly(o):return Polygon(o['rings'][0],o['rings'][1:])
    for item in buildings+areas:
        p=poly(item)
        assert p.is_valid and not p.is_empty and p.area>0, item['id']
    for item in roads:
        assert LineString(item['path']).length>0 and item['width']>0,item['id']
    by_id={b['id']:b for b in buildings}
    assert poly(by_id['r2000648']).contains(Point(0,0))
    assert len(poly(by_id['r69424']).interiors)==6
    assert by_id['r69424']['height']==22
    assert by_id['w100016301']['minLevel']==2
    assert by_id['w102048766']['minLevel']==2
    assert poly(by_id['r11763697']).contains(Point(489.48,537.45))
    assert poly(by_id['r3229838']).contains(Point(-540,552))
    assert poly(by_id['r2612859']).area>25000
    waters=[poly(r) for r in areas if r['type']=='water']
    bridges=[r for r in areas if r['type']=='bridge' and not r.get('pier')]
    for name in ['Дворцовый мост','Зелёный мост','Казанский мост']:
        p=poly(next(r for r in bridges if r.get('name')==name))
        assert any(p.intersection(water).area>0.5*p.area for water in waters),name
    assert any(r.get('name')=='Невский проспект' and r['type']=='primary' for r in roads)
    assert not any(water.intersects(Point(0,0)) for water in waters)
    print('OK:',len(buildings),'building polygons,',len(roads),'road sections,',len(areas),
          'areas including',len(waters),'water bodies/parts and',len(bridges),'bridges,',len(props),'props.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data',type=Path,default=CORE/'data')
    verify(parser.parse_args().data)
