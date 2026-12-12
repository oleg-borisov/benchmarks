#!/usr/bin/env python3
"""Build material UV strips for three-dimensional bays. No runtime network.
Usage: python tools/civic_surfaces.py Hotel_Polissya.JPG "Chernobyl_Exclusion_Zone_(2015)_61.JPG"
The latter also accepts the existing 1250 × 833 JPEG study used for calibration.
"""
import argparse
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'textures' / 'civic-centre.js'
NOTICE = """/* Material maps only. Perspective correction, masking, crops, UV packing, WebP.
polissya-slab: © Taras r 2013, exposure/perspective revision Hebrides 2023.
Hotel Polissya.JPG https://commons.wikimedia.org/wiki/File:Hotel_Polissya.JPG
Derivative under CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/
energetik-band, energetik-lintel: © Alexander Blecher, blecher.info 2015.
Chernobyl Exclusion Zone (2015) 61.JPG
https://commons.wikimedia.org/wiki/File:Chernobyl_Exclusion_Zone_(2015)_61.JPG
Derivatives under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
See tools/CIVIC.md for registration, sources and limitations. */
"""


def rectify(src, quad, width, height):
    # Backward homography: screen coordinates at four masonry intersections.
    system, values = [], []
    for (x,y),(u,v) in zip([(0,0),(width,0),(width,height),(0,height)],quad):
        system.extend([(x,y,1,0,0,0,-u*x,-u*y),(0,0,0,x,y,1,-v*x,-v*y)])
        values.extend((u,v))
    m = np.linalg.solve(system,values)
    return src.transform((width,height),Image.Transform.PERSPECTIVE,m,Image.Resampling.BICUBIC)


def hotel_strip(source):
    if sha256(source.read_bytes()).hexdigest() != 'a6919b651dda19520d1afbb841329d71a83fcc34ee36d008ec1ed7360dc7acd4':
        raise ValueError('Use the 2939 × 1890 revision of Hotel_Polissya.JPG, 20 Jan 2023.')
    hotel = Image.open(source).convert('RGB')
    # The 12 unobscured front bays east of the stair wall. Measure individual
    # joints after rectification, rather than flattening the entire photograph.
    panel = rectify(hotel, [(494,1450),(2054,1358),(2054,1650),(494,1680)],1536,244)
    bounds = [5,139,277,411,546,679,810,936,1061,1183,1302,1419,1530]
    holes = [
        [(23,15,116,94),(163,15,255,94),(300,16,389,93),(434,16,524,93),
         (568,16,658,92),(698,16,785,91),(828,16,914,91),(954,16,1040,90),
         (1078,14,1162,89),(1201,14,1284,87),(1322,13,1404,86),(1439,12,1522,85)],
        [None,(160,141,255,219),(300,139,391,217),(434,137,524,215),
         (567,137,658,214),(698,135,786,213),(828,134,915,212),(953,134,1041,211),
         (1078,132,1163,211),(1201,130,1284,208),None,None]
    ]
    # The masked rectangles are *not* photographic windows. Only the jambs,
    # lintels and sills are retained. The renderer cuts openings in real geometry.
    result = Image.new('RGB',(1536,244),(186,178,162))
    for j,row in enumerate(holes):
        for i in range(12):
            # Lower bays 0,10,11 are obscured by trees; borrow visible stone.
            k = i if row[i] else {0:7,10:3,11:8}[i]
            l,t,r,b = row[k]
            x0,x1 = bounds[k], bounds[k+1]
            y0,y1 = (5,116) if j==0 else (116,244)
            for box,uv in [
                ((x0,y0,l-2,y1),(0,0,25,122)), ((r+2,y0,x1,y1),(103,0,128,122)),
                ((l-2,y0,r+2,t-2),(24,0,104,27)), ((l-2,b+2,r+2,y1),(24,95,104,122))]:
                a,c,d,e = uv
                sample = panel.crop(box).resize((d-a,e-c),Image.Resampling.LANCZOS)
                result.paste(sample,(i*128+a,j*122+c))
    return result


def palace_strips(source):
    theatre = Image.open(source).convert('RGB')
    if theatre.size==(5184,3456):
        # Match the previous field study exactly. Preserve the provenance of its
        # modest texel density rather than inventing missing details by upscaling.
        theatre.thumbnail((1250,850))
        preview = BytesIO()
        theatre.save(preview,format='JPEG')
        preview.seek(0)
        theatre = Image.open(preview).convert('RGB')
    if theatre.size!=(1250,833):
        raise ValueError('Expected Alexander Blecher 2015 #61 at 5184x3456 or 1250x833.')
    band = rectify(theatre, [(227,562),(1249,416),(1249,492),(227,600)],866,52)
    header = rectify(theatre, [(263,314),(1028,21),(1028,137),(263,372)],768,76)
    # The top of each projecting blade is separate geometry, not painted.
    for left,right in [(77,94),(171,191),(257,277),(345,363),(425,447),
                       (506,528),(583,607),(655,687),(735,760)]:
        header.paste(header.crop((left-26,42,left-26+right-left,76)),(left,42))
    return band,header


def save(name,im,output):
    data = BytesIO()
    im.save(data,format='WEBP',method=6,quality=95)
    output[name] = 'data:image/webp;base64,'+base64.b64encode(data.getvalue()).decode('ascii')
    print(name, im.size, len(data.getvalue()),sha256(data.getvalue()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('hotel', type=Path)
    parser.add_argument('energetik', type=Path)
    args = parser.parse_args()
    images = {}
    save('polissya-slab',hotel_strip(args.hotel),images)
    band,head = palace_strips(args.energetik)
    save('energetik-band',band,images)
    save('energetik-lintel',head,images)
    payload = NOTICE+'Object.assign(window.ZONE_IMAGES ||= {}, '+json.dumps(images)+');\n'
    if len(payload.encode())>480000:
        raise ValueError('Asset exceeds the embedded script size limit')
    OUT.write_bytes(payload.encode())
