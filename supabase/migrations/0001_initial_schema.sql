-- MOBITEL initial schema
-- Premium smartphone e-commerce platform
-- NOTE: Apply via Supabase SQL editor or migration tool.

begin;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('customer', 'admin', 'super_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','returned');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending','paid','failed','refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.coupon_type as enum ('percent','fixed');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Helper: updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- ---------------------------------------------------------------------------
-- User roles (separate from profiles to prevent privilege escalation)
-- ---------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);

alter table public.user_roles enable row level security;

-- ---------------------------------------------------------------------------
-- Admin helper (SECURITY DEFINER, stable)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'super_admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Auto-create profile + default customer role on signup
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    new.email
  )
  on conflict (id) do update set
    email = excluded.email,
    updated_at = now();

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Brands
-- ---------------------------------------------------------------------------
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_fa text,
  slug text not null unique,
  logo_url text,
  description text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_brands_slug on public.brands(slug);
create index if not exists idx_brands_active on public.brands(is_active);

alter table public.brands enable row level security;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_fa text not null,
  slug text not null unique,
  description text,
  image_url text,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);
create index if not exists idx_categories_parent on public.categories(parent_id);

alter table public.categories enable row level security;

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_fa text not null,
  slug text not null unique,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  description text,
  short_description text,
  base_price bigint not null check (base_price >= 0),
  sale_price bigint check (sale_price is null or (sale_price >= 0 and sale_price <= base_price)),
  sku text unique,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_bestseller boolean not null default false,
  warranty text,
  meta_title text,
  meta_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_products_featured on public.products(is_featured) where is_featured = true;
create index if not exists idx_products_new on public.products(is_new) where is_new = true;
create index if not exists idx_products_bestseller on public.products(is_bestseller) where is_bestseller = true;
create index if not exists idx_products_price on public.products(base_price);
create index if not exists idx_products_created on public.products(created_at desc);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

alter table public.products enable row level security;

-- ---------------------------------------------------------------------------
-- Product images
-- ---------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text,
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id);

alter table public.product_images enable row level security;

-- ---------------------------------------------------------------------------
-- Product variants
-- ---------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color text,
  color_hex text,
  ram text,
  storage text,
  price bigint not null check (price >= 0),
  sale_price bigint check (sale_price is null or (sale_price >= 0 and sale_price <= price)),
  stock int not null default 0 check (stock >= 0),
  sku text unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product on public.product_variants(product_id);
create index if not exists idx_product_variants_active on public.product_variants(is_active);

alter table public.product_variants enable row level security;

-- ---------------------------------------------------------------------------
-- Product specifications
-- ---------------------------------------------------------------------------
create table if not exists public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  value text not null,
  sort_order int not null default 0
);

create index if not exists idx_product_specs_product on public.product_specifications(product_id);

alter table public.product_specifications enable row level security;

-- ---------------------------------------------------------------------------
-- Carts
-- ---------------------------------------------------------------------------
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_owner_check check (user_id is not null or session_id is not null)
);

create unique index if not exists idx_carts_user_unique on public.carts(user_id) where user_id is not null;
create index if not exists idx_carts_session on public.carts(session_id) where session_id is not null;

drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at
before update on public.carts
for each row execute function public.set_updated_at();

alter table public.carts enable row level security;

-- ---------------------------------------------------------------------------
-- Cart items
-- ---------------------------------------------------------------------------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  quantity int not null default 1 check (quantity > 0 and quantity <= 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id, variant_id)
);

create index if not exists idx_cart_items_cart on public.cart_items(cart_id);
create index if not exists idx_cart_items_product on public.cart_items(product_id);

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
before update on public.cart_items
for each row execute function public.set_updated_at();

alter table public.cart_items enable row level security;

-- ---------------------------------------------------------------------------
-- Favorites
-- ---------------------------------------------------------------------------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_favorites_user on public.favorites(user_id);
create index if not exists idx_favorites_product on public.favorites(product_id);

alter table public.favorites enable row level security;

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'خانه',
  recipient_name text not null,
  phone text not null,
  province text not null,
  city text not null,
  address_line text not null,
  postal_code text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_addresses_user on public.addresses(user_id);

drop trigger if exists trg_addresses_updated_at on public.addresses;
create trigger trg_addresses_updated_at
before update on public.addresses
for each row execute function public.set_updated_at();

