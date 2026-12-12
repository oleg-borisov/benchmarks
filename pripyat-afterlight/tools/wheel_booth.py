#!/usr/bin/env python3
"""Rectify painted steel, roof fascia and control-room furniture from Hnapel (CC BY-SA 4.0)."""
from PIL import Image
import base64, json, io, sys
from pathlib import Path
src=Image.open(sys.argv[1]).convert('RGB')
s=src.width/1400
patches={
'wheel-enamel': ((460,2000),[(167,328),(270,321),(271,897),(164,868)]),
'wheel-fascia':((1750,147),[(283,273),(546,327),(545,343),(282,297)]),
'wheel-frame':((250,1650),[(277,320),(291,319),(294,890),(277,902)]),
'wheel-desk':((1030,390),[(341,646),(435,630),(493,644),(379,674)]),
'wheel-floor':((540,430),[(346,803),(389,817),(362,835),(328,823)]),
'wheel-beam':((475,1450),[(608,22),(681,26),(770,301),(737,318)]),
}
enc={}
for name,(size,pts) in patches.items():
 q=[v*s for p in (pts[0],pts[3],pts[2],pts[1]) for v in p]
 im=src.transform(size,Image.Transform.QUAD,q,Image.Resampling.BICUBIC)
 out=io.BytesIO();im.save(out,format='WEBP',quality=84,method=6)
 enc[name]='data:image/webp;base64,'+base64.b64encode(out.getvalue()).decode()
output=Path(__file__).resolve().parents[1]/'textures'/'wheel-booth.js'
output.write_text('// Hnapel, Wikimedia Commons, CC BY-SA 4.0. Rectified/cropped from Pripyat ferris wheel hnapel 02.jpg. See SOURCES.md.\nObject.assign(window.ZONE_IMAGES,'+json.dumps(enc,separators=(',',':'))+');\n')
