"""Recheck metadata only: no image downloads or implicit reassociation of files."""
import argparse
import json
from pathlib import Path
import time
from urllib.parse import unquote, urlencode, urlsplit
from urllib.request import Request, urlopen

SOURCES = Path(__file__).resolve().parents[1] / 'data' / 'building-sources.json'


def title(url):
    address = urlsplit(url)
    if address.netloc != 'commons.wikimedia.org' or not address.path.startswith('/wiki/File:'):
        raise ValueError(f'not a Commons file page: {url}')
    return unquote(address.path[6:]).replace('_', ' ')


def verify(records):
    files = {title(f['page']): f for f in records}
    if not files:
        raise ValueError('no file candidates selected')
    missing = set(files)
    agent = 'PetersburgWalkInventory/1.0 (github.com/oleg-borisov/benchmarks)'
    for i in range(0, len(files), 20):
        if i:
            time.sleep(2)
        query = urlencode({
            'action': 'query', 'prop': 'imageinfo', 'format': 'json', 'formatversion': 2,
            'titles': '|'.join(list(files)[i:i + 20]),
            'iiprop': 'extmetadata|size|sha1', 'iiextmetadatafilter': 'LicenseShortName|LicenseUrl',
        })
        request = Request('https://commons.wikimedia.org/w/api.php?' + query, headers={'User-Agent': agent})
        with urlopen(request, timeout=90) as response:
            result = json.load(response)
        for page in result['query']['pages']:
            key = page['title']
            if key not in files or not page.get('imageinfo'):
                continue
            data = page['imageinfo'][0]
            meta = data['extmetadata']
            record = files[key]
            terms = meta.get('LicenseUrl', {}).get('value', '').replace('http://', 'https://')
            if (data['sha1'] == record['sha1'] and [data['width'], data['height']] == record['pixels']
                    and meta['LicenseShortName']['value'] == record['license']
                    and terms.rstrip('/') == record.get('terms', '').rstrip('/')):
                missing.discard(key)
    if missing:
        raise SystemExit('Missing or changed files; check before using:\n' + '\n'.join(sorted(missing)))
    print(f'{len(files)} Commons file records match. Camera and subject correspondence not tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--online', action='store_true', required=True, help='Request metadata from Wikimedia Commons.')
    parser.add_argument('--id', help='Limit to one OSM ID (e.g. w102305449).')
    args = parser.parse_args()
    sources = json.loads(SOURCES.read_text(encoding='utf-8'))['objects']
    if args.id and args.id not in sources:
        parser.error('no source record for ' + args.id)
    verify([f for key, entry in sources.items() if not args.id or key == args.id
            for f in entry.get('files', [])])
