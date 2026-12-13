"""Read-only parity check against the published Supabase catalog."""
import hashlib
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
config = (root / 'supabase-config.js').read_text()
host = re.search(r'url:\s*"([^"]+)"', config)[1]
key = re.search(r'publishableKey:\s*"([^"]+)"', config)[1]
request = Request(host + '/rest/v1/public_catalog_products?select=*',
                  headers={'apikey': key, 'Prefer': 'count=exact', 'Cache-Control': 'no-cache'})
with urlopen(request, timeout=20) as response:
    rows = json.load(response)
    if response.headers.get('Content-Range', '').split('/')[-1] != str(len(rows)):
        raise SystemExit('Incomplete Supabase response')

backup = json.loads((root / 'products.json').read_text())
products = backup['products']
local = {p['code']: p for p in products}
remote = {p['code']: p for p in rows}
if len(local) != len(products) or len(remote) != len(rows):
    raise SystemExit('Duplicate product codes')
published = {code for code, p in local.items() if p.get('is_published') is True}
if published != remote.keys():
    raise SystemExit(f'Publication mismatch: {sorted(published ^ remote.keys())}')

images = set()
for code, row in remote.items():
    if row.get('is_published') is not True:
        raise SystemExit(f'Unexpected unpublished row: {code}')
    for field, value in row.items():
        if field not in local[code] or local[code][field] != value:
            raise SystemExit(f'Mismatch: {code}.{field}')
    images.add(row.get('image_url'))
    images.update(item.get('src') for item in row.get('gallery') or [])

for src in filter(None, images):
    path = root / backup.get('backup_images', {}).get(src, src)
    if not path.is_file():
        raise SystemExit(f'Missing local image: {path.name}')
    if src.startswith(host + '/storage/v1/object/public/jie-allure-products/'):
        with urlopen(src, timeout=30) as response:
            if hashlib.sha256(response.read()).digest() != hashlib.sha256(path.read_bytes()).digest():
                raise SystemExit(f'Image mismatch: {path.name}')
print(f'OK: {len(remote)} published, {len(local)} total, {len(images - {None, ""})} images')
