#!/usr/bin/env python3
"""Public Copernicus GLO-30 DSM -> compact Pripyat terrain change.
DSM includes roofs/crowns. Smoothing and a low local percentile estimate
a terrain surface, not a bare-earth height survey. See TERRAIN.md.
"""
import base64, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, percentile_filter
src=Image.open(sys.argv[1])
origin=[51.4061,30.0574]; M=111195
xscale=2400/(M*np.cos(np.deg2rad(origin[0]))); zscale=3600/M
u0=(origin[1]-30)*2400-.5;v0=(52-origin[0])*3600-.5
n=80;i,j=round(u0),round(v0)
a=np.asarray(src.crop((i-n,j-n,i+n+1,j+n+1))).astype(float)
f=gaussian_filter(percentile_filter(a,28,size=3),1.9)
def bilinear(x,z):
 u=u0+x*xscale-(i-n);v=v0+z*zscale-(j-n)
 i0=np.floor(u).astype(int);j0=np.floor(v).astype(int)
 dx=u-i0;dz=v-j0
 return f[j0,i0]*(1-dx)*(1-dz)+f[j0,i0+1]*dx*(1-dz)+f[j0+1,i0]*(1-dx)*dz+f[j0+1,i0+1]*dx*dz
spacing=24; radius=1536
axis=np.arange(-radius,radius+1,spacing)
x,z=np.meshgrid(axis,axis)
h=bilinear(x,z)
datum=float(bilinear(0,0))
# Keep facilities with walkable floors/bridges level by deriving a smooth pad
# from the same coarse model. The level is from its center, not guessed per
# facade. Broad, documented public sites only. Other locations are unchanged.
sites=[(-552,-98,50,45),(-204,-701,53,43),(-156,-479,59,86),
       (-115,-215,64,69),(-33,-56,121,96),(92,59,40,52)]
for a,b,rx,rz in sites:
 d=np.sqrt(((x-a)/rx)**2+((z-b)/rz)**2)
 t=np.clip((1.68-d)/.63,0,1);t=t*t*(3-2*t)
 h=(1-t)*h+t*float(bilinear(a,b))
# The terminal and cafe sit on the same modeled embankment landing. Use the
# cafe datum from the previous estimate. Rectangular attenuation is oblique to
# the waterfront, so it avoids leveling the open-water center of the oxbow.
a,b=509,-221
theta=.321
u=(x-a)*np.cos(theta)+(z-b)*np.sin(theta)
v=-(x-a)*np.sin(theta)+(z-b)*np.cos(theta)
d=np.maximum(abs(u)/59,abs(v)/29)
t=np.clip((1.66-d)/.625,0,1);t=t*t*(3-2*t)
# Do not pull broad low river pixels up into the embankment.
dry=np.clip((bilinear(x,z)-106.0)/1.4,0,1)
h=(1-t*dry)*h+t*dry*float(bilinear(534,-216))
# w84141949. Local origin is the NW station canopy; x follows the facade.
# Include the support of the bilinear interpolation kernel. A sample affects
# the landing iff its 2*spacing square overlaps that rotated rectangle.
# The same footprint works for flat and survey; there is no walk-time warp.
theta=-.9864864151732025
c,s=np.cos(theta),np.sin(theta)
cx,cz=603.23+c*19.2-s*5.25,540.25-s*19.2-c*5.25
u,v=x-cx,z-cz
rx,rz=21.5,13.5
kernel=spacing*(abs(c)+abs(s))
d=np.maximum.reduce([abs(c*u-s*v)-rx-kernel,abs(s*u+c*v)-rz-kernel,
                     abs(u)-rx*abs(c)-rz*abs(s)-spacing,
                     abs(v)-rz*abs(c)-rx*abs(s)-spacing])
t=np.clip(1-d/36,0,1);t=t*t*(3-2*t)
h=(1-t)*h+t*float(bilinear(cx,cz))
# w84141584 Olimpiia: both ends of the open cafe share a level floor.
# Keep the nearby amusement park core and the shore untouched.
theta=.6621448092701101
c,s=np.cos(theta),np.sin(theta)
cx,cz=-180.5+c*23.4-s*13,-293.97-s*23.4-c*13
u,v=x-cx,z-cz
rx,rz=24.6,14.7
kernel=spacing*(abs(c)+abs(s))
d=np.maximum.reduce([abs(c*u-s*v)-rx-kernel,abs(s*u+c*v)-rz-kernel,
                     abs(u)-rx*abs(c)-rz*abs(s)-spacing,
                     abs(v)-rz*abs(c)-rx*abs(s)-spacing])
t=np.clip(1-d/26,0,1);t=t*t*(3-2*t)
park=np.hypot((x+115)/64,(z+215)/69)
t*=np.clip((park-1.05)/.09,0,1)
h=(1-t)*h+t*float(bilinear(cx,cz))
enc=np.round((h-datum)*100).astype('<i2').tobytes()
d={'radius':radius,'step':spacing,'size':len(axis),'datum':round(datum,3),'samples':base64.b64encode(enc).decode()}
p=Path(__file__).resolve().parents[1]/'elevation-grid.js'
p.write_text('// Copernicus DEM GLO-30, terrain estimate, attribution in TERRAIN.md.\nwindow.ZONE_ELEVATION='+json.dumps(d,separators=(',',':'))+';\n')
print(datum,float(h.min()),float(h.max()),len(enc))
