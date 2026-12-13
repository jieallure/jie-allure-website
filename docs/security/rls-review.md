# Usulan SQL Supabase · belum diterapkan di server

**Hanya untuk peninjauan.** CI menjalankan blok contoh hanya di PostgreSQL in-memory dengan data sintetis, tanpa koneksi ke server. Tidak ada SQL yang dikirim ke Supabase. Perlu persetujuan tersendiri, backup privat, dan pengujian pada staging. Contoh memakai bentuk tabel datar pada public_catalog_products.sql. schema.sql lama memakai data JSONB. Jangan menjalankan kedua skrip lama sebagai migrasi berurutan. Periksa daftar kolom, dependensi, grant turunan, kepemilikan view, dan kebijakan yang benar-benar terpasang terlebih dahulu.

## Pemeriksaan yang diusulkan untuk administrator

Kueri berikut memeriksa definisi dan hak efektif tanpa membaca isi katalog. Keberadaan TRUNCATE pada server belum dikonfirmasi. RLS tidak membatasi TRUNCATE.

```sql
select c.oid::regclass, c.relrowsecurity, c.relforcerowsecurity,
       pg_get_userbyid(c.relowner) as owner, c.reloptions
from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v');
select tablename, policyname, roles, cmd, permissive, qual, with_check
from pg_policies where schemaname in ('public','storage');
select r, t, has_table_privilege(r,t,'TRUNCATE') as can_truncate,
       has_table_privilege(r,t,'SELECT') as table_read
from unnest(array['anon','authenticated']) as roles(r)
cross join unnest(array['public.products','public.looks','public.outfits','public.admin_users']) as tables(t);
select grantee, table_name, column_name, privilege_type
from information_schema.column_privileges
where table_schema='public' and grantee in ('PUBLIC','anon','authenticated');
select pg_get_viewdef('public.public_catalog_products'::regclass, true);
```

## Contoh transaksi untuk skema datar

Skrip berakhir dengan ROLLBACK. Tinjau di staging setelah persetujuan. Peran pembaca baru harus tanpa anggota aplikasi, tanpa kepemilikan tabel dan tanpa BYPASSRLS. Pemilik migrasi harus dapat memindahkan kepemilikan view ke peran itu. Tipe dan urutan kolom view wajib cocok dengan definisi aktual.

```sql
begin;
revoke truncate on public.products, public.looks, public.outfits, public.admin_users
  from public, anon, authenticated;
-- Terapkan juga untuk setiap pembuat tabel aktual, bukan hanya akun migrasi.
-- Default tingkat skema tidak membatalkan grant global.
alter default privileges revoke truncate on tables from public, anon, authenticated;
alter default privileges in schema public revoke truncate on tables from public, anon, authenticated;

alter table public.products enable row level security;
alter table public.looks enable row level security;
alter table public.outfits enable row level security;
alter table public.admin_users enable row level security;

-- Studio mengakses baris hanya sebagai admin. Audit juga semua policy lain yang permisif.
drop policy if exists "public read published products" on public.products;
revoke all privileges on public.products, public.admin_users from public, anon, authenticated;
-- Cabut pula ACL tiap kolom lama, terpisah dari hak tingkat tabel.
do $$
declare col record;
begin
  for col in select table_name, column_name from information_schema.columns
             where table_schema='public' and table_name in ('products','admin_users')
  loop
    execute format('revoke all privileges (%I) on table public.%I from public, anon, authenticated',
                   col.column_name, col.table_name);
  end loop;
end $$;
grant select, insert, update, delete on public.products to authenticated;
grant select (user_id) on public.admin_users to authenticated;
-- Hanya jika jie_allure_is_admin() telah ditinjau dan pemiliknya tepercaya.
alter function public.jie_allure_is_admin() set search_path = pg_catalog, pg_temp;
revoke execute on function public.jie_allure_is_admin() from public, anon;
grant execute on function public.jie_allure_is_admin() to authenticated;
create policy products_admin_boundary on public.products as restrictive
  for all to authenticated using (public.jie_allure_is_admin())
  with check (public.jie_allure_is_admin());
create policy allowlist_admin_boundary on public.admin_users as restrictive
  for select to authenticated using (public.jie_allure_is_admin());
-- Pertahankan policy permisif pengelolaan admin dan pembacaan allowlist dari schema.sql.
-- Tanpanya, kebijakan restrictive saja tidak memberikan akses.

create role jie_catalog_reader nologin noinherit nobypassrls;
grant usage, create on schema public to jie_catalog_reader;
grant select (id,code,name,brand,category,category_label,price_idr,status,
              image_url,description,gallery,marketplaces,extra_data,is_published)
  on public.products to jie_catalog_reader;
create policy catalog_reader_published on public.products
  for select to jie_catalog_reader using (is_published is true);

create or replace view public.public_catalog_products
with (security_barrier=true, security_invoker=false) as
select p.id, coalesce(nullif(p.code,''),p.id) as code, p.name, p.brand, p.category,
       p.category_label, p.price_idr, coalesce(nullif(p.status,''),'verification_pending') as status,
       p.image_url, p.description,
       coalesce((select jsonb_agg(jsonb_build_object('src',g->>'src','label',g->>'label') order by n)
         from jsonb_array_elements(case when jsonb_typeof(p.gallery)='array' then p.gallery else '[]'::jsonb end)
         with ordinality as images(g,n) where g->>'src' is not null),'[]'::jsonb) as gallery,
       (select jsonb_object_agg(shop,jsonb_build_object(
         'affiliate_url',p.marketplaces->shop->>'affiliate_url',
         'product_url',p.marketplaces->shop->>'product_url',
         'stock_status',p.marketplaces->shop->>'stock_status'))
         from unnest(array['shopee','tokopedia','tiktok_shop']) as shops(shop)) as marketplaces,
       case when jsonb_typeof(p.extra_data->'sizes')='array' then p.extra_data->'sizes'
            else '[]'::jsonb end as sizes, p.is_published,
       case when jsonb_typeof(p.extra_data->'list_price_idr')='number'
            then p.extra_data->'list_price_idr' end as list_price_idr
from public.products p where p.is_published is true;
alter view public.public_catalog_products owner to jie_catalog_reader;
revoke create on schema public from jie_catalog_reader;
revoke all privileges on public.public_catalog_products from public, anon, authenticated;
grant select on public.public_catalog_products to anon, authenticated;
rollback;
```

