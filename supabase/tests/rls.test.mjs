// Applies supabase/migrations to a throwaway Postgres with minimal Supabase stubs
// (auth.users, auth.uid(), storage, anon/authenticated roles) and checks
// security, privacy of personal notes, search, defaults and constraints.
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = process.argv[2] ?? '../..'
const dir = path.join(os.tmpdir(), 'pgdata-' + Date.now())
const db = new EmbeddedPostgres({ databaseDir: dir, user: 'postgres', password: 'pw', port: 55432, persistent: false })
await db.initialise()
await db.start()
const c = new pg.Client({ host: 'localhost', port: 55432, user: 'postgres', password: 'pw', database: 'postgres' })
await c.connect()

let pass = 0, fail = 0
const ok = (n) => { pass++; console.log('  PASS', n) }
const bad = (n, e) => { fail++; console.log('  FAIL', n, e ?? '') }
const check = (n, cond, info) => (cond ? ok(n) : bad(n, info))

await c.query(`
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated;
create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
create schema storage; grant usage on schema storage to anon, authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated;
`)

const migDir = path.join(root, 'supabase/migrations')
const files = fs.readdirSync(migDir).sort()
for (const f of files) {
  try { await c.query(fs.readFileSync(path.join(migDir, f), 'utf8')); ok('migration ' + f) }
  catch (e) { bad('migration ' + f, e.message); process.exit(1) }
}
for (const f of files) {
  try { await c.query(fs.readFileSync(path.join(migDir, f), 'utf8')); ok('re-run ' + f) }
  catch (e) { bad('re-run ' + f, e.message) }
}

const count = async (sql) => Number((await c.query(sql)).rows[0].n)
check('7 default companies', (await count('select count(*) n from companies')) === 7)
check('17 default categories', (await count('select count(*) n from categories')) === 17)
check('3 default vehicle brands', (await count('select count(*) n from vehicle_brands')) === 3)
check('9 default vehicle models', (await count('select count(*) n from vehicle_models')) === 9)
const tables = (await c.query(`select string_agg(table_name, ',' order by table_name) t from information_schema.tables where table_schema='public'`)).rows[0].t
check('only the 7 notebook tables exist', tables === 'admin_profiles,categories,companies,product_vehicle_models,products,vehicle_brands,vehicle_models', tables)
const cols = (await c.query(`select string_agg(column_name, ',') t from information_schema.columns where table_schema='public' and table_name='products'`)).rows[0].t
check('no quantity/stock columns', !/qty|quantity|stock/i.test(cols), cols)

const admin = (await c.query(`insert into auth.users(email) values ('owner@example.com') returning id`)).rows[0].id
const stranger = (await c.query(`insert into auth.users(email) values ('stranger@example.com') returning id`)).rows[0].id
await c.query(fs.readFileSync(path.join(root, 'supabase/admin-setup.sql'), 'utf8')); ok('admin-setup.sql')

async function as(role, uid, sql, params) {
  await c.query('begin')
  try {
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? ''])
    await c.query(`set local role ${role}`)
    const r = await c.query(sql, params)
    await c.query('commit')
    return r
  } catch (e) { await c.query('rollback'); throw e }
}
const expectFail = async (n, fn) => { try { await fn(); bad(n, 'expected failure') } catch { ok(n) } }
const expectOk = async (n, fn) => { try { const r = await fn(); ok(n); return r } catch (e) { bad(n, e.message) } }

const id = async (table, name) => (await c.query(`select id from ${table} where name = $1`, [name])).rows[0].id
const bosch = await id('companies', 'Bosch')
const tataCo = await id('companies', 'TATA Motors')
const brake = await id('categories', 'Brake System')
const filters = await id('categories', 'Filters')
const tata = await id('vehicle_brands', 'TATA')
const al = await id('vehicle_brands', 'Ashok Leyland')
const m1615 = await id('vehicle_models', '1615')
const m2518 = await id('vehicle_models', '2518')
const dost = await id('vehicle_models', 'Dost+')

