"""Reproduce the two horizontal perspective fits. Python 3, no dependencies.

Coordinates are in the full 3572 x 1498 album scan, PastVu 1424350.
Optional argument: that scan, for a hash check. It is not redistributed.
"""
import hashlib
import json
from math import dist, hypot, sqrt
from pathlib import Path
import sys

DIGEST = '45aaee831b5cf08fa2a0d16a483075decad04c3f8897a9fc37e9f966f3107087'
if len(sys.argv)>1:
    assert hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()==DIGEST

root=Path(__file__).resolve().parents[1]
src=(root/'pripyat-map.js').read_text(encoding='utf-8')
city=json.loads(src.split('window.PRIPYAT_MAP=')[1].strip().rstrip(';'))
way=next(a for a in city['buildings'] if a['id']=='w279247051')
p=way['points']
lengths=[dist(a,b) for a,b in zip(p,p[1:]+p[:1])]
print('Mapped sides:',', '.join('%.3f' % a for a in lengths))
# The scan has a vertical fold. Only the two leftmost south ribs can be
# picked on the left page. The second intermediate rib cannot be measured.
sx=[1521,1660,None,1848,1958,2067,2169,2266,2359,2442,2521,2599,2670]
wx=[1510,1450,1394,1348,1306,1267,1234,1202,1175,1151,1126,1105]

def least_squares(rows,values):
    # These are 2x2 or 3x3 systems for a given vanishing-rate parameter.
    cols=list(zip(*rows))
    normal=[[sum(i*j for i,j in zip(c,d)) for d in cols+[values]] for c in cols]
    for k in range(len(cols)):
        pivot=max(range(k,len(cols)),key=lambda i:abs(normal[i][k]))
        normal[k],normal[pivot]=normal[pivot],normal[k]
        lead=normal[k][k]
        normal[k]=[v/lead for v in normal[k]]
        for j in range(len(cols)):
            if j==k:continue
            normal[j]=[x-normal[j][k]*y for x,y in zip(normal[j],normal[k])]
    return [r[-1] for r in normal]

def fit(xs,length,split=False):
    picked=[(i,x) for i,x in enumerate(xs) if x is not None]
    def trial(k):
        rows=[[1.,j/(1+k*j)]+([-int(j>=3)] if split else []) for j,x in picked]
        obs=[x for j,x in picked]
        coeff=least_squares(rows,obs)
        errors=[sum(a*b for a,b in zip(r,coeff))-x for r,x in zip(rows,obs)]
        return sqrt(sum(e*e for e in errors)/len(obs)),max(map(abs,errors)),coeff
    left,right=0.,.20
    for _ in range(84):
        a,b=(2*left+right)/3,(left+2*right)/3
        if trial(a)[0]<trial(b)[0]:right=b
        else:left=a
    k=(left+right)/2
    rms,mx,coeff=trial(k)
    x0,slope=coeff[:2];step=length/(len(xs)-1)
    print('Pitch %.3f m; x0 %.2f; slope %.3f; k %.6f; gutter %.2f px; '
          'n=%d; rms %.2f px; max %.2f px'%
          (step,x0,slope,k,coeff[2] if split else 0.,len(picked),rms,mx))
    return slope/step,k/step

print('Long facade, from P0 toward P1:')
a,c=fit(sx,lengths[0],True)
print('Door facade, from P0 toward P3:')
b,d=fit(wx,lengths[3])
# Local height estimate: assume square image pixels, level camera and
# perpendicular facades. The horizontal sensor axis is perpendicular to
# the (c,d) perspective gradient. This is not a camera calibration.
px=(d*a-c*b)/hypot(c,d)
print('Conditional scale at the corner: %.2f px/m' % px)
for name,y in [('sill',984),('transom',784),('upper rail',712),
               ('lower roof edge',674),('high fin',611)]:
    print(name,'%.3f m' % ((1009-y)/px))
