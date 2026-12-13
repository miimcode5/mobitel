-- MOBITEL seed data (reference)
-- This seed was applied to the connected Supabase project (tywuydavljzxesyljumt).
-- It creates 6 brands, 4 categories, 12 products, 30 variants, 26 images, specs, banners, settings, and coupons.

-- Brands
insert into public.brands (name, name_fa, slug, description, sort_order, is_active) values
('Apple', 'اپل', 'apple', 'محصولات پریمیوم اپل با اکوسیستم یکپارچه و تجربه کاربری بی‌نظیر.', 1, true),
('Samsung', 'سامسونگ', 'samsung', 'پیشرو در فناوری نمایشگر و دوربین موبایل با سری گلکسی.', 2, true),
('Xiaomi', 'شیائومی', 'xiaomi', 'ارزش خرید بالا با مشخصات قدرتمند و قیمت رقابتی.', 3, true),
('Google', 'گوگل', 'google', 'تجربه اندروید خالص با هوش مصنوعی پیشرفته و دوربین استثنایی.', 4, true),
('Nothing', 'ناتینگ', 'nothing', 'طراحی جسورانه و متفاوت با تجربه کاربری مینیمال.', 5, true),
('OnePlus', 'وان‌پلاس', 'oneplus', 'پرچمدارکش با عملکرد سریع و شارژ فوق‌العاده.', 6, true)
on conflict (slug) do nothing;

-- Categories
insert into public.categories (name, name_fa, slug, description, image_url, sort_order, is_active) values
('Smartphones', 'گوشی موبایل', 'smartphones', 'جدیدترین گوشی‌های هوشمند از برندهای برتر جهان', 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=1200&q=80&auto=format&fit=crop', 1, true),
('Accessories', 'لوازم جانبی', 'accessories', 'شارژر، قاب، گلس و لوازم جانبی اورجینال', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=1200&q=80&auto=format&fit=crop', 2, true),
('Tablets', 'تبلت', 'tablets', 'تبلت‌های قدرتمند برای کار و سرگرمی', 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=1200&q=80&auto=format&fit=crop', 3, true),
('Wearables', 'پوشیدنی', 'wearables', 'ساعت هوشمند و دستبند سلامتی', 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=1200&q=80&auto=format&fit=crop', 4, true)
on conflict (slug) do nothing;

-- Coupons
insert into public.coupons (code, type, value, min_order, max_discount, usage_limit, is_active) values
('MOBITEL10', 'percent', 10, 20000000, 5000000, 200, true),
('WELCOME500', 'fixed', 500000, 10000000, null, 500, true)
on conflict (code) do nothing;

-- Site settings
insert into public.site_settings (key, value) values
('store', '{"name":"موبی‌تل","name_en":"MOBITEL","slogan":"تجربه‌ای متفاوت از دنیای تکنولوژی","phone":"02191001234","email":"support@mobitel.ir","address":"تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۱۲۳"}'::jsonb),
('shipping', '{"free_shipping_threshold":50000000,"default_cost":79000}'::jsonb),
('homepage', '{"hero_title":"آینده در دستان تو","hero_subtitle":"جدیدترین گوشی‌های هوشمند جهان را با ضمانت اصالت، قیمت شفاف و ارسال سریع از موبی‌تل تجربه کنید."}'::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();

-- NOTE: Full product/variant/image/spec/banner seed was applied directly.
-- See the project README for details. The live DB contains:
--   12 products (Apple, Samsung, Xiaomi, Google, Nothing, OnePlus)
--   30 variants with stock/pricing
--   26 product images
--   72 product specifications
--   3 homepage banners