const ins = `insert into products (name, name_bn, company_id, category_id, part_number, alt_part_number, description, specification, price, vehicle_brand_id, personal_note, availability, is_published)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`
const p1 = (await expectOk('admin adds product', () => as('authenticated', admin, ins,
  ['Front Brake Pad Set', 'সামনের ব্রেক প্যাড', bosch, brake, '2654-4200-0101', 'BP1615F, 265442000101', 'Heavy duty', '4 pcs / axle', 2450, tata, 'Buy from Karim bhai, Chittagong — cost 1900', 'available', true]))).rows[0].id
const p2 = (await as('authenticated', admin, ins,
  ['Oil Filter', null, tataCo, filters, 'OF-6BT', null, null, null, 650, null, 'secret supplier note', 'unknown', true])).rows[0].id
const p3 = (await as('authenticated', admin, ins,
  ['Hidden Draft Part', null, null, null, 'HID-1', null, null, null, null, null, null, 'not_available', false])).rows[0].id
await expectOk('admin sets compatible models', () => as('authenticated', admin, `select set_product_vehicle_models($1, $2::uuid[])`, [p1, [m1615, m2518]]))
await as('authenticated', admin, `select set_product_vehicle_models($1, $2::uuid[])`, [p2, [dost]])
check('compat stored', (await count(`select count(*) n from product_vehicle_models where product_id='${p1}'`)) === 2)

// ---- constraints
await expectFail('invalid availability rejected', () => as('authenticated', admin, `insert into products(name, availability) values ('x','in_stock')`))
await expectFail('negative price rejected', () => as('authenticated', admin, `insert into products(name, price) values ('x', -5)`))
await expectFail('empty name rejected', () => as('authenticated', admin, `insert into products(name) values ('   ')`))
await expectFail('delete company in use blocked', () => as('authenticated', admin, `delete from companies where id=$1`, [bosch]))
await expectFail('delete model in use blocked', () => as('authenticated', admin, `delete from vehicle_models where id=$1`, [m1615]))
await expectFail('duplicate category name rejected', () => as('authenticated', admin, `insert into categories(name) values ('brake system')`))
await expectOk('admin adds custom category', () => as('authenticated', admin, `insert into categories(name) values ('Tyres')`))
await expectOk('admin adds custom vehicle model', () => as('authenticated', admin, `insert into vehicle_models(brand_id, name) values ($1, '4018')`, [tata]))

// ---- personal note privacy
await expectFail('anon cannot select personal_note', () => as('anon', null, `select personal_note from products`))
await expectFail('anon cannot select * (includes note)', () => as('anon', null, `select * from products`))
await expectFail('non-admin cannot read note via RPC', () => as('authenticated', stranger, `select get_product_note($1)`, [p1]))
await expectFail('anon cannot call get_product_note', () => as('anon', null, `select get_product_note($1)`, [p1]))
const note = (await as('authenticated', admin, `select get_product_note($1) n`, [p1])).rows[0].n
check('admin reads note via RPC', note?.startsWith('Buy from Karim'))
await expectOk('admin updates note', () => as('authenticated', admin, `update products set personal_note='updated' where id=$1`, [p1]))
const viaSearch = (await as('anon', null, `select personal_note from search_products()`)).rows
check('search_products never returns notes', viaSearch.every((r) => r.personal_note === null))
check('notes are not searchable', (await as('anon', null, `select id from search_products('secret')`)).rowCount === 0)

// ---- visibility
const anonRows = (await as('anon', null, `select part_number from products`)).rows.map((r) => r.part_number)
check('anon sees only published products', anonRows.length === 2 && !anonRows.includes('HID-1'), anonRows)
check('anon search hides drafts', (await as('anon', null, `select id from search_products()`)).rowCount === 2)
check('admin search includes drafts', (await as('authenticated', admin, `select id from search_products()`)).rowCount === 3)
check('admin search published-only flag', (await as('authenticated', admin, `select id from search_products(p_published_only => true)`)).rowCount === 2)
check('stranger search hides drafts', (await as('authenticated', stranger, `select id from search_products()`)).rowCount === 2)
check('anon sees compat of published only', (await as('anon', null, `select count(*) n from product_vehicle_models`)).rows[0].n === '3')

