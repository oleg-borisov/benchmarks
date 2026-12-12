#!/usr/bin/env python3
"""Locate elevated roof volumes relative to OSM r4122139 using a spherical photo.

Python 3 without packages. The photograph is not bundled. Optional first argument:
full-resolution 8192 x 4096 original, to verify its SHA-256. Coordinates in the
small table below are pixels relative to (742, 2580) in that original.
Source: https://commons.wikimedia.org/wiki/File:PripyatLow.jpg
Omar David Sandoval Sida, 22 August 2019, CC BY-SA 4.0.
© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
"""
from hashlib import sha256
from pathlib import Path
import cmath
import math
import json
import sys

SHA='421d91ff5cdecc96809a710aa2e186b271a18e8444e9cc93574a32a60f815e24'
PROJECT=Path(__file__).resolve().parents[1]
# Control points on the MAIN roof only (not the penthouses).
CONTROL={
    1:(533,95),2:(181,114),3:(180,150),4:(116,150),5:(71,338),
    6:(166,341),7:(166,382),8:(621,342),9:(609,335),10:(690,318),
    11:(705,334),12:(904,281),13:(1034,380),17:(1052,109),18:(966,135),
    19:(875,81)
}
UPPER={
    'transverse':[(438,123),(571,113),(659,239),(495,262)],
    'over restaurant':[(711,137),(931,85),(993,116),(1036,101),(1162,173),(850,265)]
}


def ray(x,y):
    # Intersect a unit-sphere ray with a horizontal plane 1 m below camera.
    az=(x+742)*math.pi/4096
    descent=(y+2580-2048)*math.pi/4096
    return cmath.rect(1/math.tan(descent),az)


def survey():
    data=(PROJECT/'pripyat-map.js').read_text(encoding='utf-8')
    geo=json.loads(data.split('window.PRIPYAT_MAP=')[1].strip().rstrip(';'))
    building=next(b for b in geo['buildings'] if b['id']=='r4122139')
    assert len(building['points'])==20 and len(building['holes'][0])==4
    local=[(complex(*p)-complex(-96.795,51.7445))*cmath.exp(.59695j)
           for p in building['points']]
    # Least squares: yaw, horizontal origin and height over a common plane.
    # This is deliberately not a depth scan: the roof-height delta is inferred.
    observations=[(ray(*p),local[i]) for i,p in CONTROL.items()]
    mean_ray=sum(k for k,_ in observations)/len(observations)
    mean_pos=sum(p for _,p in observations)/len(observations)
    scale=sum((k-mean_ray).conjugate()*(p-mean_pos) for k,p in observations)
    scale/=sum(abs(k-mean_ray)**2 for k,_ in observations)
    origin=mean_pos-mean_ray*scale
    residuals=[abs(origin+k*scale-p) for k,p in observations]
    rms=math.sqrt(sum(e*e for e in residuals)/len(residuals))
    print('%d picks; plan RMS %.2f m; max residual %.2f m; fitted camera height above roof %.2f m'%
          (len(CONTROL),rms,max(residuals),abs(scale)))
    for label,pts in UPPER.items():
        print(label)
        print([(round(t.real,2),round(t.imag,2)) for t in
               (origin+ray(*pt)*scale*(1-3.3/abs(scale)) for pt in pts)])
    assert rms<1.6, 'Recheck map coordinates or panorama registration'


if __name__=='__main__':
    if len(sys.argv)>1:
        if sha256(Path(sys.argv[1]).read_bytes()).hexdigest()!=SHA:
            raise ValueError('Reference is not the 8192 × 4096 original')
    survey()
