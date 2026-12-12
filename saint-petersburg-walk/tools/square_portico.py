"""Estimate the return of the Admiralty corner. Source photos and pixel
measurements: E. Borisova, CC BY-SA 4.0, see SQUARE-SIGHTLINES.md.
The three photos (3072x2304) are sampled at half size. Listed rectangles
start at crop origins below. Controls have not been corrected for distortion.
"""
from math import cos, sin
import numpy as np
from scipy.optimize import least_squares

# Crop origins, three ground corners (partly hidden by hedges/roadside
# furniture), solid podium edge, attic coping, 11 shaft bases and 11 capitals.
views = [
    ((240,485),
     [(217,326),(277,323),(517,319)],
     [(217,262),(276,254),(517,255)],
     [(221,84),(276,53),(503,63)],
     [(225,248),(235,247),(245,245),(256,244),(269,243),(282,242),
      (328,242),(373,242),(416,242),(457,242),(498,242)],
     [(225,137),(235,133),(245,128),(256,125),(269,120),(282,116),
      (328,117),(372,118),(413,119),(456,120),(497,121)]),
    ((420,325),
     [(115,461),(284,466),(600,459)],
     [(115,375),(284,361),(600,367)],
     [(123,115),(281,45),(580,90)],
     [(134,355),(160,351),(189,349),(221,345),(255,342),(292,339),
      (353,340),(416,341),(470,343),(523,345),(572,346)],
     [(134,194),(160,185),(190,176),(222,164),(255,156),(292,145),
      (353,151),(410,156),(466,163),(518,169),(570,175)]),
    ((0,256),
     [(60,554),(323,557),(681,548)],
     [(60,438),(323,419),(681,435)],
     [(79,103),(327,11),(660,106)],
     [(89,414),(130,409),(172,404),(216,400),(269,396),(326,390),
      (404,394),(473,399),(538,404),(593,407),(647,412)],
     [(94,207),(134,194),(177,180),(224,166),(275,153),(331,137),
      (402,153),(469,166),(533,181),(589,194),(643,207)]),
]

# The 16.19 m chord is fixed by the plan between westerly and corner arrises.
# The return depth, plinth and order are solved, not prescribed by the map.
def controls(params):
    depth, inset, podium, base, capital, coping = params
    result=[]
    for y in [0,podium,coping]:
        result.extend([(-16.19,y,0),(0,y,0),(0,y,-depth)])
    for y in [base,capital]:
        result.extend((x,y,-inset) for x in np.linspace(-16.19+inset,-inset,6))
        result.extend((-inset,y,z) for z in np.linspace(-inset,-depth+inset,6)[1:])
    return np.array(result)


def project(points,camera):
    x,z,y,yaw,tilt,roll,f=camera
    u,v,w=(points-[x,y,z]).T
    X=cos(yaw)*u-sin(yaw)*w
    F=-sin(yaw)*u-cos(yaw)*w
    Y=cos(tilt)*v-sin(tilt)*F
    D=cos(tilt)*F+sin(tilt)*v
    return np.stack((768+f*(cos(roll)*X-sin(roll)*Y)/D,
                     576-f*(cos(roll)*Y+sin(roll)*X)/D),axis=-1)


def residuals(p,views,priors=True):
    points=controls(p[:6])
    errors=[]
    for i,(origin,*rows) in enumerate(views):
        c=p[6+7*i:13+7*i]
        r=project(points,c)-np.vstack(rows)-origin
        if priors:
            r[:3]*=.48 # hidden base
            r[6:9]*=.63 # coping offset
            errors.extend([(c[2]-1.69)/.22, (c[6]-1410)/130])
        errors.extend(r.flatten())
    return np.array(errors)


def estimate(chosen=views, cameras=False):
    p=[16,.85,4.2,4.8,13.8,18.3]
    for i in range(len(chosen)):
        p.extend([51,53,1.69,.75,.22,0,1410])
    sol=least_squares(residuals,p,args=(chosen,),loss='soft_l1',f_scale=3.)
    rms=np.sqrt(np.mean(residuals(sol.x,chosen,False)**2))
    print('geometry:',sol.x[:6].round(3),'RMS px:',round(rms,3))
    if not cameras:
        return
    for i in range(len(chosen)):
        c=sol.x[6+7*i:13+7*i]
        print('camera x,z,y,yaw,tilt,roll,f:',c.round(3))


if __name__=='__main__':
    print('depth, inset, podium, base, capital, coping (m)')
    estimate(cameras=True)
    print('Omitting one view at a time:')
    for i in range(len(views)):
        estimate(views[:i]+views[i+1:])
