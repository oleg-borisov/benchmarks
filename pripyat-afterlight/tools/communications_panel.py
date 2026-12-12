#!/usr/bin/env python3
"""Bake sampled enamel colours only; not a photograph or a billboard at runtime.
python tools/communications_panel.py 'An_overview_of_Pripyat_(02710149).jpg'
"""
from pathlib import Path
from hashlib import sha256
import sys
import base64

import numpy as np
from PIL import Image,ImageDraw

SHA='e94b2a799319069e5668a4c46190d49030fba35ddb21224127e5e7610e363de9'
DST=Path(__file__).resolve().parents[1]/'objects'/'communications-medallion.js'
LICENSE="""/* Tile colour samples for the south gable of Pripyat's Municipal Communications Hub.
© IAEA Imagebank, Photo Credit: Dana Sacchetti/IAEA. 10 October 2010.
An overview of Pripyat (02710149)
https://commons.wikimedia.org/wiki/File:An_overview_of_Pripyat_(02710149).jpg
https://www.flickr.com/photos/iaea_imagebank/5394624833/
Perspective rectification, polygon mask, shadow neutralisation, quantisation to an RGB grid.
Derived colour data CC BY-SA 2.0 https://creativecommons.org/licenses/by-sa/2.0/
The medium, modern tessera grid and missing details are an interpretation. */
"""
# Perspective registration on the gable wall, not on the adjacent long face.
CORNERS=[(1584.375,2425.5),(1931,2329.625),(1948.2083,2676.25),(1602.8125,2753.6875)]
OUTLINE=[(81,50),(101,44),(114,45),(117,57),(125,57),(127,42),(143,43),(145,56),
 (154,58),(160,57),(176,67),(171,78),(178,82),(183,81),(190,108),(181,112),(187,117),
 (185,140),(179,143),(177,152),(188,158),(180,168),(187,179),(168,198),(157,196),
 (150,204),(135,214),(128,199),(118,202),(117,224),(96,223),(94,207),(85,203),
 (79,212),(57,201),(53,192),(63,182),(49,183),(42,169),(52,164),(40,141),(53,134),
 (53,130),(37,129),(40,106),(56,106),(65,102),(59,92),(50,78),(69,60),(79,72),
 (86,69)]


def bake(src):
    if sha256(src.read_bytes()).hexdigest()!=SHA:
        raise ValueError('The corner coordinates need the original 5616 × 3744 file.')
    rows,values=[],[]
    for (x,y),(a,b) in zip([(0,0),(370,0),(370,336),(0,336)],CORNERS):
        rows.extend([[x,y,1,0,0,0,-a*x,-a*y],[0,0,0,x,y,1,-b*x,-b*y]])
        values.extend([a,b])
    mat=np.linalg.solve(rows,values)
    view=Image.open(src).convert('RGB').transform((370,336),Image.Transform.PERSPECTIVE,
                                                mat,Image.Resampling.BICUBIC)
    alpha=Image.new('L',view.size,0)
    ImageDraw.Draw(alpha).polygon(OUTLINE,fill=255)
    # Estimate the original warm sunlight from the pale facing to the right;
    # remove most of the blue cast of the shaded gable before runtime lighting.
    bounds=(33,38,193,230)
    tile=np.float32(view.crop(bounds).resize((80,96),Image.Resampling.LANCZOS))
    tile=(tile-13)*np.array([2.31,2.44,2.48])+18
    rgb=np.uint8(np.clip(tile,1,255))
    rgb[np.array(alpha.crop(bounds).resize((80,96),Image.Resampling.BOX))<128]=0
    return rgb


if __name__=='__main__':
    samples=bake(Path(sys.argv[1]))
    data=base64.b64encode(samples.tobytes()).decode('ascii')
    DST.write_bytes((LICENSE+"window.COMMUNICATIONS_RGB='"+data+"';\n").encode())
    print(DST.name, DST.stat().st_size, 'bytes;',np.sum(samples[:,:,0]>0),'enamel samples')
