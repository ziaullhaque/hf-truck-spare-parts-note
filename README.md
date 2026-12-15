# HF Truck Spare Parts — Digital Parts Notebook

**HF Truck Spare Parts** (Hamza & Feni Auto Center), Mahipal, Feni, Bangladesh.

This website replaces the physical spare-parts notebook. It is used to **save, organise, search and view** truck spare-parts information and prices.

> **This is not stock or inventory software.** There are no quantities, stock in/out, purchases, sales, POS, customers, suppliers, invoices or accounting, and no tables for them. "Availability" is only an informational note: Available / Not Available / Unknown.

| Home | Product (notebook entry) |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Product](docs/screenshots/product.png) |
| **Product entry form** | **Mobile** |
| ![Form](docs/screenshots/product-form.png) | ![Mobile](docs/screenshots/mobile.png) |

<sub>Screenshots use sample data.</sub>

---

## What the website does

### A. Public parts catalogue (no login)
- **Home page**: logo, business name, alternative name, location, a large search bar, and the latest parts.
- **Browse by company** (TATA Motors, Ashok Leyland, TVS, WABCO, Bosch, Gulf, Other), each with a part count.
- **Browse by category**: 17 categories with Bangla names and counts. Each category opens its own product list.
- **Browse by vehicle**: TATA 1615 / 1618 / 2518 / 3118, Ashok Leyland 1616 IL / 1613 / Partner / Dost / Dost+, and more.
- **All Parts** page:
  - **search** across product name, Bangla name, part number, alternative part number, company, category, vehicle brand/model, description and size/specification. Part numbers match with or without spaces or dashes, so `26544200` finds `2654 4200`.
  - **filters**: company, category, vehicle brand, vehicle model
  - **sorting**: newest, A–Z, price low→high, price high→low
  - **card view** or **list view**
- **Product page** laid out like a notebook entry. It shows the photo, names, price, part numbers, company, category, size/spec, vehicle brand, compatible models, availability and description, with:
  - **Copy part number**
  - **Copy product information** (WhatsApp-ready text)
  - **Print** (clean printout with your letterhead)
  - **Edit** (only visible to signed-in admins)
- Mobile-first: works on phones, tablets and desktops.
- Visitors can only **view**. The database itself blocks any add, edit or delete from them.

### B. Admin panel (login required) — `/admin`
- **Overview**: number of saved products, categories, companies and vehicle models, plus recently updated parts.
- **Products**: search, filter, edit, delete, hide or show on the website.
- **Product entry form**:
  1. product name (required)
  2. Bangla name
  3. company
  4. category
  5. part number
  6. alternative part number
  7. description
  8. size / specification
  9. price (BDT)
  10. vehicle brand
  11. compatible vehicle models (several can be ticked)
  12. product photo (camera or gallery; large photos are resized automatically)
  13. **personal note**
  14. availability note
- **Personal notes are private.** The database never sends them to visitors. Only admins can read them, on the product page and in the edit form.
- **Companies, Categories, Vehicles**: add, edit and remove entries, plus custom ones. Anything still used by a product cannot be deleted by accident.
- **Account**: change password. Password reset by email is also available from the login page.

---

## Tech stack

React 19 + TypeScript + Vite · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide icons · Supabase (Postgres, Auth, Storage) · Netlify.
Fonts: **Inter** (English) and **Hind Siliguri** (Bangla), bundled with the app.
Colours: navy `#10294A`, royal blue `#2563EB`, soft white `#F8FAFC`.

```
supabase/
  migrations/
    20261214100001_schema.sql        7 tables, relationships, constraints, indexes
    20261214100002_security.sql      Row Level Security + private-note column protection
    20261214100003_storage.sql       "product-images" bucket + upload rules
    20261214100004_functions.sql     search, counts, private note, vehicle links
    20261214100005_default_data.sql  default companies, categories, vehicles
  admin-setup.sql                    one-time: make your login an admin
  tests/rls.test.mjs                 79 automated database checks
src/
  pages/public/                      Home, All Parts, Product page
  pages/admin/                       Overview, Products, Product form, Companies, Categories, Vehicles, Account
  components/                        UI (shadcn/ui), layout, product cards, filters, photo field
  lib/api/                           all Supabase calls
```

**Database tables (only these 7):** `products`, `companies`, `categories`, `vehicle_brands`, `vehicle_models`, `product_vehicle_models`, `admin_profiles`. Product photos live in Supabase Storage.

