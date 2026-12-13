# موبی‌تل | MOBITEL

فروشگاه تخصصی گوشی موبایل و لوازم دیجیتال — تجربه‌ای متفاوت از دنیای تکنولوژی.

A premium, Persian (RTL) smartphone e-commerce platform built with React + TypeScript + Vite + Tailwind + Supabase.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **Backend/BaaS:** Supabase (Postgres, Auth, Storage, RLS, RPC)
- **Routing:** React Router v7
- **Icons:** Lucide React
- **Toasts:** Sonner

## Features

- Premium RTL Persian storefront with MOBITEL brand identity
- Product catalog with search, filters (brand/category/price/RAM/storage/stock), sorting
- Product detail: gallery, variant selection (color/RAM/storage), live price/stock, specs, reviews
- Auth: email/password signup, login, email verification flow, password reset
- Customer account: profile, orders, order detail, addresses, favorites
- Persistent cart (guest localStorage + DB sync on login) with variant-aware pricing
- Multi-step checkout with server-side order placement (RPC) and stock validation
- Coupon validation (server-side)
- Admin panel: dashboard, products (CRUD + images/variants/specs), orders, customers, categories, brands, coupons, banners, reviews, inventory, settings
- RLS on all tables, admin role checks, server-side price/stock verification
- Supabase Storage bucket for product image uploads

## Project Structure

```
src/
  components/      UI, layout, product cards
  contexts/        Auth, Cart, Favorites
  lib/             supabase client, formatters, constants, utils
  pages/           Storefront pages
  pages/admin/     Admin panel pages
  types/           Shared TypeScript types
supabase/
  migrations/      SQL migrations
  seed.sql         Reference seed data
```

## Environment Variables

Create a `.env` file (see `.env.example`):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

> Never commit service-role keys or database passwords.

## Local Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173`.

## Supabase Setup

This project is wired to the connected Supabase project:

- **Project ref:** `tywuydavljzxesyljumt`
- **URL:** `https://tywuydavljzxesyljumt.supabase.co`

### 1. Apply migrations

Run the SQL migrations in order in the Supabase SQL editor (or via the Supabase CLI/management API):

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_storage_and_bootstrap.sql`
3. `supabase/seed.sql` (optional, sample catalog data)

The migrations create all tables, enums, indexes, RLS policies, triggers, and RPC functions (`place_order`, `validate_coupon`, `bootstrap_admin`).

### 2. Auth configuration

In Supabase Auth settings:

- Enable Email provider
- Configure Site URL to your deployed origin (e.g. `https://your-domain.com`)
- Add redirect URLs:
  - `http://localhost:5173/**`
  - `https://your-domain.com/**`
- Email confirmation: enabled (recommended). For local demos you may disable "Confirm email" in Auth settings.

### 3. Create the first admin

1. Sign up through the app (`/register`) and confirm your email.
2. Go to `/account` and click **«فعال‌سازی دسترسی مدیر»** (Bootstrap Admin).  
   This works only once (when no admin exists yet) and promotes the current user to `admin`.
3. Alternatively, run this SQL in Supabase:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where email = 'you@example.com'
on conflict do nothing;
```

### 4. Storage

The `product-images` public bucket is created by the migration. Admins can upload product images from the admin product editor.

## Database Notes

- All user-facing tables have RLS enabled.
- Roles are stored in `public.user_roles` (not on the profile) to prevent privilege escalation.
- `place_order` is a SECURITY DEFINER RPC that verifies prices/stock server-side, decrements inventory atomically, creates the order, and clears the cart.
- `validate_coupon` validates coupons server-side.
- Prices are stored in Tomans (integer).

## Payments

The checkout flow is implemented end-to-end (address, shipping, coupon, order creation, confirmation).  
Online gateway integration is **structured but not connected to a live gateway** in this environment (no gateway credentials provided). Orders are created with `payment_status = pending`. To go live:

1. Add a server-side payment initiation endpoint (Supabase Edge Function recommended).
2. Integrate Zarinpal/Zibal/IDPay (or your gateway) server-side.
3. Verify gateway callback server-side, then update `orders.payment_status` and `orders.payment_ref`.
4. Never trust client-side payment success.

## Build

```bash
npm run build
```

Output is generated in `dist/`.

## Deployment

The app is a static SPA (Vite build). Deploy `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, Nginx).

- Set the env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your host.
- Add an SPA rewrite rule: serve `index.html` for all routes.
- Update Supabase Auth Site URL and Redirect URLs to your production domain.

## Security Checklist

- RLS enabled on all public tables
- Admin checks via `is_admin()` (SECURITY DEFINER, reads `user_roles`)
- No service-role key in frontend
- Order pricing/stock verified server-side in `place_order`
- Storage uploads restricted to admins
- No plaintext passwords stored

## License

Private project.
