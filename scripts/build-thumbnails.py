from pathlib import Path
from PIL import Image, ImageOps
import json

root = Path("assets")
out = root / "thumbnails"
out.mkdir(exist_ok=True)
manifest = {}
for source in sorted(root.iterdir()):
    if not source.is_file() or source.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"} or source.stem.startswith("jie-hero") or source.stem.startswith("jie-homepage-hero"):
        continue
    try:
        with Image.open(source) as raw:
            if getattr(raw, "is_animated", False):
                continue
            im = ImageOps.exif_transpose(raw)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA" if "transparency" in im.info else "RGB")
            variants = []
            for width in (480, 768):
                if im.width <= width:
                    continue
                thumb = im.copy()
                thumb.thumbnail((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
                dest = out / f"{source.name}-{width}.webp"
                options = {"quality": 85, "method": 6}
                if im.info.get("icc_profile"):
                    options["icc_profile"] = im.info["icc_profile"]
                thumb.save(dest, "WEBP", **options)
                if dest.stat().st_size >= source.stat().st_size:
                    dest.unlink()
                    continue
                variants.append({"src": "./" + dest.as_posix(), "width": thumb.width})
            if variants:
                manifest["./" + source.as_posix()] = variants
    except Exception as exc:
        print(f"Skipped {source}: {exc}")
# Read only the two published remote product images; never write to Supabase.
import re
import hashlib
from io import BytesIO
from urllib.request import Request, urlopen
from urllib.parse import urlsplit, urlencode

try:
    config = Path("supabase-config.js").read_text(encoding="utf-8")
    host = "https://hxxvdkvklptbxxrzfcyg.supabase.co"
    key = re.search(r'publishableKey\s*:\s*["\']([^"\']+)["\']', config).group(1)
    query = urlencode({"select": "code,image_url", "code": "in.(JA-020-T,JA-020-P)", "is_published": "eq.true"})
    req = Request(host + "/rest/v1/public_catalog_products?" + query, headers={"apikey": key})
    with urlopen(req, timeout=15) as response:
        rows = json.load(response)
    for row in rows:
        try:
            url = row.get("image_url") or ""
            parsed = urlsplit(url)
            if parsed.scheme != "https" or parsed.netloc != urlsplit(host).netloc or not parsed.path.startswith("/storage/v1/object/public/"):
                continue
            with urlopen(url, timeout=20) as response:
                data = response.read(20_000_001)
            if len(data) > 20_000_000:
                continue
            with Image.open(BytesIO(data)) as raw:
                if getattr(raw, "is_animated", False):
                    continue
                im = ImageOps.exif_transpose(raw)
                if im.mode not in ("RGB", "RGBA"):
                    im = im.convert("RGBA" if "transparency" in im.info else "RGB")
                variants = []
                for width in (480, 768):
                    if im.width <= width:
                        continue
                    thumb = im.copy()
                    thumb.thumbnail((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
                    dest = out / f"remote-{hashlib.sha256(url.encode()).hexdigest()[:20]}-{width}.webp"
                    options = {"quality": 85, "method": 6}
                    if im.info.get("icc_profile"):
                        options["icc_profile"] = im.info["icc_profile"]
                    thumb.save(dest, "WEBP", **options)
                    if dest.stat().st_size >= len(data):
                        dest.unlink()
                        continue
                    variants.append({"src": "./" + dest.as_posix(), "width": thumb.width})
                if variants:
                    manifest[url] = variants
                print(f"Remote {row.get('code')}: {len(variants)} variants")
        except Exception as exc:
            print(f"Remote image skipped: {type(exc).__name__}")
except Exception as exc:
    print(f"Remote thumbnails unavailable; originals retained: {type(exc).__name__}")

Path("thumbnail-manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
print(f"Generated thumbnails for {len(manifest)} images")

# Embed the generated mapping in the deployment copy, not the repository.
page = Path("index.html")
html = page.read_text(encoding="utf-8")
marker = "/* THUMBNAIL_MANIFEST_START */ {} /* THUMBNAIL_MANIFEST_END */"
if marker in html:
    html = html.replace(marker, "/* THUMBNAIL_MANIFEST_START */ " + json.dumps(manifest).replace("<", "\\u003c") + " /* THUMBNAIL_MANIFEST_END */", 1)
key = "./assets/burgundy-city-edit-three-quarter.jpg"
variants = manifest.get(key, [])
if variants:
    srcset = ", ".join(f"{v['src']} {v['width']}w" for v in variants)
    html = html.replace(f'src="{key}" data-editorial-thumbnail="true"', f'src="{key}" srcset="{srcset}" sizes="(max-width: 850px) 50vw, 40vw" onerror="this.removeAttribute(\'srcset\');this.onerror=null;"', 1)
page.write_text(html, encoding="utf-8")