Target PostgreSQL 15+. Fungsi admin harus tetap memakai nama lengkap public.admin_users dan auth.uid(), tanpa SQL dinamis dan tanpa rekursi policy. Batasi keanggotaan role dan periksa apakah PUBLIC memiliki CREATE pada schema. Untuk pemisahan hak kolom lebih ketat, pindahkan operasi Studio ke API admin khusus sebelum mencabut seluruh hak tabel authenticated. REVOKE satu kolom saja tidak efektif bila grant tabel masih ada.

## Tahap editorial dan Storage

- Siapkan view public_looks dan public_outfits dengan peran pembaca terbatas, syarat is_published, tambahan publication_status = 'ready' untuk looks, dan proyeksi eksplisit untuk setiap item, galeri serta marketplace. Jangan kembalikan extra_data atau data mentah. Ubah klien editorial dan pemeriksaan CI ke view tersebut sebelum menutup pembacaan tabel lama.
- Sesudah peralihan, gunakan pola berikut untuk kedua tabel. Hapus pula grant kolom terpisah seperti pada contoh produk. Pertahankan policy permisif khusus admin dan tambahkan pembatas restrictive untuk authenticated. Jangan menutup akses sebelum klien dan Studio diuji.

```sql
begin;
revoke all privileges on public.looks, public.outfits from public, anon;
drop policy if exists "public read published looks" on public.looks;
drop policy if exists "public read published outfits" on public.outfits;
create policy looks_admin_boundary on public.looks as restrictive for all to authenticated
  using (public.jie_allure_is_admin()) with check (public.jie_allure_is_admin());
create policy outfits_admin_boundary on public.outfits as restrictive for all to authenticated
  using (public.jie_allure_is_admin()) with check (public.jie_allure_is_admin());
rollback;
```

- Simpan draf media di bucket privat terpisah. Bucket publik hanya untuk salinan yang telah disetujui. Jangan mengubah URL foto aktif saat memindahkan media internal.
- Sebelum produksi, periksa kembali hak efektif anon, authenticated nonadmin, admin dan role pemilik. Pastikan kedua role aplikasi tidak memiliki TRUNCATE, baris nonpublik tidak tampil, atribut komisi dan catatan tidak tersedia lewat REST publik, Studio admin tetap bekerja, dan pemeriksaan sinkronisasi lulus. Jangan menguji TRUNCATE dengan menjalankannya.
