-- =============================================================================
-- Default companies, categories, vehicle brands and models.
-- Safe to run more than once (existing names are left untouched).
-- Everything here can be edited or removed later in the admin panel.
-- =============================================================================

insert into public.companies (name, sort_order) values
  ('TATA Motors', 10), ('Ashok Leyland', 20), ('TVS', 30), ('WABCO', 40),
  ('Bosch', 50), ('Gulf', 60), ('Other', 999)
on conflict ((lower(name))) do nothing;

insert into public.categories (name, name_bn, sort_order) values
  ('Engine Parts',          'ইঞ্জিন পার্টস',          10),
  ('Brake System',          'ব্রেক সিস্টেম',          20),
  ('Clutch System',         'ক্লাচ সিস্টেম',          30),
  ('Gearbox Parts',         'গিয়ারবক্স পার্টস',        40),
  ('Suspension Parts',      'সাসপেনশন পার্টস',        50),
  ('Steering Parts',        'স্টিয়ারিং পার্টস',        60),
  ('Electrical Parts',      'ইলেকট্রিক্যাল পার্টস',    70),
  ('Filters',               'ফিল্টার',                80),
  ('Lubricants',            'লুব্রিকেন্ট',             90),
  ('Cooling System',        'কুলিং সিস্টেম',          100),
  ('Cabin Parts',           'কেবিন পার্টস',           110),
  ('Glass',                 'গ্লাস',                  120),
  ('Body Parts',            'বডি পার্টস',             130),
  ('Bearings',              'বিয়ারিং',                140),
  ('Air Compressor Parts',  'এয়ার কম্প্রেসর পার্টস',   150),
  ('Accessories',           'এক্সেসরিজ',              160),
  ('Other',                 'অন্যান্য',               999)
on conflict ((lower(name))) do nothing;

insert into public.vehicle_brands (name, sort_order) values
  ('TATA', 10), ('Ashok Leyland', 20), ('Other', 999)
on conflict ((lower(name))) do nothing;

insert into public.vehicle_models (brand_id, name, sort_order)
select b.id, m.name, m.sort_order
from (values
  ('TATA', '1615', 10), ('TATA', '1618', 20), ('TATA', '2518', 30), ('TATA', '3118', 40),
  ('Ashok Leyland', '1616 IL', 10), ('Ashok Leyland', '1613', 20), ('Ashok Leyland', 'Partner', 30),
  ('Ashok Leyland', 'Dost', 40), ('Ashok Leyland', 'Dost+', 50)
) as m(brand, name, sort_order)
join public.vehicle_brands b on lower(b.name) = lower(m.brand)
on conflict (brand_id, (lower(name))) do nothing;
