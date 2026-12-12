-- JIE ALLURE public product projection
-- The canonical schema stores complete catalog objects in products.data JSONB.
-- Expose storefront-safe fields only; admin-only notes and metadata stay private.
-- This view intentionally includes all catalog records so the storefront can show
-- review/pending items without exposing admin-only fields.

create or replace view public.public_catalog_products
with (security_barrier = true)
as
select
  p.id,
  coalesce(nullif(p.data ->> 'code', ''), p.id) as code,
  p.data ->> 'name' as name,
  p.data ->> 'brand' as brand,
  p.data ->> 'category' as category,
  p.data ->> 'category_label' as category_label,
  case
    when coalesce(p.data ->> 'price_idr', '') ~ '^[0-9]+(\\.[0-9]+)?$'
      then (p.data ->> 'price_idr')::numeric
    else null
  end as price_idr,
  coalesce(nullif(p.data ->> 'status', ''), p.publication_status, 'verification_pending') as status,
  p.data ->> 'image_url' as image_url,
  p.data ->> 'description' as description,
  case when jsonb_typeof(p.data -> 'gallery') = 'array'
    then p.data -> 'gallery' else '[]'::jsonb end as gallery,
  case when jsonb_typeof(p.data -> 'marketplaces') = 'object'
    then p.data -> 'marketplaces' else '{}'::jsonb end as marketplaces,
  case when jsonb_typeof(p.data -> 'sizes') = 'array'
    then p.data -> 'sizes' else '[]'::jsonb end as sizes
from public.products as p;

grant usage on schema public to anon, authenticated;
grant select on public.public_catalog_products to anon, authenticated;

comment on view public.public_catalog_products is
'Public storefront projection from products.data JSONB. Excludes verification_notes and other admin-only fields.';
