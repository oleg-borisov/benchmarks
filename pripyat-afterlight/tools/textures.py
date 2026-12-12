#!/usr/bin/env python3
"""Lossless pack/unpack of the locally distributed Poly Haven CC0 JPEGs.
python tools/textures.py unpack /tmp/pripyat-jpegs
python tools/textures.py pack /tmp/pripyat-jpegs
"""
import argparse
import base64
import json
from pathlib import Path

GROUPS = (
    ('concrete-color','concrete-normal','concrete-roughness'),
    ('cracked_concrete-color','cracked_concrete-normal','concrete_moss-color'),
    ('asphalt_02-color',),('sky','forest-color'),('forest-normal',),('asphalt_02-normal',),
)
FOLDER = Path(__file__).resolve().parents[1] / 'textures'
HEADER = '// CC0 · Poly Haven · See SOURCES.md\nObject.assign(window.ZONE_IMAGES ||= {}, '
PREFIX = 'data:image/jpeg;base64,'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['pack','unpack'])
    parser.add_argument('folder',type=Path)
    args = parser.parse_args()
    if args.action=='pack':
        FOLDER.mkdir(exist_ok=True)
    else:
        args.folder.mkdir(exist_ok=True,parents=True)
    for group in GROUPS:
        script = FOLDER / (group[0]+'.js')
        if args.action=='pack':
            images = {}
            for name in group:
                data = (args.folder/(name+'.jpg')).read_bytes()
                if not data.startswith(b'\xff\xd8'):
                    raise ValueError(f'Not a JPEG: {name}')
                images[name] = PREFIX + base64.b64encode(data).decode('ascii')
            script.write_bytes((HEADER + json.dumps(images) + ');\n').encode('utf-8'))
        else:
            body = script.read_text(encoding='utf-8')
            images = json.loads(body.removeprefix(HEADER).removesuffix(');\n'))
            for name in group:
                data = base64.b64decode(images[name].removeprefix(PREFIX), validate=True)
                (args.folder/(name+'.jpg')).write_bytes(data)
        print(args.action, script.name, ', '.join(group))

if __name__ == '__main__':
    main()
