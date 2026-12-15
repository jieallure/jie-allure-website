from pathlib import Path
from PIL import Image, ImageOps
import json

root = Path("assets")
out = root / "thumbnails"
out.mkdir(exist_ok=True)
manifest = {}
# The release check verifies these public copies against storage before staging.
# Generate once for both API and offline URLs, without another network read.
snapshot = json.loads(Path("products.json").read_text())
backups = snapshot["backup_images"]
sources = set(root.iterdir()) | {Path(rel) for rel in backups.values()}
for source in sorted(sources):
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
        raise RuntimeError(f"Cannot generate thumbnails for {source}") from exc

image_count = len(manifest)
for url, local in backups.items():
    if local in manifest:
        manifest[url] = manifest[local]
Path("thumbnail-manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
print(f"Generated thumbnails for {image_count} images")

# Use the same responsive images on all storefront routes.
for name in ("index", "catalog", "category", "product"):
    page = Path(name + ".html")
    html = page.read_text(encoding="utf-8")
    marker = 'id="thumbnails">{}</script>'
    if marker not in html:
        raise ValueError(f"Missing thumbnail marker in {page}")
    payload = json.dumps(manifest, separators=(",", ":")).replace("<", r"\u003c")
    page.write_text(html.replace(marker, 'id="thumbnails">' + payload + '</script>', 1), encoding="utf-8")
