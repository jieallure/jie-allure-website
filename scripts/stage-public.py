"""Create a fresh, allowlisted Pages directory. Never copy the repository tree."""
import json
from pathlib import Path
import re
import shutil
import sys

root = Path(__file__).resolve().parents[1]
out = Path(next((arg for arg in sys.argv[1:] if arg != '--verify'), '_site')).resolve()
verify = '--verify' in sys.argv
if not verify:
    out.mkdir(mode=0o700, exist_ok=False)
paths = set('''index.html catalog.html category.html shop.css shop.js fonts/dm-sans.woff2 fonts/OFL.txt product.html outfit.html footwear.html burgundy-city-edit.html
products.json looks.json outfits.json footwear-library.json favicon.svg sitemap.xml
supabase-config.js catalog-backup/load.js assets/jie-hero-480.webp assets/jie-hero-768.webp
assets/jie-homepage-hero.webp assets/burgundy-city-edit-three-quarter.jpg'''.split())
data = json.loads((root / 'products.json').read_text())
for p in data['products']:
    if p.get('is_published') is not True:
        raise ValueError('Unpublished product')
    for url in [p['image_url'], *(g['src'] for g in p['gallery'])]:
        paths.add(data['backup_images'].get(url, url).removeprefix('./'))
shoe_data = json.loads((root / 'footwear-library.json').read_text())
if set(shoe_data) != {'products'}:
    raise ValueError('Unexpected footwear metadata')
for shoe in shoe_data['products']:
    if set(shoe) != {'code','name','image_path','visual_reference','styling_role'}:
        raise ValueError('Unexpected footwear fields')
    paths.add(shoe['image_path'].removeprefix('./'))
for rel in sorted(paths):
    if rel.startswith(('assets/', 'catalog-backup/')) and rel != 'catalog-backup/load.js':
        if not re.fullmatch(r'(?:assets/(?:footwear/)?|catalog-backup/)[\w.-]+\.(jpg|jpeg|png|webp)', rel, re.I):
            raise ValueError('Unexpected asset')
    src = root / rel
    if not src.is_relative_to(root) or src.resolve() != src or not src.is_file():
        raise ValueError('Unsafe path or missing file')
    if not verify:
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)

if verify:
    # Only generated thumbnails referenced by the manifest may be added.
    manifest = json.loads((out / 'thumbnail-manifest.json').read_text())
    allowed = paths | {'thumbnail-manifest.json'}
    for original, variants in manifest.items():
        if original.removeprefix('./') not in paths and original not in data['backup_images']:
            raise ValueError('Thumbnail for a non-public asset')
        for variant in variants:
            if not re.fullmatch(r'\./assets/thumbnails/[\w.-]+\.webp', variant['src']):
                raise ValueError('Unexpected thumbnail path')
            allowed.add(variant['src'][2:])
    files = set()
    for file in out.rglob('*'):
        if file.is_symlink():
            raise ValueError('Symlink in Pages build')
        if file.is_file():
            rel = file.relative_to(out).as_posix()
            files.add(rel)
            if rel not in paths:
                continue
            expected = (root / rel).read_bytes()
            if rel in {'index.html','catalog.html','category.html','product.html'}:
                payload = json.dumps(manifest, separators=(",", ":")).replace("<", r"\u003c")
                expected = expected.replace(b'id="thumbnails">{}</script>', ('id="thumbnails">' + payload + '</script>').encode(), 1)
            if file.read_bytes() != expected:
                raise ValueError('Unexpected file modification')
    if files != allowed:
        raise ValueError('Unexpected or missing Pages files')
    print(f'Checked {len(files)} Pages files')
else:
    print(f'Staged {len(paths)} public files')
