"""Read-only release gate. Fail on partial responses, drift or unapproved fields."""
import hashlib
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://hxxvdkvklptbxxrzfcyg.supabase.co'
STORAGE = HOST + '/storage/v1/object/public/jie-allure-products/'
FIELDS = 'id code name brand category category_label price_idr list_price_idr status image_url description sizes is_published'.split()
SHOPS = ('shopee', 'tokopedia', 'tiktok_shop')


def project(row):
    if row.get('is_published') is not True or not row.get('code'):
        raise ValueError('Invalid publication flag or code')
    product = {key: row[key] for key in FIELDS}
    product['gallery'] = [{k: image[k] for k in ('src', 'label') if k in image}
                          for image in row['gallery']]
    product['marketplaces'] = {
        shop: {k: listing[k] for k in ('product_url', 'affiliate_url', 'stock_status') if k in listing}
        for shop, listing in row['marketplaces'].items() if shop in SHOPS
    }
    return product


def fetch(path):
    config = (ROOT / 'supabase-config.js').read_text()
    key = re.search(r'publishableKey:\s*"([^"]+)"', config)[1]
    request = Request(HOST + '/rest/v1/' + path, headers={
        'apikey': key, 'Prefer': 'count=exact', 'Cache-Control': 'no-cache'})
    with urlopen(request, timeout=25) as response:
        rows = json.load(response)
        if not isinstance(rows, list) or response.headers.get('Content-Range', '').split('/')[-1] != str(len(rows)):
            raise ValueError('Incomplete catalog response')
        return rows


def check():
    snapshot = json.loads((ROOT / 'products.json').read_text())
    if set(snapshot) != {'products', 'backup_images'}:
        raise ValueError('Unexpected snapshot fields')
    rows = fetch('public_catalog_products?select=*')
    remote = {row['code']: project(row) for row in rows}
    local = {p['code']: p for p in snapshot['products']}
    if not remote or len(remote) != len(rows) or len(local) != len(snapshot['products']):
        raise ValueError('Empty catalog or duplicate codes')
    if json.dumps(local, sort_keys=True) != json.dumps(remote, sort_keys=True):
        raise ValueError('Catalog drift or non-public fields. Review the public snapshot.')
    images = set()
    for product in local.values():
        images.add(product['image_url'])
        images.update(item['src'] for item in product['gallery'])
    mapping = snapshot['backup_images']
    if set(mapping) != {src for src in images if src.startswith(STORAGE)}:
        raise ValueError('Unexpected or missing image mappings')
    for src in images:
        rel = mapping.get(src, src)
        if not re.fullmatch(r'\./(?:assets|catalog-backup)/[\w.-]+\.(?:jpg|jpeg|png|webp)', rel, re.I):
            raise ValueError('Invalid image path')
        path = ROOT / rel
        if not path.is_file() or path.resolve() != path:
            raise ValueError('Missing or linked image')
        if src in mapping:
            with urlopen(src, timeout=30) as response:
                if hashlib.sha256(response.read()).digest() != hashlib.sha256(path.read_bytes()).digest():
                    raise ValueError('Storage image mismatch')
    # No editorial snapshots approved yet. Require review before the first publication.
    for table in ('looks', 'outfits'):
        query = table + '?select=id&is_published=eq.true'
        if table == 'looks':
            query += '&publication_status=eq.ready'
        if fetch(query) or json.loads((ROOT / (table + '.json')).read_text()) != {table: []}:
            raise ValueError('Review editorial publication and fallback schema before release')
    print(f'OK: {len(rows)} public products, {len(images)} images')


if __name__ == '__main__':
    check()
