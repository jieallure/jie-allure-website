-- JIE ALLURE product image storage
-- Run this once in Supabase SQL Editor after the admin_users table and
-- public.jie_allure_is_admin() function from schema.sql are available.
-- Public visitors can read images; only authenticated admins can write them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jie-allure-products',
  'jie-allure-products',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can view JIE ALLURE product images" on storage.objects;
create policy "public can view JIE ALLURE product images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'jie-allure-products');

drop policy if exists "JIE ALLURE admins can upload images" on storage.objects;
create policy "JIE ALLURE admins can upload images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'jie-allure-products'
  and public.jie_allure_is_admin()
);

drop policy if exists "JIE ALLURE admins can update images" on storage.objects;
create policy "JIE ALLURE admins can update images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'jie-allure-products'
  and public.jie_allure_is_admin()
)
with check (
  bucket_id = 'jie-allure-products'
  and public.jie_allure_is_admin()
);

drop policy if exists "JIE ALLURE admins can delete images" on storage.objects;
create policy "JIE ALLURE admins can delete images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'jie-allure-products'
  and public.jie_allure_is_admin()
);
