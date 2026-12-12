"""Bake the ten relief fields in src/cast-profiles.js (Python 3, numpy, scipy, Pillow).

The hand-placed armatures below are in photo coordinates, not world coordinates.
At each armature, restore the largest masses before adding small carving ridges.
Single-image model, NOT measured depth.  See CASTS.md for credits and limitations.
"""
import base64
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import (binary_closing, binary_fill_holes, binary_opening,
                           gaussian_filter, label, map_coordinates)

ROOT = Path(__file__).resolve().parents[1]
OUT = {}
SCALE = 4  # supersampling during the bake only


def rectangle(size, left, top, right, bottom, taper=0):
    w, h = size
    return [(left/w, 1-bottom/h), (right/w, 1-bottom/h),
            ((right-taper)/w, 1-top/h), ((left+taper)/w, 1-top/h)]


class Cast:
    def __init__(self, name, cells, uv, trace_size, max_depth, back, distance):
        self.name = name
        self.n, self.m = cells
        self.cap, self.back, self.distance = max_depth, back, distance
        self.uv = uv
        # The grid is generated bottom up so u, v and the winding match Three.
        s, t = np.meshgrid(np.linspace(0, 1, self.n*SCALE+1),
                           np.linspace(0, 1, self.m*SCALE+1))
        if len(uv) == 3:
            sample = [(1-s-t/2)*a + (s-t/2)*b + t*c for a, b, c in zip(*uv)]
        else:
            sample = [((1-s)*a+s*b)*(1-t) + ((1-s)*d+s*c)*t for a, b, c, d in zip(*uv)]
        u, v = sample
        w, h = trace_size
        self.x, self.y = u*w, (1-v)*h
        folder = ROOT/'public'
        file = {'gate': 'florentine.webp', 'left': 'left.jpg', 'right': 'right.jpg'}.get(name)
        path = folder/'kazan'/file if file else folder/'assets/materials'/(name+'.webp')
        source = np.asarray(Image.open(path).convert('RGB'))
        h, w, _ = source.shape
        self.rgb = np.stack([map_coordinates(c, [(1-v)*(h-1), u*(w-1)], order=1, mode='nearest')
                             for c in source.transpose(2, 0, 1)]).astype(float)
        self.depth = np.zeros_like(u)
        self.mask = np.ones_like(u, dtype=bool)

    def form(self, x, y, rx, ry, depth, lean=0):
        """Tapered round volume; lean is the horizontal travel over one y-radius."""
        v = (self.y-y)/ry
        u = (self.x-x-lean*v)/rx
        depth = depth*np.maximum(0, 1-u*u-v*v)**.59
        self.depth = np.maximum(self.depth, depth)

    def block(self, x, y, w, h, depth, bevel=1.5):
        distance = np.minimum(w/2-np.abs(self.x-x), h/2-np.abs(self.y-y))
        self.depth = np.maximum(self.depth, depth*np.clip(.5+distance/bevel, 0, 1))

    def figures(self, heads, radius, depth):
        """Heads, shoulders, draped bodies and reclining groups, traced independently."""
        for x, y, lean, length in heads:
            r = min(radius, length*.29)
            self.form(x+lean*.54, y+length*.56, r*2.15, length*.58, depth*.69, lean*.55)
            self.form(x+lean*.26, y+length*.30, r*2.04, r*1.63, depth*.81, lean*.23)
            self.form(x, y, r, r*1.18, depth)

    def finish(self, fine):
        # Restrict the high-frequency cue to a small fraction of the relief.
        # Neither the gross volume nor the background is a greyscale extrusion.
        grey = np.mean(self.rgb, axis=0)
        detail = gaussian_filter(grey, .95)-gaussian_filter(grey, 4.7)
        strength = np.clip(self.depth/(self.cap*.23), .20, 1)
        self.depth += fine*np.clip(detail/23, -1, 1)*strength
        z = gaussian_filter(self.depth, SCALE*.43)[::SCALE, ::SCALE]
        mask = self.mask[::SCALE, ::SCALE]
        z = np.where(mask, np.clip(np.round(z*254/self.cap)+1, 1, 255), 0).astype('uint8')
        OUT[self.name] = dict(w=self.n, h=self.m, uv=self.uv, depth=self.cap,
                              back=self.back, distance=self.distance,
                              bytes=base64.b64encode(z.tobytes()).decode('ascii'))