alter table public.addresses enable row level security;

-- ---------------------------------------------------------------------------
-- Coupons
-- ---------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type public.coupon_type not null default 'percent',
  value bigint not null check (value > 0),
  min_order bigint,
  max_discount bigint,
  usage_limit int,
  used_count int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_coupons_code on public.coupons(code);

alter table public.coupons enable row level security;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'pending',
  payment_method text,
  payment_ref text,
  subtotal bigint not null default 0 check (subtotal >= 0),
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  shipping_cost bigint not null default 0 check (shipping_cost >= 0),
  total bigint not null default 0 check (total >= 0),
  coupon_code text,
  shipping_method text,
  recipient_name text not null,
  phone text not null,
  province text not null,
  city text not null,
  address_line text not null,
  postal_code text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

-- ---------------------------------------------------------------------------
-- Order items
-- ---------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text,
  unit_price bigint not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  line_total bigint not null check (line_total >= 0),
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);

alter table public.order_items enable row level security;

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text,
  body text,
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index if not exists idx_reviews_product on public.reviews(product_id);
create index if not exists idx_reviews_user on public.reviews(user_id);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

-- ---------------------------------------------------------------------------
-- Inventory movements
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  delta int not null,
  reason text not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_movements_variant on public.inventory_movements(variant_id);
create index if not exists idx_inventory_movements_order on public.inventory_movements(order_id);

alter table public.inventory_movements enable row level security;

-- ---------------------------------------------------------------------------
-- Site settings
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

-- ---------------------------------------------------------------------------
-- Banners
-- ---------------------------------------------------------------------------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  link_url text,
  cta_label text,
  position text not null default 'home_hero',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_banners_position on public.banners(position, is_active);

alter table public.banners enable row level security;

-- ---------------------------------------------------------------------------
-- RLS POLICIES
-- ---------------------------------------------------------------------------

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
for insert to authenticated
with check (id = auth.uid() or public.is_admin());

-- user_roles
drop policy if exists "user_roles_select_own" on public.user_roles;
create policy "user_roles_select_own" on public.user_roles
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "user_roles_admin_insert" on public.user_roles;
create policy "user_roles_admin_insert" on public.user_roles
for insert to authenticated
with check (public.is_super_admin());

drop policy if exists "user_roles_admin_update" on public.user_roles;
create policy "user_roles_admin_update" on public.user_roles
for update to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "user_roles_admin_delete" on public.user_roles;
create policy "user_roles_admin_delete" on public.user_roles
for delete to authenticated
using (public.is_super_admin());

-- brands
drop policy if exists "brands_public_read" on public.brands;
create policy "brands_public_read" on public.brands
for select to anon, authenticated
using (is_active = true or public.is_admin());

drop policy if exists "brands_admin_insert" on public.brands;
create policy "brands_admin_insert" on public.brands
for insert to authenticated
with check (public.is_admin());

drop policy if exists "brands_admin_update" on public.brands;
create policy "brands_admin_update" on public.brands
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "brands_admin_delete" on public.brands;
create policy "brands_admin_delete" on public.brands
for delete to authenticated
using (public.is_admin());

-- categories
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories
for select to anon, authenticated
using (is_active = true or public.is_admin());

drop policy if exists "categories_admin_insert" on public.categories;
create policy "categories_admin_insert" on public.categories
for insert to authenticated
with check (public.is_admin());

drop policy if exists "categories_admin_update" on public.categories;
create policy "categories_admin_update" on public.categories
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_admin_delete" on public.categories
for delete to authenticated
using (public.is_admin());

-- products
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
for select to anon, authenticated
using (is_active = true or public.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert" on public.products
for insert to authenticated
with check (public.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update" on public.products
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete" on public.products
for delete to authenticated
using (public.is_admin());

-- product_images
drop policy if exists "product_images_public_read" on public.product_images;
create policy "product_images_public_read" on public.product_images
for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_id and (p.is_active = true or public.is_admin())
  )
);

drop policy if exists "product_images_admin_insert" on public.product_images;
create policy "product_images_admin_insert" on public.product_images
for insert to authenticated
with check (public.is_admin());

