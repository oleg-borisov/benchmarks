#!/usr/bin/env python3
"""Check a facade hypothesis against the 1000x725 archival street photo.

No network, dependencies or redistributed photograph. The independent catalogue
has a 1970–75 Berezka entry; the inspected frame is the reproduction linked
in NEIGHBORHOOD-SHOPS.md. The camera has not been calibrated.
"""
from pathlib import Path
import hashlib
import json
import math
import sys

if len(sys.argv)>1:
    digest=hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()
    assert digest=='c3638411127ef092ce0e30bfd7103cd10d1cf10cace3acb030f14a54a7dbc1a2',digest

text=(Path(__file__).resolve().parents[1]/'pripyat-map.js').read_text(encoding='utf-8')
city=json.loads(text.split('window.PRIPYAT_MAP=')[1].strip().rstrip(';'))
for key in ('w209878494','w84141255'):
    vertices=next(b['points'] for b in city['buildings'] if b['id']==key)
    lengths=[math.dist(a,b) for a,b in zip(vertices,vertices[1:]+vertices[:1])]
    print(key,'edge lengths in m:',', '.join(f'{v:.3f}' for v in lengths))
    if key=='w209878494':
        short,long=lengths[0],lengths[-1]

# Horizontal positions of 12 mullions read from the archive reproduction.
# Principal x presumed at centre. Left and right vanishing x values by eye
# from the top/eave and sill lines, assuming orthogonal edges.
axes=(72,113,159,205,256,309,365,426,492,563,639,724)
left,right,cx=-1453,2150,500
a,b=axes[0],axes[-1]
f=math.sqrt((cx-left)*(right-cx))
ux=(cx-left)/math.hypot(cx-left,f)
uz=-f/math.hypot(cx-left,f)
def coordinate(x):
    return (x-a)/(x-left)*(b-left)/(b-a)
def height_per_pixel(x,width):
    # Differentiate inverse perspective along the facade and convert to
    # vertical scale at the same depth. Ignore small camera tilt/roll.
    derivative=(a-left)/(x-left)**2*(b-left)/(b-a)
    return width*derivative*(ux-(x-cx)*uz/f)
grid=[coordinate(x)*11 for x in axes]
error=max(abs(i-u) for i,u in enumerate(grid))
print('normalised stations:',[round(v,3) for v in grid])
print(f'maximum discrepancy: {error:.3f} bay; not a survey error bound')
assert error<.09
for width in (short,long):
    k=height_per_pixel(337,width)
    print(f'width {width:.3f} m -> 109 px entrance {109*k:.2f} m, 211 px upper facade {211*k:.2f} m')
