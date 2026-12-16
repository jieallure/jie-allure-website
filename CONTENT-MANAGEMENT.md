# JIE ALLURE — Content Management Guide

JIE ALLURE is a static GitHub Pages storefront with Supabase-backed content management. Public pages read the product projection from Supabase and use the repository JSON files as a fallback. The Content Studio can write directly to Supabase after an authorized admin signs in.

## Content Studio

Run Studio on an access-controlled admin origin with the correct Supabase sign-in redirect. It is excluded from the public Pages build. Never host the entire repository. Use the production admin workflow only after explicit authorization.

1. Sign in with an authorized admin account and load the database snapshot.
2. Keep complete exports and private media in a restricted, encrypted backup outside Git. Use a separately controlled recovery key and verify restoration.
3. Do not restore metadata or synchronize missing rows from public JSON. It intentionally omits unpublished rows and internal fields. Use only a verified private export for recovery.
4. Public image buckets are not private storage. Upload approved media only.

## Database review

The early JSONB schema and the current flattened product projection are different. The old SQL data import has been retired. Do not run historical setup scripts over the deployed database. See the [review-only SQL proposal](docs/security/rls-review.md).

## Where content lives

| Content | Repository fallback / backup | Image location |
|---|---|---|
| Published product snapshot | `products.json` | `assets/` |
| Lookbook cards | `looks.json` | `assets/` |
| Outfit detail pages | `outfits.json` | `assets/` |
| Footwear visual references | `footwear-library.json` | `assets/footwear/` |

Supabase is authoritative. Only the allowlisted storefront fields in scripts/check-catalog-backup.py belong in products.json. Keep backup_images limited to the published Storage URLs and identical files in catalog-backup/. Never replace the snapshot with a Studio export.

Run `python scripts/check-catalog-backup.py` before release. Stage into a fresh directory with `python scripts/stage-public.py`, run the thumbnail script from that directory, then run `python scripts/stage-public.py --verify` from the repository. The workflow blocks publication on mismatches or source failures. First publication of a look or outfit requires an explicit reviewed fallback schema. See the [release checklist](docs/qa/release-checklist.md).

## Add or update a product

Use a unique `code`, e.g. `JA-020-T`. Complete the name, brand, category, category label, description, main image, and gallery as applicable. Keep `price_idr` null until checked. Preserve the existing Shopee, TikTok Shop, and Tokopedia marketplace objects. Put the actual affiliate URL in `affiliate_url`; do not invent or convert a product URL into an affiliate URL.

Allowed category values currently used by the site: `outerwear`, `tops`, `bottoms`, `dresses`, `bags`, `shoes`.

Products may remain visible with an under-review status. Only mark a product as verified after checking the exact listing, affiliate URL, current price, stock/availability, seller credibility, and product/variant match. Record the verification date and evidence. Publishing a product requires a main image, a price, and at least one valid affiliate URL.

## Add a Lookbook entry

Add a unique `id`, `edition`, `title`, `source`, `description`, `image_url`, `publication_status`, and `detail_url`. Set the publication status to ready only when the approved editorial image and destination page are present. Existing detail routes use `outfit.html?look=<id>` or a dedicated page such as `burgundy-city-edit.html`.

## Add an outfit detail

Use an `id` matching the Lookbook entry. Add the `items` array and only verified item-level marketplace links. Optional editorial gallery images use `editorial_gallery` entries with `src` and `label`.

## Image management

1. Upload the approved original image in Studio when signed in as an admin.
2. Studio accepts JPEG, PNG, or WebP up to 8 MB per image.
3. The uploaded image is stored in the public `jie-allure-products` Supabase Storage bucket; save the form after upload so the URL is recorded in the catalog.
4. Prefer product-only source images when available; do not substitute an unapproved model or generated product image.
5. Keep Jie's approved face reference and established editorial lighting and composition for editorial images.

## Final checks

- Load the latest database snapshot before editing.
- Save one record and reload the database to confirm persistence.
- Confirm the public storefront reflects the intended product or Lookbook status.
- Test internal detail routes, category filters, search, quick-view, and affiliate links on mobile.
- Export JSON backups before bulk changes.
- Check the GitHub Pages deployment only when repository files or site code have changed; a Supabase content save does not require a GitHub deployment.