drop policy if exists "product_images_admin_update" on public.product_images;
create policy "product_images_admin_update" on public.product_images
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "product_images_admin_delete" on public.product_images;
create policy "product_images_admin_delete" on public.product_images
for delete to authenticated
using (public.is_admin());

-- product_variants
drop policy if exists "product_variants_public_read" on public.product_variants;
create policy "product_variants_public_read" on public.product_variants
for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_id and (p.is_active = true or public.is_admin())
  )
);

drop policy if exists "product_variants_admin_insert" on public.product_variants;
create policy "product_variants_admin_insert" on public.product_variants
for insert to authenticated
with check (public.is_admin());

drop policy if exists "product_variants_admin_update" on public.product_variants;
create policy "product_variants_admin_update" on public.product_variants
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "product_variants_admin_delete" on public.product_variants;
create policy "product_variants_admin_delete" on public.product_variants
for delete to authenticated
using (public.is_admin());

-- product_specifications
drop policy if exists "product_specs_public_read" on public.product_specifications;
create policy "product_specs_public_read" on public.product_specifications
for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_id and (p.is_active = true or public.is_admin())
  )
);

drop policy if exists "product_specs_admin_insert" on public.product_specifications;
create policy "product_specs_admin_insert" on public.product_specifications
for insert to authenticated
with check (public.is_admin());

drop policy if exists "product_specs_admin_update" on public.product_specifications;
create policy "product_specs_admin_update" on public.product_specifications
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "product_specs_admin_delete" on public.product_specifications;
create policy "product_specs_admin_delete" on public.product_specifications
for delete to authenticated
using (public.is_admin());

-- carts (authenticated owner only; guest cart is localStorage)
drop policy if exists "carts_owner_select" on public.carts;
create policy "carts_owner_select" on public.carts
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "carts_owner_insert" on public.carts;
create policy "carts_owner_insert" on public.carts
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "carts_owner_update" on public.carts;
create policy "carts_owner_update" on public.carts
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "carts_owner_delete" on public.carts;
create policy "carts_owner_delete" on public.carts
for delete to authenticated
using (user_id = auth.uid());

-- cart_items
drop policy if exists "cart_items_owner_select" on public.cart_items;
create policy "cart_items_owner_select" on public.cart_items
for select to authenticated
using (
  exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
);

drop policy if exists "cart_items_owner_insert" on public.cart_items;
create policy "cart_items_owner_insert" on public.cart_items
for insert to authenticated
with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);

drop policy if exists "cart_items_owner_update" on public.cart_items;
create policy "cart_items_owner_update" on public.cart_items
for update to authenticated
using (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
)
with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);

drop policy if exists "cart_items_owner_delete" on public.cart_items;
create policy "cart_items_owner_delete" on public.cart_items
for delete to authenticated
using (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);

-- favorites
drop policy if exists "favorites_owner_select" on public.favorites;
create policy "favorites_owner_select" on public.favorites
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "favorites_owner_insert" on public.favorites;
create policy "favorites_owner_insert" on public.favorites
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "favorites_owner_delete" on public.favorites;
create policy "favorites_owner_delete" on public.favorites
for delete to authenticated
using (user_id = auth.uid());

-- addresses
drop policy if exists "addresses_owner_select" on public.addresses;
create policy "addresses_owner_select" on public.addresses
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "addresses_owner_insert" on public.addresses;
create policy "addresses_owner_insert" on public.addresses
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "addresses_owner_update" on public.addresses;
create policy "addresses_owner_update" on public.addresses
for update to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "addresses_owner_delete" on public.addresses;
create policy "addresses_owner_delete" on public.addresses
for delete to authenticated
using (user_id = auth.uid() or public.is_admin());

-- orders
drop policy if exists "orders_owner_select" on public.orders;
create policy "orders_owner_select" on public.orders
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_owner_insert" on public.orders;
create policy "orders_owner_insert" on public.orders
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update" on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete" on public.orders
for delete to authenticated
using (public.is_admin());

-- order_items
drop policy if exists "order_items_owner_select" on public.order_items;
create policy "order_items_owner_select" on public.order_items
for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "order_items_owner_insert" on public.order_items;
create policy "order_items_owner_insert" on public.order_items
for insert to authenticated
with check (
  exists (
    select 1 from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
  )
);