def admiralty():
    c = Cast('admiralty-frieze', (240, 24), rectangle((1060, 168), 21, 40, 1039, 127),
             (1060, 168), .29, .16, 64)
    c.figures([(44,81,-7,44),(72,77,13,44),(91,77,-3,44),(117,58,8,47),
               (149,52,24,51),(171,45,34,32),(234,53,14,66),(253,61,1,57),
               (290,54,9,62),(303,66,8,48),(339,64,-4,52),(404,56,7,60),
               (478,48,-1,66),(501,47,9,68),(533,55,-8,55),(564,83,9,37),
               (589,64,5,50),(603,60,8,57),(622,61,8,54),(645,74,7,45),
               (667,90,25,32),(689,82,12,30),(734,83,3,33),(754,82,15,37),
               (774,87,9,31),(803,74,-2,40),(830,77,6,36),(850,80,5,34)],
              5.9, .234)
    for x, y, rx, ry in [(72,68,46,16),(176,72,48,18),(302,103,84,20),
                          (388,79,31,20),(610,75,31,24),(708,98,36,14),
                          (859,98,36,21),(980,95,54,19),(995,67,35,18)]:
        c.form(x,y,rx,ry,.119)
    c.finish(.047)
    # No yellow rectangle: retain the two white figures, wings and standards.
    c = Cast('admiralty-victory', (168, 60), rectangle((615, 410), 9, 139, 604, 353),
             (615, 410), .57, .091, 58)
    red, green, blue = c.rgb
    white = (red-blue < 43) & (green-blue < 34) & (red > 50)
    # Exclude the arch keystone below the knot.
    white &= (np.abs(c.x-307) > 61) | (c.y < 296)
    mask = binary_fill_holes(binary_closing(white, iterations=4))
    labels, _ = label(binary_opening(mask, iterations=2))
    sizes = np.bincount(labels.ravel())
    c.mask = (labels != 0) & (sizes[labels] > 170)
    for x,y,rx,ry,d,lean in [
            (129,187,51,43,.26,-15),(182,179,42,19,.23,6),(188,191,19,21,.51,-1),
            (164,221,31,32,.48,-15),(207,235,38,10,.46,20),(108,260,32,31,.46,-12),
            (68,283,20,40,.43,-39),(30,325,14,16,.47,-7),(58,229,48,20,.32,10),
            (164,274,19,37,.32,1),(307,239,60,35,.37,4),(276,207,25,59,.28,18),
            (344,205,20,55,.31,-14),(417,191,19,22,.50,-1),(441,226,28,33,.52,9),
            (400,223,13,27,.43,-23),(438,260,14,25,.51,-16),(485,185,44,41,.25,17),
            (541,207,32,28,.26,28),(500,262,35,34,.49,20),(555,300,17,40,.41,40),
            (585,329,10,14,.48,10),(555,254,36,17,.24,7)]:
        c.form(x,y,rx,ry,d,lean)
    c.depth = np.where(c.mask, np.maximum(.086,c.depth), 0)
    c.finish(.061)


def kazansky():
    # Coordinates are from each 1280x183 original, including its carved stone border.
    groups = {
        'left': [(115,46,-15,94),(137,44,-4,90),(102,87,33,46),(198,41,12,81),
                 (237,52,24,79),(254,91,-37,55),(328,46,-8,93),(350,43,3,84),
                 (372,41,9,88),(373,94,5,48),(430,47,8,81),(454,43,-5,89),
                 (468,80,0,66),(554,37,-3,99),(588,29,-5,105),(655,56,-4,87),
                 (696,62,18,70),(726,42,-5,75),(762,40,-10,79),(775,67,18,80),
                 (840,32,-13,110),(867,33,2,73),(878,82,1,60),(915,52,12,96),
                 (1035,46,-7,94),(1064,40,5,105),(1082,44,1,79),(1134,44,-11,102),
                 (1182,40,3,87),(1205,43,1,103),(1179,95,12,44)],
        'right': [(52,57,15,73),(82,56,12,76),(160,40,-20,98),(202,36,-8,99),
                  (225,61,17,75),(277,43,-6,80),(322,91,-22,46),(358,28,-15,103),
                  (397,38,19,82),(351,84,4,50),(481,84,-20,55),(516,59,-5,78),
                  (576,63,12,70),(638,30,-15,105),(734,35,14,94),(717,85,18,54),
                  (804,39,-4,90),(846,41,2,99),(886,33,21,81),(868,80,-17,48),
                  (936,35,27,79),(1010,44,20,96),(1037,35,15,102),(1063,37,8,94),
                  (1124,30,18,111),(1114,87,12,44),(1206,107,-21,32)]}
    for key, poses in groups.items():
        c = Cast(key, (168,24), rectangle((1,1),0,0,1,1), (1280,183), .311, .142, 74)
        c.figures(poses,10.5,.257)
        for y in [11,164]:
            c.block(640,y,1232,13,.118)
        for x in [26,1250]:
            c.block(x,88,16,167,.114)
        c.finish(.046)

    # Reference crop: 1280x3600 from the 7360px original, not a rescaled preview.
    uv = [(46/390,1-1061/1097),(341/390,1-1061/1097),
          (323/390,1-272/1097),(56/390,1-272/1097)]
    c = Cast('gate', (84,216), uv, (390,1097), .397, .285, 39)
    # Leaf seams, rails and five double registers of framed biblical scenes.
    for sign in [-1,1]:
        x = 191.5+sign*69
        for y in [590,669,751,837,928]:
            w = 72+(y-590)*.025
            center = x+sign*(y-590)*.005
            for dy in [-.5,.5]:
                c.block(center,y+dy*w,w+6,5.7,.105)
                c.block(center+dy*w,y,5.7,w+6,.112)
            c.form(center,y,w*.48,w*.49,.057)
        for x in [192+sign*17,192+sign*123]:
            c.block(x,752,21,445,.056)
            for y in [538,625,708,795,881,984]:
                c.form(x,y,6,7,.151)
            for y in [583,668,751,837,928]:
                c.form(x,y,6,17,.134)
        c.block(191.6+sign*3.4,789,3,538,.104)
        c.block(191.6+sign*136,457,13,125,.188)
    for y,h,d in [(1001,8,.117),(531,10,.138),(519,8,.176),(438,6,.193),
                  (419,36,.126),(408,11,.185),(388,22,.284),(378,8,.301)]:
        c.block(191.5,y,301,h,d)
    for x in range(71,322,14):
        c.form(x,426,6.6,10,.189)
    c.figures([(135,294,-19,69),(236,296,22,68)],12,.373)
    for x in [121,258]:
        c.form(x,340,27,21,.246)
    c.form(192,318,12,46,.314)
    c.form(192,285,19,9,.338)
    c.finish(.038)


