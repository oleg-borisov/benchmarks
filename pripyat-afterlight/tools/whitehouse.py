"""Reproject a single identified photographic facade, offline.

Input: unmodified Commons JPEG. Output: two small, script-loadable WebP atlases.
No generated imagery, individual houses or original photos are downloaded here.
Run: python tools/whitehouse.py path/to/source-2018.jpg [--preview path]
"""
from pathlib import Path
from io import BytesIO
from hashlib import sha256
import argparse
import base64
import json

import numpy as np
from PIL import Image, ImageDraw

SHA = "f2aa9faee5862ae06c21273e1d8232222f4edaa982e7f8265fa9bb479fa9bb24"
SRC = "https://commons.wikimedia.org/wiki/File:Pripyat_appartment_complex_exterior_with_balconies_2018.jpg"
COPY = ("/* Textures & photographic crops: Joël van der Loo, 2018. " +
        "CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/\n" +
        SRC + "\nPerspective correction, masks, crops, atlas + WebP. See tools/WHITEHOUSE.md. */\n")
TARGET = Path(__file__).resolve().parents[1] / "textures"
# Normalized to the 1637 × 1090 reference preview, not to an arbitrary screen.
PANEL = [(774,333),(1405,458),(1464,1007),(834,975)]
HOLES = [
    [(195,348,416,536),(568,350,713,541),(893,349,1038,541),(1199,350,1427,542)],
    [(195,690,412,886),(569,692,725,884),(893,695,1040,886),(1205,694,1433,891)],
    [(191,1036,419,1236),(573,1037,724,1246),(900,1043,1044,1247),(1210,1049,1444,1254)],
    [(193,1395,419,1597),(577,1396,733,1605),(903,1407,1054,1613),(1220,1417,1450,1625)],
]
VENTS = [(265,152,363,233),(1256,150,1363,235)]
# Separately painted parapet fronts. The ledges and handrails stay 3-D.
# Key is zero-based bay and floor; at the top the floor index is 8.
CUTS = [
    ("1:8", [(191,307),(499,360),(501,408),(193,359)]),
    ("1:7", [(205,485),(513,531),(515,579),(207,534)]),
    ("1:6", [(211,664),(521,701),(524,753),(214,717)]),
    ("1:5", [(219,846),(532,876),(534,927),(222,897)]),
    ("2:8", [(563,384),(781,418),(782,463),(565,425)]),
    ("2:7", [(574,541),(791,572),(797,620),(578,587)]),
    ("2:6", [(584,708),(805,737),(809,782),(588,757)]),
    ("7:8", [(1416,534),(1580,559),(1583,599),(1420,574)]),
    ("crown", [(232,72),(433,113),(438,238),(236,198)]),
]

def rectify(src, quad, width, height, extend=0, below=0):
    # Solve the eight free coefficients of a planar homography. PIL expects
    # the backward map from destination pixel centres to the input sample.
    system, values = [], []
    for (x,y),(u,v) in zip([(0,0),(1,0),(1,1),(0,1)],quad):
        system.extend([(x,y,1,0,0,0,-u*x,-u*y),(0,0,0,x,y,1,-v*x,-v*y)])
        values.extend((u,v))
    m = np.r_[np.linalg.solve(system,values),1].reshape(3,3)
    m = np.diag([src.width/1637,src.height/1090,1]) @ m @ np.array(
        [[1/width,0,0],[0,1/height,-extend/height],[0,0,1]])
    m /= m[2,2]
    return src.transform((width,height+extend+below),Image.Transform.PERSPECTIVE,
                         m.ravel()[:8],Image.Resampling.BICUBIC)

def save(atlas, tag, layout, quality, preview):
    name = "whitehouse-" + tag
    buf = BytesIO()
    atlas.save(buf,format="WEBP",quality=quality,method=6,exact=False)
    enc = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    data = COPY + "Object.assign(window.WHITEHOUSE_UV ||= {}, " + json.dumps({tag:layout},separators=(",",":")) + ");\n"
    data += "Object.assign(window.ZONE_IMAGES ||= {}, " + json.dumps({name:enc}) + ");\n"
    payload = data.encode("utf-8")
    if len(payload) > 550000:
        raise ValueError(f"{name}: {len(payload)} exceeds script size budget")
    (TARGET / (name + ".js")).write_bytes(payload)
    if preview:
        preview.mkdir(parents=True,exist_ok=True)
        atlas.save(preview / (name+".png"))
    print(name, len(payload), "bytes", sha256(payload).hexdigest())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--preview",type=Path)
    args = parser.parse_args()
    if sha256(args.source.read_bytes()).hexdigest() != SHA:
        raise ValueError("A different photo or crop will not match the calibration")
    src = Image.open(args.source).convert("RGB")
    panel = rectify(src,PANEL,1600,1400,320,192)
    mask = Image.new("L", panel.size, 255)
    draw = ImageDraw.Draw(mask)
    # No photographic windows or skyline. A real foreground street lamp and a
    # tree shadow are also excluded. The building substrate remains underneath.
    draw.rectangle((0,0,1599,53),fill=0)
    # Two partial lintels in the next row end at the lower image edge.
    lintels = [(197,1755,422,1959),(582,1766,738,1970)]
    draw.rectangle((800,1717,1599,1911),fill=0)
    for l,t,r,b in [*VENTS,*lintels,*[rect for row in HOLES for rect in row]]:
        draw.rectangle((l+2,t+2,r-2,b-2),fill=0)
    draw.polygon([(0,1530),(57,1505),(136,1384),(229,1220),(321,1062),
                  (365,1022),(452,990),(520,959),(579,962),(593,1024),
                  (547,1062),(438,1074),(390,1070),(308,1242),(182,1426),
                  (157,1549),(171,1911),(71,1911),(63,1654),(63,1597),(0,1607)],fill=0)
    draw.polygon([(1458,1716),(1496,1570),(1526,1476),(1599,1450),(1599,1719)],fill=0)
    panel.putalpha(mask)
    save(panel,"panel",dict(size=panel.size,holes=HOLES,vents=VENTS,
         lintels=lintels,columns=[8,490,800,1120,1592],rows=[320,660,1010,1360,1716]),82,args.preview)
    # Extend edge texels into a four-pixel guard band to avoid atlas bleeding.
    atlas = Image.new("RGB",(3*488,3*186+112))
    cells = {}
    for i,(tag,quad) in enumerate(CUTS):
        x,y = i%3*488, i//3*186
        raw = rectify(src,quad,480,178)
        guarded = np.pad(np.asarray(raw),[(4,4),(4,4),(0,0)],mode="edge")
        atlas.paste(Image.fromarray(guarded),(x,y))
        cells[tag] = [x+5,y+5,x+483,y+181]
    # The upper ends of two balcony piers have distinct patches of spall.
    # Rotate these strips 90° for packing, restore orientation in the UVs.
    piers = []
    for i,quad in enumerate([[(169,254),(182,257),(214,900),(197,898)],
                             [(504,263),(526,268),(567,921),(546,918)]]):
        strip = rectify(src,quad,48,1456).transpose(Image.Transpose.ROTATE_90)
        y = 558+i*56
        atlas.paste(Image.fromarray(np.pad(np.asarray(strip),
                     [(4,4),(4,4),(0,0)],mode="edge")),(0,y))
        piers.append([5,y+5,1459,y+51])
    save(atlas,"rails",dict(size=atlas.size,cells=cells,piers=piers),92,args.preview)

if __name__ == "__main__":
    main()
