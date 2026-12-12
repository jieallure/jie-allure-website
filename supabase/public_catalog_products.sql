-- JIE ALLURE public product projection for the existing flattened products table.
-- Admin-only verification_notes and extra_data are deliberately excluded.
create or replace view public.public_catalog_products
with (security_barrier = true)
as
select
  p.id,
  coalesce(nullif(p.code, ''), p.id) as code,
  p.name,
  p.brand,
  p.category,
  p.category_label,
  p.price_idr,
  coalesce(nullif(p.status, ''), 'verification_pending') as status,
  p.image_url,
  p.description,
  case when jsonb_typeof(p.gallery) = 'array' then p.gallery else '[]'::jsonb end as gallery,
  case when jsonb_typeof(p.marketplaces) = 'object' then p.marketplaces else '{}'::jsonb end as marketplaces,
  case when jsonb_typeof(p.extra_data -> 'sizes') = 'array' then p.extra_data -> 'sizes' else '[]'::jsonb end as sizes
  ,p.is_published
  ,case when jsonb_typeof(p.extra_data -> 'list_price_idr') = 'number' then p.extra_data -> 'list_price_idr' else null end as list_price_idr
from public.products as p
where p.is_published is true;

grant usage on schema public to anon, authenticated;
grant select on public.public_catalog_products to anon, authenticated;

comment on view public.public_catalog_products is
'Public storefront projection from the existing flattened products columns. Excludes verification_notes and extra_data.';