def isaac():
    # Each sculpture has a different triangular image transform and figure grouping.
    data = {
        'south': ((819,360),[(.031,.289),(.968,.223),(.533,.607)],
                  [(170,214,-13,36),(232,209,13,47),(284,189,4,64),(356,165,-10,90),
                   (430,149,2,86),(476,159,9,64),(484,215,32,46),(540,189,3,66),
                   (601,203,5,54),(684,241,26,24)]),
        'east': ((880,301),[(.077,.378),(.902,.271),(.505,.665)],
                 [(207,144,-2,43),(293,130,-16,56),(349,118,9,78),(385,108,-4,89),
                  (427,117,12,65),(482,104,4,94),(536,128,12,67),(592,145,14,50),
                  (666,171,13,33)]),
        'north': ((880,360),[(.145,.251),(.863,.247),(.524,.595)],
                  [(245,225,-24,36),(301,200,9,62),(391,184,-3,69),(463,153,-2,101),
                   (530,178,4,85),(560,189,2,67),(603,221,-12,39),(624,203,13,62),
                   (670,224,13,36)]),
        'west': ((880,296),[(.120,.316),(.823,.229),(.50,.604)],
                 [(232,176,3,26),(292,151,-17,53),(341,163,-2,41),(398,142,-13,54),
                  (440,128,1,77),(481,135,10,78),(551,168,2,50),(582,183,12,31),
                  (646,190,20,29)])}
    for key,(size,uv,poses) in data.items():
        c = Cast('isaac-'+key,(144,24),uv,size,.759,.175,105)
        c.figures(poses,9.7,.662)
        c.finish(.096)

    c = Cast('isaac-doors', (72,114), rectangle((560,800),121,111,439,714,14),
             (560,800),.408,.231,58)
    c.figures([(200,124,-16,57),(217,132,2,51),(255,119,-7,45),(296,126,15,50),
               (317,127,13,50),(357,125,-6,57),(370,131,4,45)],5,.225)
    for side in (-1,1):
        cx = 280+side*67
        c.block(280+side*137,454,24,461,.124)
        c.block(280+side*67,292,126,41,.061)
        for row in [323,406,584,677]:
            c.block(cx,row,125,11,.131)
        for x in [cx-53,cx+53]:
            c.block(x,493,12,375,.111)
            for y in [324,360,405,449,491,537,580,630,678]:
                c.form(x,y,6,6,.169)
        c.form(cx,433,34,17,.112)
        c.form(cx,455,13,14,.385)
        c.form(cx,507,25,51,.312)
        c.block(cx,566,58,9,.254)
        c.figures([(cx-21,348,3,40),(cx,342,-3,43),(cx+21,351,-8,37),
                   (cx-22,605,8,46),(cx+19,610,-7,42)],6,.248)
    for y,h,d in [(203,15,.231),(224,11,.163),(318,10,.126),(690,10,.14)]:
        c.block(280,y,301,h,d)
    c.block(280,509,10,399,.179)
    c.finish(.04)


if __name__ == '__main__':
    admiralty()
    kazansky()
    isaac()
    content = '// Generated by tools/cast_profiles.py; one byte/vertex. Sources and licensing: CASTS.md\n'
    content += 'export const castProfiles = {\n'
    for k,v in OUT.items():
        content += f'  "{k}": {json.dumps(v, separators=(",",":"))},\n'
    (ROOT/'src/cast-profiles.js').write_text(content+'}\n', encoding='utf8')
