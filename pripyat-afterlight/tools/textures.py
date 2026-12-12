#!/usr/bin/env python3
"""Lossless pack/unpack of the locally distributed JPEG and WebP material maps.
Each script keeps the attribution for its own material group (see SOURCES.md).
  python tools/textures.py unpack /tmp/pripyat-textures
  python tools/textures.py pack /tmp/pripyat-textures
"""
import argparse
import base64
import json
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[1] / 'textures'
START = 'Object.assign(window.ZONE_IMAGES ||= {}, '
END = ');\n'
EXT = {'data:image/jpeg;base64': '.jpg', 'data:image/webp;base64': '.webp'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['pack', 'unpack'])
    parser.add_argument('folder', type=Path)
    args = parser.parse_args()
    if args.action == 'unpack':
        args.folder.mkdir(exist_ok=True, parents=True)
    scripts = sorted(FOLDER.glob('*.js'))
    if not scripts:
        parser.error('No embedded material groups found')
    for script in scripts:
        source = script.read_text(encoding='utf-8')
        header, marker, payload = source.partition(START)
        if not marker or not payload.endswith(END):
            raise ValueError(f'Unexpected script format: {script.name}')
        images = json.loads(payload.removesuffix(END))
        for name, encoded in images.items():
            if not name.replace('-', '').replace('_', '').isalnum():
                raise ValueError('Unexpected texture name')
            prefix, data = encoded.split(',', 1)
            raw = args.folder / (name + EXT[prefix])
            if args.action == 'unpack':
                raw.write_bytes(base64.b64decode(data, validate=True))
                continue
            image = raw.read_bytes()
            if EXT[prefix] == '.jpg' and not image.startswith(b'\xff\xd8'):
                raise ValueError(f'Not a JPEG: {raw}')
            if EXT[prefix] == '.webp' and not (image.startswith(b'RIFF') and image[8:12] == b'WEBP'):
                raise ValueError(f'Not a WebP: {raw}')
            images[name] = prefix + ',' + base64.b64encode(image).decode('ascii')
        if args.action == 'pack':
            script.write_bytes((header + marker + json.dumps(images) + END).encode('utf-8'))
        print(args.action, script.name, ', '.join(images))


if __name__ == '__main__':
    main()

