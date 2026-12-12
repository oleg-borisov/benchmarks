"""Calibrate hand-labelled control points on four photographs of the chariot.

Research only, not loaded by the app. No image download. Scaled, not surveyed.
Photo credits, crop sizes, SHA-256 and CC BY-SA 4.0: see STAFF-CHARIOT.md.
Each row is name | xyz initial guess in m | four (x,y) pixels, -1 if hidden.
N = nose, E = eye, C = harness, K = raised knee, H = hoof. Positive z faces
the square. The origin is at the centre of the pedestal lip at end height.
"""

from scipy.optimize import least_squares
import numpy as np
# left to right in camera 32; y from top.
# approx 3D then image coordinates on downscaled versions 32 31 33 59
pts="""LT -7.73 3.74 -1 31 269 17 367 31 579 83 293
RT 7.73 3.74 -1 1045 276 1044 308 -1 -1 977 320
LH -6.72 3.03 -.56 108 311 101 407 129 623 151 334
RH 6.72 3.03 -.56 966 301 980 330 964 481 908 332
LG -7.11 1.57 -.56 76 384 74 490 108 722 123 396
RG 7.11 1.57 -.56 1023 357 1034 403 1014 598 958 392
LI -5.21 3.19 -.34 204 294 206 382 235 575 228 312
RI 5.21 3.19 -.34 890 289 912 325 928 471 843 318
aN -5.24 3.6 -.24 203 277 199 364 226 555 235 301
bN -3.1 3.73 -.31 345 266 324 343 325 532 355 297
cN -1.6 3.83 -.24 431 265 410 335 405 520 441 295
dN 1.6 3.83 -.24 661 254 645 317 623 486 639 293
eN 3.1 3.73 -.31 737 263 727 313 708 469 707 295
fN 5.24 3.6 -.24 897 272 913 309 902 468 848 303
aE -4.7 3.89 -.69 228 269 232 348 272 531 256 289
bE -3.13 4.12 -.65 347 255 350 325 367 501 363 281
cE -1.44 4.15 -.67 449 250 442 315 452 487 454 280
dE 1.44 4.15 -.67 650 240 647 298 641 452 624 276
eE 3.13 4.12 -.65 741 251 746 292 751 445 710 284
fE 4.7 3.89 -.69 869 257 888 292 923 441 818 291
aC -4.68 2.67 -1.12 237 332 225 422 262 630 262 349
bC -3.1 2.73 -1.16 342 324 340 407 344 613 358 346
cC -1.48 2.73 -1.12 441 319 427 400 439 590 456 341
dC 1.48 2.73 -1.12 641 319 630 382 619 569 623 342
eC 3.1 2.73 -1.16 742 324 741 380 730 554 714 347
fC 4.68 2.67 -1.12 861 332 868 384 871 551 816 349
aK -4.29 1.77 -.27 254 389 238 481 252 715 282 399
bK -3.53 1.77 -.27 315 377 301 471 307 703 334 389
cK -1.11 1.77 -.27 467 367 435 455 428 679 470 389
dK 1.11 1.77 -.27 621 366 603 441 577 654 602 388
eK 3.53 1.77 -.27 777 376 772 441 751 629 746 398
fK 4.29 1.77 -.27 835 381 849 439 830 636 789 406
aH -4.35 1 -.28 252 428 236 534 264 778 281 442
bH -3.65 1 -.28 309 426 293 525 316 768 333 442
cH -1.19 1 -.28 465 416 439 505 437 733 471 439
dH 1.19 1 -.28 616 407 584 488 573 713 605 436
eH 3.65 1 -.28 781 416 774 483 760 689 745 441
fH 4.35 1 -.28 827 420 823 493 815 697 796 449
axe 0 2.42 -3.5 550 343 524 399 518 600 547 341
shield 0 3.33 -5.4 555 316 647 365 773 493 538 313
rim 0 4.08 -5.4 557 275 649 320 771 449 536 278
chin 0 6.45 -6.7 564 181 663 195 810 255 542 172
laurel 0 7.04 -6.7 566 147 662 158 804 209 543 143
wrist -1.19 5.89 -6.3 500 192 573 221 695 306 488 194
hand 1.08 7.49 -6.73 624 133 714 145 841 187 598 136
hole 1.08 7.89 -6.73 623 115 714 120 839 159 596 117
base 1.08 8.29 -6.73 628 92 718 92 838 121 601 93
tip 1.08 9.94 -6.73 639 35 724 22 823 37 612 46
wing 1.1 6.54 -7.26 623 180 743 186 917 230 591 168
wingtip 1.33 4.09 -7.9 624 281 768 322 961 416 588 278
PL -7.9 0 0 18 452 -1 -1 19 844 78 465
PM 0 .204 0 536 430 492 516 460 749 531 452
PR 7.9 0 0 1067 440 1050 503 1001 718 993 471"""
rows=[l.split() for l in pts.splitlines()]
names=[r[0] for r in rows]; a=np.array([r[1:] for r in rows],float)
initial=a[:,:3]
xy=a[:,3:].reshape(-1,4,2).transpose(1,0,2)
# azimuth, ground dist, tilt, roll, xoffset, yoffset, px focal
guess=np.array([[.045,55,.491,0,540,332,3778],[.37,63,.445,0,540,377,5190],[.75,111,.27,0,534,430,11815],[0,92,.29,0,540,369,4939]])
def proj(cam,p):
 az,dist,el,roll,cx,cy,f=cam
 x,y,z=p.T
 left=x*np.cos(az)-z*np.sin(az)
 far=dist-x*np.sin(az)-z*np.cos(az)
 v=y+26.46
 scale=f/(far*np.cos(el)+v*np.sin(el))
 top=scale*(v*np.cos(el)-far*np.sin(el))
 u=left*scale
 return np.array([cx+u*np.cos(roll)-top*np.sin(roll),cy-top*np.cos(roll)-u*np.sin(roll)]).T
def decode(par):return par[:28].reshape(4,7),par[28:].reshape(-1,3)
def residual(par):
 c,p=decode(par)
 res=np.array([proj(cam,p) for cam in c])-xy
 res[xy<0]=0
 reg=(c-guess)/[.17,25,.15,.04,240,240,975]
 reg2=(p-initial)/[.43,.67,1.34]
 reg2[:8,2]/=.4
 reg2[-3:]/=[.37,.075,.05]
 # Soft symmetry for the two guards only. No mirrored horse positions.
 sym=(p[:8:2]+p[1:8:2]*[1,-1,-1])/[.13,.14,.18]
 tip=p[names.index('tip')]
 extra=[(p[1,0]-p[0,0]-15.62)/.052,(tip[1]-9.94)/.05,(tip[2]+6.5)/.83]
 return np.concatenate([res.ravel()/4,reg.ravel(),reg2.ravel(),sym.ravel(),extra])
if __name__=='__main__':
 ans=least_squares(residual,np.concatenate([guess.ravel(),initial.ravel()]),loss='soft_l1',max_nfev=70)
 c,p=decode(ans.x)
 errs=np.linalg.norm(np.array([proj(cam,p) for cam in c])-xy,axis=-1)
 np.set_printoptions(precision=2,suppress=True)
 print(c)
 errs[xy[:,:,0]<0]=np.nan
 print(len(names),'points, observations:',np.isfinite(errs).sum())
 print('pixel residuals median/p90/max:',np.nanpercentile(errs,[50,90,100]))
 for n,v,e in zip(names,p,errs.T):print(n,v,e)
