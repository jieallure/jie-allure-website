# JIE ALLURE — Editorial Fashion & Style Platform

Live website: https://jieallure.github.io/jie-allure-website/

## Content management

See [CONTENT-MANAGEMENT.md](./CONTENT-MANAGEMENT.md) for the current data structure, image rules, publication checks, and the safe workflow for updating products, Lookbook entries, and outfit details.

## Main content files

- `products.json` — public-only fallback and marketplace destinations.
- `looks.json` — Lookbook cards and their detail routes.
- `outfits.json` — outfit detail content and item-level links.
- `footwear-library.json` — footwear visual reference library.

The site is hosted on GitHub Pages. Content changes are deployed through the repository's GitHub Actions workflow.


## Content Studio

Use the [Studio source](./studio.html) on a separate, access-controlled admin origin. Keep full exports outside Git. The public Pages workflow packages only the storefront and approved assets after checking the Supabase snapshot. See the [release checklist](docs/qa/release-checklist.md).
