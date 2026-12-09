# JIE ALLURE — Content Management Guide

This repository is a static GitHub Pages website. Public pages read content from JSON files; content updates normally do not require editing HTML or JavaScript.

## Where content lives

| Content | File | Images |
|---|---|---|
| Product archive | `products.json` | `assets/` |
| Lookbook cards | `looks.json` | `assets/` |
| Outfit detail pages | `outfits.json` | `assets/` |
| Footwear visual references | `footwear-library.json` | `assets/footwear/` |

## Add or update a product

Add an object to the `products` array in `products.json`. Keep the existing schema and include:

- `code`: unique product code, e.g. `JA-020-T`.
- `name`, `brand`, `category`, `category_label`, and `description`.
- `image_url`: path to the main product image, e.g. `./assets/product-name.jpg`.
- `gallery`: optional array of `{ "src": "./assets/variant.jpg", "label": "BLACK" }`.
- `price_idr`: numeric IDR value or `null` until checked.
- `status`: keep `verification_pending` until all publication checks are complete.
- `marketplaces`: preserve the existing `shopee`, `tiktok_shop`, and `tokopedia` objects. Put the actual affiliate URL in `affiliate_url`; do not invent or convert a product URL into an affiliate URL.

Allowed category values currently used by the site: `outerwear`, `tops`, `bottoms`, `dresses`, `bags`, `shoes`.

## Add a Lookbook entry

Add an object to `looks.json` with a unique `id`, `edition`, `title`, `source`, `description`, `image_url`, `publication_status`, and `detail_url`.

Only set `publication_status` to `ready` when the approved editorial image and its destination page are present. Existing detail routes use `outfit.html?look=<id>` or a dedicated page such as `burgundy-city-edit.html`.

## Add an outfit detail

Add an object to `outfits.json` whose `id` matches the Lookbook entry. Add its `items` array and only verified item-level marketplace links. Optional editorial gallery images use `editorial_gallery` entries with `src` and `label`.

## Image rules

1. Upload the approved original image into the appropriate `assets/` folder.
2. Use the exact filename and case in JSON paths.
3. Prefer product-only source images when available; do not substitute an unapproved model or generated product image.
4. Keep Jie's approved face reference and the established editorial lighting and composition for editorial images.
5. Test every image path after uploading. The site has a fallback placeholder, but that is not a substitute for a correct asset.

## Publication checklist

Before changing a product to `verified`, confirm the exact marketplace listing, affiliate URL, current price, stock/availability, seller credibility, and product/variant match. Record the verification date and evidence in the existing fields. If any item is unknown, leave it pending.

Before publishing a Lookbook entry, confirm its approved image, matching outfit ID, item details, and working destination page.

## Important limitation: static hosting

GitHub Pages serves static files. It does not provide a secure database or authenticated admin write access by itself. Updating JSON through GitHub still requires a repository commit. A future admin dashboard that writes directly to the repository needs a secure GitHub App/OAuth backend or a dedicated CMS; a secret token must never be placed in browser JavaScript.

## Final checks after each content update

- Validate JSON syntax.
- Confirm referenced image files exist and filename case matches.
- Confirm internal page routes resolve.
- Test category filters, search, product quick-view, and marketplace links on mobile.
- Check the GitHub Actions Pages deployment before assuming the public site has updated.
