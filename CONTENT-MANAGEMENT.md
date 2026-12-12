# JIE ALLURE — Content Management Guide

JIE ALLURE is a static GitHub Pages storefront with Supabase-backed content management. Public pages read the product projection from Supabase and use the repository JSON files as a fallback. The Content Studio can write directly to Supabase after an authorized admin signs in.

## Content Studio

Open [JIE ALLURE Content Studio](./studio.html).

1. Sign in with the authorized admin email using the one-time login link.
2. If the account is not yet in `public.admin_users`, add its user ID using the SQL statement shown by Studio. Do not share the user ID publicly.
3. Press **LOAD DATABASE** before editing so the editor works from the current database snapshot.
4. Select Products, Lookbook, or Outfits. Add or edit an entry and press **SAVE CHANGES**.
5. Export JSON regularly as a backup. Export from a loaded database snapshot when signed in.
6. Use **SYNC MISSING RECORDS** only to add IDs absent from Supabase. Existing IDs are skipped and are not overwritten.
7. Use **RESTORE MISSING METADATA** only when you intentionally want empty metadata fields filled from the repository's `products.json`. Existing prices, marketplace links, verification state, main image, and verification notes are preserved.

Studio stores the complete content object in each table's `data` JSONB column. This preserves fields that are not currently represented by a visible form control.

## Database setup

The canonical schema is `supabase/schema.sql`. It creates the `products`, `looks`, and `outfits` tables with a `data` JSONB column, admin allowlist, row-level security, and the admin-check function.

Run the following SQL files in Supabase SQL Editor, in this order, if they have not already been applied:

1. `supabase/schema.sql`
2. `supabase/import-catalog.sql` — only for an initial catalog import or a deliberate re-import. It updates matching IDs, so do not run it casually after editing records in Studio.
3. `supabase/public_catalog_products.sql` — creates the public product projection used by the storefront. Re-run this after changes to the view definition.
4. `supabase/storage-policies.sql` — enables public image reads and admin-only uploads to the `jie-allure-products` bucket.

Never place a Supabase secret or service-role key in browser code. The publishable key in the frontend is intended for public client use; row-level security and the admin allowlist enforce write access.

## Where content lives

| Content | Repository fallback / backup | Image location |
|---|---|---|
| Product archive | `products.json` | `assets/` |
| Lookbook cards | `looks.json` | `assets/` |
| Outfit detail pages | `outfits.json` | `assets/` |
| Footwear visual references | `footwear-library.json` | `assets/footwear/` |

For normal updates, use Studio and save to Supabase. JSON exports are backups and can also be used to recover or migrate content. The Studio does not commit changes to GitHub or deploy edited JSON files automatically.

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
