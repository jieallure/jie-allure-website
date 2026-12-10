-- Preserve catalog fields that are not represented by the Studio's indexed columns.
-- Safe to run repeatedly; existing product, look, and outfit rows are not overwritten.
alter table public.products add column if not exists extra_data jsonb not null default '{}'::jsonb;
alter table public.looks add column if not exists extra_data jsonb not null default '{}'::jsonb;
alter table public.outfits add column if not exists extra_data jsonb not null default '{}'::jsonb;
