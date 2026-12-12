#!/usr/bin/env python3
"""Bundle the locally linked HTML, CSS and classic scripts without a build chain."""
import argparse
from html import escape
from pathlib import Path
import re

project = Path(__file__).resolve().parents[1]
def bundle():
    text = (project / 'index.html').read_text(encoding='utf-8')
    css = (project / 'style.css').read_text(encoding='utf-8')
    notice = (project / 'vendor' / 'three.LICENSE.txt').read_text(encoding='utf-8')
    text = text.replace('<link rel="stylesheet" href="style.css">', '<style>\n'+css+'\n</style>')
    def include(match):
        local = project / match[1]
        source = local.read_text(encoding='utf-8')
        if '</script' in source.lower():
            raise ValueError(f'Raw closing script tag in {local}')
        return '<script>\n' + source + '\n</script>'
    text = re.sub(r'<script src="([a-zA-Z0-9._/-]+)"></script>', include, text)
    if '<script src=' in text or 'rel="stylesheet"' in text:
        raise ValueError('Some assets are still external')
    license_block = ('<!--\nThree.js r169\n' + notice +
                     '\nCity map © OpenStreetMap contributors · ODbL 1.0\n'
                     'https://www.openstreetmap.org/copyright\n'
                     'Material images: Poly Haven, ambientCG LeafSet015, CC0 Materials Birch Bark · CC0.\n'
                     'Facade crops: Joël van der Loo 2018 · CC BY-SA 4.0.\n'
                     'Perspective rectification, cropping and compression to WebP.\n'
                     'https://commons.wikimedia.org/wiki/File:Pripyat_appartment_complex_exterior_with_balconies_2018.jpg\n'
                     'https://creativecommons.org/licenses/by-sa/4.0/\n'
                     'Photo spheres: Omar David Sandoval Sida 2019, CC BY-SA 4.0, resized and recompressed.\n'
                     'Shop: Wendelin Jacober 2016, CC0; Antanana 2013, CC BY-SA 3.0 (rectified crops).\n'
                     'Wheel booth: Hnapel 2018, CC BY-SA 4.0, perspective-rectified and compressed crops.\n'
                     'https://commons.wikimedia.org/wiki/File:Pripyat_ferris_wheel_hnapel_02.jpg\n'
                     'Civic architecture: Taras r and Hebrides, CC BY-SA 3.0; Alexander Blecher, CC BY-SA 4.0.\n'
                     'Yubileyny panel: Jurg3n, 15 October 2016, CC BY-SA 3.0. Rectified/corrected crop.\n'
                     'https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_vulytsia_Lazareva,_11_-_Consumer_services_centre_Yubileyny_WMID7212680.jpg\n'
                     'https://creativecommons.org/licenses/by-sa/3.0/\n'
                     'See SOURCES.md and tools/CIVIC.md for photo source links.\n'
                     'Bench scan: MrUnity, CC BY 4.0, converted, scaled, packed. Objaverse, ODC-By 1.0.\n'
                     'Source links and individual license notices accompany the embedded resources.\n-->')
    return text.replace('<head>', '<head>\n'+license_block, 1)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', default='Pripyat.html')
    dest = Path(parser.parse_args().output)
    if dest.resolve() == project/'index.html':
        parser.error('Choose an output path other than the source index.html')
    dest.write_bytes(bundle().encode('utf-8'))
    print(f'{dest}: {dest.stat().st_size:,} bytes')