// ---- search behaviour
const s = async (q, extra = '') => (await as('anon', null, `select name from search_products($1${extra})`, [q])).rows.map((r) => r.name)
check('search by name', (await s('brake pad')).join() === 'Front Brake Pad Set')
check('search by Bangla name', (await s('ব্রেক')).join() === 'Front Brake Pad Set')
check('search by part number', (await s('2654-4200')).join() === 'Front Brake Pad Set')
check('search part number ignoring dashes', (await s('26544200')).join() === 'Front Brake Pad Set')
check('search by alternative part number', (await s('bp1615f')).join() === 'Front Brake Pad Set')
check('search by company', (await s('bosch')).join() === 'Front Brake Pad Set')
check('search by category', (await s('filters')).join() === 'Oil Filter')
check('search by vehicle model', (await s('dost+')).join() === 'Oil Filter')
check('search by brand + model words', (await s('tata 2518')).join() === 'Front Brake Pad Set')
check('search by description/spec', (await s('axle')).join() === 'Front Brake Pad Set')
check('search is case-insensitive', (await s('OIL')).join() === 'Oil Filter')
check('search with % is literal', (await s('%')).length === 0)
check('empty search returns all published', (await s('')).length === 2)
const f = async (args) => (await as('anon', null, `select name from search_products(${args})`)).rows.map((r) => r.name)
check('filter company', (await f(`p_company => '${tataCo}'`)).join() === 'Oil Filter')
check('filter category', (await f(`p_category => '${brake}'`)).join() === 'Front Brake Pad Set')
check('filter brand via product brand', (await f(`p_brand => '${tata}'`)).join() === 'Front Brake Pad Set')
check('filter brand via compatible model', (await f(`p_brand => '${al}'`)).join() === 'Oil Filter')
check('filter model', (await f(`p_model => '${m2518}'`)).join() === 'Front Brake Pad Set')

// ---- counts
const counts = (await as('anon', null, `select catalogue_counts() j`)).rows[0].j
check('counts total = published', counts.total === 2, JSON.stringify(counts))
check('counts per category', counts.categories[brake] === 1 && counts.categories[filters] === 1)
check('counts per brand (product brand + models)', counts.brands[tata] === 1 && counts.brands[al] === 1, JSON.stringify(counts.brands))
check('counts per model', counts.models[m1615] === 1 && counts.models[dost] === 1)

// ---- write protection
await expectFail('anon cannot insert product', () => as('anon', null, `insert into products(name) values ('x')`))
await expectFail('anon cannot insert company', () => as('anon', null, `insert into companies(name) values ('x')`))
await expectFail('non-admin cannot insert product', () => as('authenticated', stranger, `insert into products(name) values ('x')`))
await expectFail('non-admin cannot promote self', () => as('authenticated', stranger, `insert into admin_profiles(id,email) values ($1,'s@x.com')`, [stranger]))
check('non-admin update affects 0 rows', (await as('authenticated', stranger, `update products set price=1`)).rowCount === 0)
check('non-admin delete affects 0 rows', (await as('authenticated', stranger, `delete from products`)).rowCount === 0)
await expectFail('non-admin cannot set compat', () => as('authenticated', stranger, `select set_product_vehicle_models($1, '{}')`, [p1]))
await expectFail('anon cannot read admin_profiles', () => as('anon', null, `select id from admin_profiles`))

// ---- storage
await expectOk('admin uploads image', () => as('authenticated', admin, `insert into storage.objects(bucket_id,name) values ('product-images','x.jpg')`))
await expectFail('non-admin upload rejected', () => as('authenticated', stranger, `insert into storage.objects(bucket_id,name) values ('product-images','y.jpg')`))
await expectFail('anon upload rejected', () => as('anon', null, `insert into storage.objects(bucket_id,name) values ('product-images','z.jpg')`))
check('admin deletes image', (await as('authenticated', admin, `delete from storage.objects returning id`)).rowCount === 1)

// ---- deactivation + cascade
await c.query(`update admin_profiles set is_active=false where id=$1`, [admin])
await expectFail('deactivated admin loses write access', () => as('authenticated', admin, `insert into companies(name) values ('Later')`))
await c.query(`update admin_profiles set is_active=true where id=$1`, [admin])
check('admin deletes product', (await as('authenticated', admin, `delete from products where id=$1 returning id`, [p1])).rowCount === 1)
check('compat rows cascade-deleted', (await count(`select count(*) n from product_vehicle_models where product_id='${p1}'`)) === 0)
void p3

console.log(`\n${pass} passed, ${fail} failed`)
await c.end(); await db.stop()
process.exit(fail ? 1 : 0)
