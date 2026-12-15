-- =============================================================================
-- HF Truck Spare Parts — Digital Parts Notebook
-- Schema. Information only: there are NO stock, quantity, sales or accounting tables.
-- Tables: companies, categories, vehicle_brands, vehicle_models, products,
--         product_vehicle_models, admin_profiles
-- =============================================================================

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- admin_profiles — users allowed to manage the notebook (linked to auth.users)
-- Rows are created ONLY via SQL in the dashboard (see supabase/admin-setup.sql).
-- ---------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists admin_profiles_email_key on public.admin_profiles (lower(email));

-- ---------------------------------------------------------------------------
-- companies — TATA Motors, Ashok Leyland, Bosch …
-- ---------------------------------------------------------------------------
create table if not exists public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  name_bn     text check (name_bn is null or length(name_bn) <= 160),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists companies_name_key on public.companies (lower(name));

-- ---------------------------------------------------------------------------
-- categories — Engine Parts, Brake System …
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  name_bn     text check (name_bn is null or length(name_bn) <= 160),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists categories_name_key on public.categories (lower(name));

-- ---------------------------------------------------------------------------
-- vehicle_brands — TATA, Ashok Leyland …
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_brands (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists vehicle_brands_name_key on public.vehicle_brands (lower(name));

-- ---------------------------------------------------------------------------
-- vehicle_models — 1615, 2518, 1616 IL, Dost+ …
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_models (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid not null references public.vehicle_brands (id) on delete restrict,
  name        text not null check (length(trim(name)) between 1 and 120),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists vehicle_models_brand_name_key on public.vehicle_models (brand_id, lower(name));
create index if not exists vehicle_models_brand_id_idx on public.vehicle_models (brand_id);

-- ---------------------------------------------------------------------------
-- products — one notebook entry per spare part
-- availability is an informational note only (never a quantity).
-- personal_note is private: hidden from the public by column privileges.
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (length(trim(name)) between 1 and 200),
  name_bn           text check (name_bn is null or length(name_bn) <= 300),
  company_id        uuid references public.companies (id) on delete restrict,
  category_id       uuid references public.categories (id) on delete restrict,
  part_number       text check (part_number is null or length(part_number) <= 80),
  alt_part_number   text check (alt_part_number is null or length(alt_part_number) <= 200),
  description       text check (description is null or length(description) <= 5000),
  specification     text check (specification is null or length(specification) <= 500),
  price             numeric(12, 2) check (price is null or price >= 0),
  vehicle_brand_id  uuid references public.vehicle_brands (id) on delete restrict,
  image_path        text check (image_path is null or length(image_path) <= 500),
  personal_note     text check (personal_note is null or length(personal_note) <= 5000),
  availability      text not null default 'unknown'
                    check (availability in ('available', 'not_available', 'unknown')),
  is_published      boolean not null default true,
  created_by        uuid references auth.users (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists products_company_id_idx  on public.products (company_id);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_brand_id_idx    on public.products (vehicle_brand_id);
create index if not exists products_created_at_idx  on public.products (created_at desc);
create index if not exists products_name_idx        on public.products (lower(name));
create index if not exists products_price_idx       on public.products (price);

-- ---------------------------------------------------------------------------
-- product_vehicle_models — one product fits many models
-- ---------------------------------------------------------------------------
create table if not exists public.product_vehicle_models (
  product_id        uuid not null references public.products (id) on delete cascade,
  vehicle_model_id  uuid not null references public.vehicle_models (id) on delete restrict,
  primary key (product_id, vehicle_model_id)
);
create index if not exists product_vehicle_models_model_idx on public.product_vehicle_models (vehicle_model_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['admin_profiles','companies','categories','vehicle_brands','vehicle_models','products']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end$$;
