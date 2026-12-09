-- JIE ALLURE Supabase schema
-- Safe to run more than once. Does not import or overwrite existing JSON catalog data.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  data jsonb not null,
  publication_status text not null default 'verification_pending',
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.looks (
  id text primary key,
  data jsonb not null,
  publication_status text not null default 'visual_pending',
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.outfits (
  id text primary key,
  data jsonb not null,
  publication_status text not null default 'visual_pending',
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create or replace function public.jie_allure_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.looks enable row level security;
alter table public.outfits enable row level security;

drop policy if exists "admins can read admin allowlist" on public.admin_users;
create policy "admins can read admin allowlist"
on public.admin_users for select to authenticated
using (public.jie_allure_is_admin());

drop policy if exists "public read published products" on public.products;
create policy "public read published products"
on public.products for select to anon, authenticated
using (is_published = true);

drop policy if exists "admins manage products" on public.products;
create policy "admins manage products"
on public.products for all to authenticated
using (public.jie_allure_is_admin())
with check (public.jie_allure_is_admin());

drop policy if exists "public read published looks" on public.looks;
create policy "public read published looks"
on public.looks for select to anon, authenticated
using (is_published = true);

drop policy if exists "admins manage looks" on public.looks;
create policy "admins manage looks"
on public.looks for all to authenticated
using (public.jie_allure_is_admin())
with check (public.jie_allure_is_admin());

drop policy if exists "public read published outfits" on public.outfits;
create policy "public read published outfits"
on public.outfits for select to anon, authenticated
using (is_published = true);

drop policy if exists "admins manage outfits" on public.outfits;
create policy "admins manage outfits"
on public.outfits for all to authenticated
using (public.jie_allure_is_admin())
with check (public.jie_allure_is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.products, public.looks, public.outfits to anon, authenticated;
grant insert, update, delete, select on public.products, public.looks, public.outfits to authenticated;
grant select on public.admin_users to authenticated;