---

## Setup — step by step

### 1. Supabase project
1. Create a free project at <https://supabase.com/dashboard>. Choose the **Singapore** region (closest to Bangladesh).
2. Open **Project Settings → API Keys** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`, or the legacy `anon` key) → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - ⚠️ Never copy the **secret / service_role** key into this project. If you do, the app refuses to start.

### 2. Create the database
Open **SQL Editor → New query**, then paste and **Run** each file in order:

1. `supabase/migrations/20261214100001_schema.sql`
2. `supabase/migrations/20261214100002_security.sql`
3. `supabase/migrations/20261214100003_storage.sql`
4. `supabase/migrations/20261214100004_functions.sql`
5. `supabase/migrations/20261214100005_default_data.sql`

Each should say *Success*. You can run them again safely.

*(With the Supabase CLI you can instead run `npx supabase link --project-ref <ref>` and then `npx supabase db push`.)*

> If you already ran the SQL files from the **earlier version** of this project (the `20261214000001…` files), start from a clean database first: create a new Supabase project, or run `drop table if exists public.product_images, public.product_vehicle_models, public.products, public.vehicle_models, public.vehicle_brands, public.categories, public.companies, public.admin_profiles cascade;` and then the 5 files above.

### 3. Turn off public sign-up
**Authentication → Sign In / Providers** → switch **off** "Allow new users to sign up". Keep **Email** enabled.

### 4. Create your admin login
1. **Authentication → Users → Add user → Create new user.** Enter your email and a strong password, and tick **Auto Confirm User**.
2. **SQL Editor:** open `supabase/admin-setup.sql`, change `owner@example.com` to your email, and **Run**. It should show one row.

### 5. Run on your computer (optional)
Requires Node.js 20.19+ or 22+.
```bash
npm install
cp .env.example .env.local     # paste your URL + publishable key
npm run dev                    # http://localhost:5173
```

### 6. Publish on Netlify (via GitHub)
1. Push this folder to a GitHub repository.
2. Netlify → **Add new site → Import an existing project → GitHub** → choose the repo. Build settings come from `netlify.toml` (`npm run build`, publish `dist`, SPA routing, security headers).
3. **Site configuration → Environment variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_BUSINESS_PHONE` (optional, shows a "Call to ask" button, e.g. `+8801XXXXXXXXX`)
4. **Deploy.** Every push to GitHub redeploys automatically. After changing a variable, use **Trigger deploy → Clear cache and deploy site**.
5. Back in Supabase, **Authentication → URL Configuration**:
   - **Site URL** = your Netlify address
   - add `https://<your-site>.netlify.app/reset-password` to **Redirect URLs**

---

## Managing admins
```sql
-- add another admin (create the login under Authentication → Users first)
insert into public.admin_profiles (id, email, full_name)
select id, email, 'Name' from auth.users where lower(email) = lower('person@example.com');

-- block an admin immediately (login stays, all editing stops)
update public.admin_profiles set is_active = false where lower(email) = lower('person@example.com');
```

## Security summary
- The browser only ever has the **publishable** key. Every permission is enforced by the database (Row Level Security), not just hidden in the UI.
- Visitors can read companies, categories, vehicles and **published** products only. Products you untick from "Show on website" are invisible to them.
- Only active rows in `admin_profiles` can add, edit or delete anything, and nobody can make themselves an admin through the website.
- `personal_note` is blocked by column permissions. It is never returned to visitors and never matched by public search.
- Photos: anyone can view them; only admins can upload or delete. Limit 5 MB; JPG, PNG, WebP or AVIF only.

## Checks
```bash
npm run typecheck && npm run lint && npm run build     # frontend
cd supabase/tests && npm install && npm test           # database: "79 passed, 0 failed"
```

## Troubleshooting
| Problem | Fix |
|---|---|
| "Connect Supabase to continue" | The two `VITE_SUPABASE_*` variables are missing. Add them and restart or redeploy. |
| "Admin access required" after login | Run `supabase/admin-setup.sql` with the exact email you signed in with. |
| Photo upload fails | Make sure `…100003_storage.sql` ran (bucket `product-images` must exist). |
| "still used by other records" | Move those products to another company, category or model first. |
| Reset email opens the wrong site | Fix **Site URL / Redirect URLs** in Supabase Auth settings. |
| Blank page right after a new deploy | Refresh the page once. |
