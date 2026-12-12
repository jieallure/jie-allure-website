-- JIE ALLURE public product projection
-- Exposes only storefront-safe product fields. Admin-only verification notes
-- and extra_data are intentionally excluded from this view.
-- The view uses its owner privileges so public visitors can read the curated
-- storefront projection without granting anon access to the private base table.

create or replace view public.public_catalog_products
with (security_barrier = true)
as
select
  p.id,
  coalesce(p.code, p.id) as code,
  p.name,
  p.brand,
  p.category,
  p.category_label,
  p.price_idr,
  p.status,
  p.image_url,
  p.description,
  coalesce(p.gallery, '[]'::jsonb) as gallery,
  coalesce(p.marketplaces, '{}'::jsonb) as marketplaces,
  coalesce(p.extra_data -> 'sizes', '[]'::jsonb) as sizes
from public.products as p;

grant usage on schema public to anon, authenticated;
grant select on public.public_catalog_products to anon, authenticated;

comment on view public.public_catalog_products is
'Public storefront projection for JIE ALLURE. Does not expose verification_notes or extra_data.';
