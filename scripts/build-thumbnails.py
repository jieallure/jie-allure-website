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