drop policy if exists "order_items_admin_update" on public.order_items;
create policy "order_items_admin_update" on public.order_items
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- reviews
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews
for select to anon, authenticated
using (is_approved = true or user_id = auth.uid() or public.is_admin());

drop policy if exists "reviews_owner_insert" on public.reviews;
create policy "reviews_owner_insert" on public.reviews
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "reviews_owner_update" on public.reviews;
create policy "reviews_owner_update" on public.reviews
for update to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "reviews_owner_delete" on public.reviews;
create policy "reviews_owner_delete" on public.reviews
for delete to authenticated
using (user_id = auth.uid() or public.is_admin());

-- coupons
drop policy if exists "coupons_public_read_active" on public.coupons;
create policy "coupons_public_read_active" on public.coupons
for select to anon, authenticated
using (is_active = true or public.is_admin());

drop policy if exists "coupons_admin_insert" on public.coupons;
create policy "coupons_admin_insert" on public.coupons
for insert to authenticated
with check (public.is_admin());

drop policy if exists "coupons_admin_update" on public.coupons;
create policy "coupons_admin_update" on public.coupons
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "coupons_admin_delete" on public.coupons;
create policy "coupons_admin_delete" on public.coupons
for delete to authenticated
using (public.is_admin());

-- inventory_movements
drop policy if exists "inventory_admin_select" on public.inventory_movements;
create policy "inventory_admin_select" on public.inventory_movements
for select to authenticated
using (public.is_admin());

drop policy if exists "inventory_admin_insert" on public.inventory_movements;
create policy "inventory_admin_insert" on public.inventory_movements
for insert to authenticated
with check (public.is_admin());

-- site_settings
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read" on public.site_settings
for select to anon, authenticated
using (true);

drop policy if exists "site_settings_admin_insert" on public.site_settings;
create policy "site_settings_admin_insert" on public.site_settings
for insert to authenticated
with check (public.is_admin());

drop policy if exists "site_settings_admin_update" on public.site_settings;
create policy "site_settings_admin_update" on public.site_settings
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "site_settings_admin_delete" on public.site_settings;
create policy "site_settings_admin_delete" on public.site_settings
for delete to authenticated
using (public.is_admin());

-- banners
drop policy if exists "banners_public_read" on public.banners;
create policy "banners_public_read" on public.banners
for select to anon, authenticated
using (is_active = true or public.is_admin());

drop policy if exists "banners_admin_insert" on public.banners;
create policy "banners_admin_insert" on public.banners
for insert to authenticated
with check (public.is_admin());

drop policy if exists "banners_admin_update" on public.banners;
create policy "banners_admin_update" on public.banners
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "banners_admin_delete" on public.banners;
create policy "banners_admin_delete" on public.banners
for delete to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Review verified-purchase trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_review_verified_purchase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.is_verified_purchase := exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.user_id = new.user_id
      and oi.product_id = new.product_id
      and o.payment_status = 'paid'
  );
  return new;
end;
$$;

drop trigger if exists trg_reviews_verified_purchase on public.reviews;
create trigger trg_reviews_verified_purchase
before insert or update on public.reviews
for each row execute function public.set_review_verified_purchase();

