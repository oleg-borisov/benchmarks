#!/usr/bin/env python3
"""Rectify a small clear area from Jurg3n 2016, Wikimedia Commons CC BY-SA 3.0."""
from pathlib import Path
import base64, hashlib, io, sys

from PIL import Image, ImageChops, ImageFilter, ImageOps

src = Path(sys.argv[1])
expected = "a43088bbddbeedb974a0956b914376f68c0fd2c241a3e6b20a3a1f78dbacbc65"
if hashlib.sha256(src.read_bytes()).hexdigest() != expected:
    raise ValueError("Expected the original Wikimedia Commons WMID7212680 JPEG")
with Image.open(src) as source:
    patch = source.convert("RGB").transform(
        (192, 136), Image.Transform.QUAD,
        (728, 1893, 728, 2004, 927, 1982, 927, 1862), Image.Resampling.BICUBIC,
    )
# Remove illumination gradient without erasing the original surface grain.
filter_blur = patch.filter(ImageFilter.GaussianBlur(radius=24))
neutral = ImageChops.subtract(patch, filter_blur, scale=1, offset=172)
repeat = Image.new("RGB", (384, 272))
repeat.paste(neutral, (0, 0))
repeat.paste(ImageOps.mirror(neutral), (192, 0))
repeat.paste(ImageOps.flip(neutral), (0, 136))
repeat.paste(ImageOps.flip(ImageOps.mirror(neutral)), (192, 136))
with io.BytesIO() as data:
    repeat.save(data, format="WEBP", quality=89, method=6)
    img = base64.b64encode(data.getvalue()).decode("ascii")
out = Path(__file__).resolve().parents[1] / "textures" / "yubileyny.js"
out.write_text(
    "// Jurg3n, 15 October 2016, CC BY-SA 3.0; crop rectified and tone-corrected. See tools/YUBILEYNY.md.\n"
    f'Object.assign(window.ZONE_IMAGES,{{"yubileyny-panel":"data:image/webp;base64,{img}"}});\n',
    encoding="utf-8",
)
