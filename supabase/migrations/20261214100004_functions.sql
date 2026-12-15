-- =============================================================================
-- Functions used by the app
-- =============================================================================

-- ---------------------------------------------------------------------------
-- search_products: the catalogue search + filters.
--   * Every word typed must appear somewhere in: name, Bangla name, part number,
--     alternative part number, description, size/specification, company,
--     category, vehicle brand or compatible vehicle models.
--   * Part numbers also match without spaces/dashes ("26544200" finds "2654-4200").
--   * Visitors only ever get published rows; personal_note is always returned
--     as NULL and is never searched.
-- PostgREST lets the app add ordering, paging, counting and embedding on top.
-- ---------------------------------------------------------------------------
create or replace function public.search_products(
  p_query           text    default null,
  p_company         uuid    default null,
  p_category        uuid    default null,
  p_brand           uuid    default null,
  p_model           uuid    default null,
  p_published_only  boolean default false
)
returns setof public.products
language sql
stable
security definer
set search_path = ''
as $$
  with words as (
    select coalesce(array_agg(w), '{}'::text[]) as list
    from unnest(regexp_split_to_array(lower(trim(coalesce(p_query, ''))), '\s+')) as w
    where w <> ''
  )
  select r.*
  from public.products p
  left join public.companies      c on c.id = p.company_id
  left join public.categories     k on k.id = p.category_id
  left join public.vehicle_brands b on b.id = p.vehicle_brand_id
  cross join words
  cross join lateral (
    select lower(concat_ws(' ',
      p.name, p.name_bn, p.part_number, p.alt_part_number, p.description, p.specification,
      c.name, c.name_bn, k.name, k.name_bn, b.name,
      (select string_agg(vb.name || ' ' || vm.name, ' ')
         from public.product_vehicle_models pvm
         join public.vehicle_models vm on vm.id = pvm.vehicle_model_id
         join public.vehicle_brands vb on vb.id = vm.brand_id
        where pvm.product_id = p.id)
    )) as hay
  ) h
  cross join lateral jsonb_populate_record(null::public.products, to_jsonb(p) - 'personal_note') r
  where (p.is_published or (not p_published_only and public.is_admin()))
    and (p_company  is null or p.company_id  = p_company)
    and (p_category is null or p.category_id = p_category)
    and (p_model is null or exists (
          select 1 from public.product_vehicle_models pvm
          where pvm.product_id = p.id and pvm.vehicle_model_id = p_model))
    and (p_brand is null or p.vehicle_brand_id = p_brand or exists (
          select 1 from public.product_vehicle_models pvm
          join public.vehicle_models vm on vm.id = pvm.vehicle_model_id
          where pvm.product_id = p.id and vm.brand_id = p_brand))
    and not exists (
          select 1 from unnest(words.list) as x(word)
          where strpos(h.hay, x.word) = 0
            and strpos(regexp_replace(h.hay, '[\s./-]', '', 'g'),
                       regexp_replace(x.word, '[\s./-]', '', 'g')) = 0)
$$;
revoke all on function public.search_products(text, uuid, uuid, uuid, uuid, boolean) from public;
grant execute on function public.search_products(text, uuid, uuid, uuid, uuid, boolean) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_product_note: admins only — read the private personal note.
-- ---------------------------------------------------------------------------
create or replace function public.get_product_note(p_product_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators can read personal notes' using errcode = '42501';
  end if;
  return (select personal_note from public.products where id = p_product_id);
end;
$$;
revoke all on function public.get_product_note(uuid) from public, anon;
grant execute on function public.get_product_note(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- set_product_vehicle_models: replace a product's compatible models in one step.
-- ---------------------------------------------------------------------------
create or replace function public.set_product_vehicle_models(p_product_id uuid, p_model_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators can edit compatibility' using errcode = '42501';
  end if;
  delete from public.product_vehicle_models
  where product_id = p_product_id
    and vehicle_model_id <> all (coalesce(p_model_ids, '{}'));
  insert into public.product_vehicle_models (product_id, vehicle_model_id)
  select p_product_id, m from unnest(coalesce(p_model_ids, '{}')) as m
  on conflict do nothing;
end;
$$;
revoke all on function public.set_product_vehicle_models(uuid, uuid[]) from public, anon;
grant execute on function public.set_product_vehicle_models(uuid, uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- catalogue_counts: number of PUBLISHED products per company / category /
-- vehicle brand / vehicle model, for the browse sections of the homepage.
-- ---------------------------------------------------------------------------
create or replace function public.catalogue_counts()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with pub as (
    select id, company_id, category_id, vehicle_brand_id
    from public.products where is_published
  ),
  brand_links as (
    select id as product_id, vehicle_brand_id as brand_id from pub where vehicle_brand_id is not null
    union
    select pvm.product_id, vm.brand_id
    from public.product_vehicle_models pvm
    join pub on pub.id = pvm.product_id
    join public.vehicle_models vm on vm.id = pvm.vehicle_model_id
  )
  select jsonb_build_object(
    'total',      (select count(*) from pub),
    'companies',  coalesce((select jsonb_object_agg(company_id, n) from (select company_id, count(*) n from pub where company_id is not null group by 1) x), '{}'),
    'categories', coalesce((select jsonb_object_agg(category_id, n) from (select category_id, count(*) n from pub where category_id is not null group by 1) x), '{}'),
    'brands',     coalesce((select jsonb_object_agg(brand_id, n) from (select brand_id, count(distinct product_id) n from brand_links group by 1) x), '{}'),
    'models',     coalesce((select jsonb_object_agg(vehicle_model_id, n) from (
                     select pvm.vehicle_model_id, count(*) n from public.product_vehicle_models pvm
                     join pub on pub.id = pvm.product_id group by 1) x), '{}')
  );
$$;
grant execute on function public.catalogue_counts() to anon, authenticated;