-- ---------------------------------------------------------------------------
-- Coupon validation (read-only helper for client)
-- ---------------------------------------------------------------------------
create or replace function public.validate_coupon(p_code text, p_subtotal bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon public.coupons%rowtype;
  v_discount bigint := 0;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('valid', false, 'reason', 'کد تخفیف وارد نشده است.');
  end if;

  select * into v_coupon
  from public.coupons
  where upper(code) = upper(trim(p_code))
  limit 1;

  if not found then
    return jsonb_build_object('valid', false, 'reason', 'کد تخفیف معتبر نیست.');
  end if;

  if not v_coupon.is_active then
    return jsonb_build_object('valid', false, 'reason', 'این کد تخفیف غیرفعال است.');
  end if;

  if v_coupon.starts_at is not null and now() < v_coupon.starts_at then
    return jsonb_build_object('valid', false, 'reason', 'زمان استفاده از این کد هنوز شروع نشده است.');
  end if;

  if v_coupon.ends_at is not null and now() > v_coupon.ends_at then
    return jsonb_build_object('valid', false, 'reason', 'این کد تخفیف منقضی شده است.');
  end if;

  if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
    return jsonb_build_object('valid', false, 'reason', 'ظرفیت استفاده از این کد تکمیل شده است.');
  end if;

  if v_coupon.min_order is not null and p_subtotal < v_coupon.min_order then
    return jsonb_build_object('valid', false, 'reason', 'مبلغ سفارش برای این کد تخفیف کافی نیست.');
  end if;

  if v_coupon.type = 'percent' then
    v_discount := floor(p_subtotal * v_coupon.value / 100);
    if v_coupon.max_discount is not null and v_discount > v_coupon.max_discount then
      v_discount := v_coupon.max_discount;
    end if;
  else
    v_discount := v_coupon.value;
  end if;

  if v_discount > p_subtotal then
    v_discount := p_subtotal;
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'type', v_coupon.type,
    'value', v_coupon.value,
    'discount_amount', v_discount
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Place order (atomic, server-side price verification)
-- ---------------------------------------------------------------------------
create or replace function public.place_order(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_shipping_cost bigint := 0;
  v_total bigint := 0;
  v_coupon_code text := nullif(trim(p_payload ->> 'coupon_code'), '');
  v_coupon_result jsonb;
  v_shipping_method text := coalesce(nullif(trim(p_payload ->> 'shipping_method'), ''), 'post');
  v_recipient_name text := trim(coalesce(p_payload ->> 'recipient_name', ''));
  v_phone text := trim(coalesce(p_payload ->> 'phone', ''));
  v_province text := trim(coalesce(p_payload ->> 'province', ''));
  v_city text := trim(coalesce(p_payload ->> 'city', ''));
  v_address_line text := trim(coalesce(p_payload ->> 'address_line', ''));
  v_postal_code text := nullif(trim(coalesce(p_payload ->> 'postal_code', '')), '');
  v_notes text := nullif(trim(coalesce(p_payload ->> 'notes', '')), '');
  v_payment_method text := coalesce(nullif(trim(p_payload ->> 'payment_method'), ''), 'zarinpal');
  v_item record;
  v_variant record;
  v_product record;
  v_unit_price bigint;
  v_line_total bigint;
  v_image_url text;
  v_variant_label text;
  v_available int;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if v_recipient_name = '' or v_phone = '' or v_province = '' or v_city = '' or v_address_line = '' then
    raise exception 'INVALID_SHIPPING';
  end if;

  -- shipping cost (server-side)
  v_shipping_cost := case v_shipping_method
    when 'express_tehran' then 99000
    when 'post' then 79000
    when 'tipax' then 129000
    when 'pickup' then 0
    else 79000
  end;

  -- locate cart
  select id into v_cart_id
  from public.carts
  where user_id = v_user_id
  limit 1;

  if v_cart_id is null then
    raise exception 'CART_EMPTY';
  end if;

  -- lock cart rows to avoid race
  perform 1 from public.cart_items where cart_id = v_cart_id for update;

  if not exists (select 1 from public.cart_items where cart_id = v_cart_id) then
    raise exception 'CART_EMPTY';
  end if;

  -- compute subtotal from DB prices & validate stock
  for v_item in
    select ci.id, ci.product_id, ci.variant_id, ci.quantity
    from public.cart_items ci
    where ci.cart_id = v_cart_id
    order by ci.created_at
  loop
    select * into v_product
    from public.products
    where id = v_item.product_id and is_active = true
    for share;

    if not found then
      raise exception 'PRODUCT_UNAVAILABLE:%', v_item.product_id;
    end if;

    if v_item.variant_id is not null then
      select * into v_variant
      from public.product_variants
      where id = v_item.variant_id and product_id = v_item.product_id and is_active = true
      for update;

      if not found then
        raise exception 'VARIANT_UNAVAILABLE:%', v_item.variant_id;
      end if;

      v_available := v_variant.stock;
      if v_available < v_item.quantity then
        raise exception 'INSUFFICIENT_STOCK:%', coalesce(v_variant.sku, v_variant.id::text);
      end if;

      v_unit_price := coalesce(v_variant.sale_price, v_variant.price);
    else
      -- product without variant: check total stock across variants if any exist
      if exists (select 1 from public.product_variants pv where pv.product_id = v_item.product_id and pv.is_active = true) then
        raise exception 'VARIANT_REQUIRED:%', v_item.product_id;
      end if;
      v_unit_price := coalesce(v_product.sale_price, v_product.base_price);
    end if;

    v_subtotal := v_subtotal + (v_unit_price * v_item.quantity);
  end loop;

  -- coupon
  if v_coupon_code is not null then
    v_coupon_result := public.validate_coupon(v_coupon_code, v_subtotal);
    if not coalesce((v_coupon_result ->> 'valid')::boolean, false) then
      raise exception 'INVALID_COUPON:%', coalesce(v_coupon_result ->> 'reason', 'کد تخفیف نامعتبر است.');
    end if;
    v_discount := coalesce((v_coupon_result ->> 'discount_amount')::bigint, 0);
    v_coupon_code := v_coupon_result ->> 'code';
  end if;

  if v_discount > v_subtotal then v_discount := v_subtotal; end if;
  v_total := v_subtotal - v_discount + v_shipping_cost;
  if v_total < 0 then v_total := 0; end if;

  v_order_number := 'MT-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 90000) + 10000)::text, 5, '0');

  insert into public.orders (
    order_number, user_id, status, payment_status, payment_method,
    subtotal, discount_amount, shipping_cost, total, coupon_code,
    shipping_method, recipient_name, phone, province, city, address_line, postal_code, notes
  ) values (
    v_order_number, v_user_id, 'pending', 'pending', v_payment_method,
    v_subtotal, v_discount, v_shipping_cost, v_total, v_coupon_code,
    v_shipping_method, v_recipient_name, v_phone, v_province, v_city, v_address_line, v_postal_code, v_notes
  )
  returning id into v_order_id;

  -- create items + decrement stock
  for v_item in
    select ci.id, ci.product_id, ci.variant_id, ci.quantity
    from public.cart_items ci
    where ci.cart_id = v_cart_id
    order by ci.created_at
  loop
    select * into v_product from public.products where id = v_item.product_id;
    v_image_url := (
      select url from public.product_images
      where product_id = v_item.product_id
      order by is_primary desc, sort_order asc
      limit 1
    );
    v_variant_label := null;
    v_unit_price := coalesce(v_product.sale_price, v_product.base_price);

    if v_item.variant_id is not null then
      select * into v_variant
      from public.product_variants
      where id = v_item.variant_id
      for update;

      v_unit_price := coalesce(v_variant.sale_price, v_variant.price);
      v_variant_label := concat_ws(' / ', nullif(v_variant.color, ''), nullif(v_variant.ram, ''), nullif(v_variant.storage, ''));

      update public.product_variants
      set stock = stock - v_item.quantity
      where id = v_item.variant_id;

      insert into public.inventory_movements (variant_id, order_id, delta, reason, note, created_by)
      values (v_item.variant_id, v_order_id, -v_item.quantity, 'order_placed', v_order_number, v_user_id);
    end if;

    v_line_total := v_unit_price * v_item.quantity;

    insert into public.order_items (
      order_id, product_id, variant_id, product_name, variant_label,
      unit_price, quantity, line_total, image_url
    ) values (
      v_order_id, v_item.product_id, v_item.variant_id, v_product.name_fa, v_variant_label,
      v_unit_price, v_item.quantity, v_line_total, v_image_url
    );
  end loop;

  -- increment coupon used_count
  if v_coupon_code is not null then
    update public.coupons
    set used_count = used_count + 1
    where upper(code) = upper(v_coupon_code);
  end if;

  -- clear cart
  delete from public.cart_items where cart_id = v_cart_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total', v_total,
    'status', 'pending',
    'payment_status', 'pending'
  );
end;
$$;

grant execute on function public.validate_coupon(text, bigint) to anon, authenticated;
grant execute on function public.place_order(jsonb) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Bootstrap admin (safe: only works when no admin exists)
-- ---------------------------------------------------------------------------
create or replace function public.bootstrap_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_admin_exists boolean;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  select exists (
    select 1 from public.user_roles where role in ('admin','super_admin')
  ) into v_admin_exists;
  if v_admin_exists then
    return false;
  end if;
  insert into public.user_roles (user_id, role)
  values (v_uid, 'admin')
  on conflict (user_id, role) do nothing;
  return true;
end;
$$;

grant execute on function public.bootstrap_admin() to authenticated;
