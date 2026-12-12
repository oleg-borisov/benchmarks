#!/usr/bin/env python3
"""Check the tower-view registration for way 84141649; no external packages.

The image itself is not shipped. The optional CLI path verifies the exact
700 x 467 JPEG used for picking. Photo: https://frontier.net.ua/images/chernobl_05.jpg
OSM vertices © OpenStreetMap contributors, ODbL 1.0.
"""
import cmath
import hashlib
import json
import math
import sys
from pathlib import Path

CHECKSUM='ff95e02aa9e8957a69c4773f70d5e362605ce580852181680947a6e77ba9689a'
# Main parapet corners 0,1,2,3,4 in original image pixels from top left.
# No control at the partly hidden sixth corner. The last pick is uncertain.
ROOF=[(139,341),(201,370),(229,363),(260,379),(390,344)]
# Check features not used for fitting.
UPPER=[(249,310),(323,331),(357,322)]
SASH=[(272,392),(298,383),(323,376),(345,370)]
CENTER=(350,233.5)

def project(k,xy):
    x,z,yaw,height,focal,hor=k
    dx,dz=xy[0]-x,xy[1]-z
    s,c=math.sin(yaw),math.cos(yaw)
    slope=(CENTER[1]-hor)/focal
    sideways=-(dx*c-dz*s)
    along=dx*s+dz*c
    d=along+height*slope
    return (CENTER[0]+focal*math.hypot(1,slope)*sideways/d,
            CENTER[1]+focal*(height-along*slope)/d)

def backproject(k,pixel,offset):
    x,z,yaw,height,focal,hor=k
    s,c=math.sin(yaw),math.cos(yaw)
    h=height-offset
    slope=(CENTER[1]-hor)/focal
    a=(pixel[0]-CENTER[0])/focal
    b=(pixel[1]-CENTER[1])/focal
    along=h*(1-b*slope)/(b+slope)
    sideways=a*(along+h*slope)/math.hypot(1,slope)
    return (x-sideways*c+along*s,z+sideways*s+along*c)

def solve(a):
    # Small pivoted 6 x 6 system with last column RHS.
    for j in range(len(a)):
        i=max(range(j,len(a)),key=lambda i:abs(a[i][j]))
        a[j],a[i]=a[i],a[j]
        a[j]=[v/a[j][j] for v in a[j]]
        for k,r in enumerate(a):
            if k!=j:
                a[k]=[v-r[j]*t for v,t in zip(r,a[j])]
    return [r[-1] for r in a]

def register(shape):
    # Pinhole camera; image centre fixed and roll assumed zero.
    # Mild priors on height above roof + image horizon to reduce ambiguity.
    def errors(k):
        out=[a-b for xy,p in zip(shape,ROOF) for a,b in zip(project(k,xy),p)]
        return out+[(k[3]-40)*1.8,(k[5]-144)*1.3]
    k=[72,-131,-.60,40,625,144]
    for _ in range(25):
        e=errors(k)
        jac=[]
        for i in range(len(k)):
            t=k.copy();inc=1e-6*max(1,abs(t[i]));t[i]+=inc
            jac.append([(a-b)/inc for a,b in zip(errors(t),e)])
        def dot(a,b):
            return sum(x*y for x,y in zip(a,b))
        delta=solve([[dot(a,b) for b in jac]+[-dot(a,e)] for a in jac])
        k=[x+y for x,y in zip(k,delta)]
        if math.hypot(*delta)<1e-5:
            break
    return k

def main():
    if len(sys.argv)>1:
        assert hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()==CHECKSUM
    raw=(Path(__file__).resolve().parents[1]/'pripyat-map.js').read_text(encoding='utf-8')
    data=json.loads(raw.split('window.PRIPYAT_MAP=')[1].strip().rstrip(';'))
    outline=next(a['points'] for a in data['buildings'] if a['id']=='w84141649')
    assert len(outline)==6
    frame=cmath.exp(.5939j)
    rel=[(complex(*xy)+complex(586.06,444.24))*frame for xy in outline]
    shape=[(p.real,p.imag) for p in rel]
    k=register(shape)
    errors=[math.dist(project(k,xy),pixel) for xy,pixel in zip(shape,ROOF)]
    rms=math.sqrt(sum(e*e for e in errors)/len(errors))
    print('outline lengths (m):', [round(abs(a-b),3) for a,b in zip(rel,rel[1:]+rel[:1])])
    print(f'five parapet controls: RMS {rms:.2f} px; max {max(errors):.2f} px')
    print('fitted camera x,z,yaw,height,focal,horizon:',[round(v,3) for v in k])
    print('model-world camera:',complex(k[0],k[1])/frame-complex(586.06,444.24))
    # Local frame per map edge with positive depth pointing outdoors.
    def face(i,pixel,h):
        q=complex(*backproject(k,pixel,h))
        u=(rel[(i+1)%len(rel)]-rel[i])
        v=(q-rel[i])*abs(u)/u
        return (round(v.real,2),round(v.imag,2))
    print('upper volume on face 0, assuming 4.0 m above roof:',[face(0,p,4) for p in UPPER])
    print('upper windows on face 3, assuming 3.4 m below roof:',[face(3,p,-3.4) for p in SASH])
    assert rms<4 and max(errors)<6
if __name__=='__main__':
    main()
