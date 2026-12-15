-- =============================================================================
-- Security: privileges + Row Level Security
--   * Visitors (anon) can READ companies, categories, vehicles and PUBLISHED products.
--   * Only active admins (admin_profiles) can create, edit or delete.
--   * products.personal_note can never be read through the API directly;
--     admins read it with public.get_product_note().
-- =============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_profiles ap
    where ap.id = (select auth.uid()) and ap.is_active
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Privileges (RLS below decides which ROWS; these decide tables/columns)
-- ---------------------------------------------------------------------------
revoke all on table
  public.admin_profiles, public.companies, public.categories, public.vehicle_brands,
  public.vehicle_models, public.products, public.product_vehicle_models
from anon, authenticated;

grant select on table public.companies, public.categories, public.vehicle_brands,
                      public.vehicle_models, public.product_vehicle_models
  to anon, authenticated;
grant insert, update, delete on table public.companies, public.categories, public.vehicle_brands,
                      public.vehicle_models, public.product_vehicle_models
  to authenticated;

-- products: every column EXCEPT personal_note is readable.
grant select (
  id, name, name_bn, company_id, category_id, part_number, alt_part_number, description,
  specification, price, vehicle_brand_id, image_path, availability, is_published,
  created_by, created_at, updated_at
) on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

grant select on table public.admin_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.admin_profiles         enable row level security;
alter table public.companies              enable row level security;
alter table public.categories             enable row level security;
alter table public.vehicle_brands         enable row level security;
alter table public.vehicle_models         enable row level security;
alter table public.products               enable row level security;
alter table public.product_vehicle_models enable row level security;

drop policy if exists "admin_profiles: read own or admin" on public.admin_profiles;
create policy "admin_profiles: read own or admin" on public.admin_profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

do $$
declare t text;
begin
  foreach t in array array['companies','categories','vehicle_brands','vehicle_models']
  loop
    execute format('drop policy if exists "%1$s: public read" on public.%1$I', t);
    execute format('create policy "%1$s: public read" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "%1$s: admin insert" on public.%1$I', t);
    execute format('create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('drop policy if exists "%1$s: admin update" on public.%1$I', t);
    execute format('create policy "%1$s: admin update" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('drop policy if exists "%1$s: admin delete" on public.%1$I', t);
    execute format('create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end$$;

drop policy if exists "products: read published or admin" on public.products;
create policy "products: read published or admin" on public.products
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists "products: admin insert" on public.products;
create policy "products: admin insert" on public.products
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "products: admin update" on public.products;
create policy "products: admin update" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "products: admin delete" on public.products;
create policy "products: admin delete" on public.products
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists "product_vehicle_models: read with product" on public.product_vehicle_models;
create policy "product_vehicle_models: read with product" on public.product_vehicle_models
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));

drop policy if exists "product_vehicle_models: admin insert" on public.product_vehicle_models;
create policy "product_vehicle_models: admin insert" on public.product_vehicle_models
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "product_vehicle_models: admin delete" on public.product_vehicle_models;
create policy "product_vehicle_models: admin delete" on public.product_vehicle_models
  for delete to authenticated using ((select public.is_admin()));
