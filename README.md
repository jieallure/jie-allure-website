# JIE ALLURE — Editorial Fashion & Style Platform

Live website: https://jieallure.github.io/jie-allure-website/

## Content management

See [CONTENT-MANAGEMENT.md](./CONTENT-MANAGEMENT.md) for the current data structure, image rules, publication checks, and the safe workflow for updating products, Lookbook entries, and outfit details.

## Main content files

- `products.json` — product archive and marketplace destinations.
- `looks.json` — Lookbook cards and their detail routes.
- `outfits.json` — outfit detail content and item-level links.
- `footwear-library.json` — footwear visual reference library.

The site is hosted on GitHub Pages. Content changes are deployed through the repository's GitHub Actions workflow.


## Content Studio

Open the browser-based [JIE ALLURE Studio](./studio.html) to edit product, Lookbook, and outfit data, then export the corresponding JSON file. The Studio is a static-hosting-compatible editor: it does not write directly to GitHub. See [CONTENT-MANAGEMENT.md](./CONTENT-MANAGEMENT.md) for the publishing workflow and security limitations.
