import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ShieldCheck, Truck, Headphones, BadgeCheck, Sparkles, Smartphone, Watch, Headphones as HeadphonesIcon, Cable, Star, Quote } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Brand, Category } from '@/types';
import { ProductCard } from '@/components/product/ProductCard';
import { formatToman } from '@/lib/format';
import { BRAND } from '@/lib/constants';

function useHomeData() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const select = '*, brand:brands(*), images:product_images(*), variants:product_variants(*)';
        const [featRes, newRes, bestRes, dealRes, brandRes, catRes] = await Promise.all([
          supabase.from('products').select(select).eq('is_active', true).eq('is_featured', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).eq('is_new', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).eq('is_bestseller', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).not('sale_price', 'is', null).order('created_at', { ascending: false }).limit(4),
          supabase.from('brands').select('*').eq('is_active', true).order('sort_order'),
          supabase.from('categories').select('*').eq('is_active', true).is('parent_id', null).order('sort_order'),
        ]);
        if (!alive) return;
        setFeatured((featRes.data as Product[]) || []);
        setNewArrivals((newRes.data as Product[]) || []);
        setBestsellers((bestRes.data as Product[]) || []);
        setDeals((dealRes.data as Product[]) || []);
        setBrands((brandRes.data as Brand[]) || []);
        setCategories((catRes.data as Category[]) || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  return { featured, newArrivals, bestsellers, deals, brands, categories, loading };
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  light = false,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  light?: boolean;
}) {
  return (
    <div className="flex items-end justify-between gap-6 mb-10 flex-wrap">
      <div>
        <span className={light ? 'section-label !text-[#FF702E]' : 'section-label'}>{eyebrow}</span>
        <h2 className={cnHeading(light)}>{title}</h2>
        {subtitle && <p className={light ? 'mt-3 text-white/65 text-[15px] leading-8 max-w-xl' : 'section-sub max-w-xl'}>{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={light
            ? 'inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#FF702E] transition-colors'
            : 'inline-flex items-center gap-2 text-sm font-bold text-[#101114] hover:text-[#FF702E] transition-colors'}
        >
          {actionLabel}
          <ArrowLeft size={16} />
        </Link>
      )}
    </div>
  );
}

function cnHeading(light: boolean) {
  return light ? 'text-[clamp(26px,4vw,40px)] font-extrabold leading-[1.25] tracking-[-0.02em] text-white' : 'section-heading';
}

function ProductSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="product-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-[#EBECEF] overflow-hidden bg-white">
          <div className="aspect-[4/5] skeleton" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-16 skeleton" />
            <div className="h-4 w-full skeleton" />
            <div className="h-4 w-2/3 skeleton" />
            <div className="h-6 w-28 skeleton mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const { featured, newArrivals, bestsellers, deals, brands, categories, loading } = useHomeData();
  const [activeDeal, setActiveDeal] = useState(0);

  useEffect(() => {
    if (deals.length <= 1) return;
    const t = setInterval(() => setActiveDeal((i) => (i + 1) % deals.length), 4500);
    return () => clearInterval(t);
  }, [deals.length]);

  const heroProduct = featured[0] || newArrivals[0];

  return (
    <div className="bg-white">
      {/* HERO */}
      <section className="relative bg-[#F6F7F9] overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#FF702E]/[0.06] blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-[300px] h-[300px] rounded-full bg-[#101114]/[0.03] blur-2xl" />
          <div className="absolute top-0 left-0 w-px h-full bg-gradient-to-b from-transparent via-[#DCDDE1] to-transparent opacity-60 hidden lg:block" style={{ left: '8%' }} />
        </div>

        <div className="container-shell relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center min-h-[calc(100svh-120px)] lg:min-h-[680px] py-14 lg:py-10">
            {/* Text */}
            <div className="lg:col-span-6 relative z-10">
              <span className="section-label">MOBITEL DIGITAL STORE</span>
              <h1 className="text-[clamp(34px,5.5vw,64px)] font-black leading-[1.18] tracking-[-0.02em] text-[#101114]">
                آینده در
                <span className="relative inline-block mx-3 text-[#FF702E]">
                  دستان
                  <svg className="absolute -bottom-1 right-0 w-full" height="10" viewBox="0 0 200 10" fill="none" preserveAspectRatio="none">
                    <path d="M2 7C40 3 90 2 198 6" stroke="#FF702E" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
                  </svg>
                </span>
                تو
              </h1>
              <p className="mt-7 text-[16px] sm:text-[17px] leading-9 text-[#5F626A] max-w-[540px]">
                جدیدترین گوشی‌های هوشمند جهان را با ضمانت اصالت، قیمت شفاف و ارسال سریع از موبی‌تل تجربه کنید. انتخابی مطمئن برای حرفه‌ای‌ها.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link to="/shop" className="btn btn-primary">
                  مشاهده محصولات
                  <ArrowLeft size={16} />
                </Link>
                <Link to="/shop?sort=bestseller" className="btn btn-outline">
                  پرفروش‌ترین‌ها
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap gap-x-10 gap-y-5 pt-8 border-t border-[#DCDDDF]">
                <div>
                  <p className="text-2xl font-extrabold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>100<span className="text-[#FF702E]">%</span></p>
                  <p className="text-xs text-[#858991] mt-1">ضمانت اصالت کالا</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>24<span className="text-[#FF702E]">h</span></p>
                  <p className="text-xs text-[#858991] mt-1">ارسال سریع در تهران</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>7</p>
                  <p className="text-xs text-[#858991] mt-1">روز ضمانت بازگشت</p>
                </div>
              </div>
            </div>

            {/* Visual */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-[560px]">
                <div className="absolute inset-6 bg-gradient-to-br from-[#101114] to-[#2A2C32] rounded-[40px] rotate-[-3deg]" />
                <div className="relative rounded-[36px] overflow-hidden aspect-[4/5] bg-[#1A1C21] shadow-[0_30px_80px_rgba(16,17,20,0.22)]">
                  <img
                    src="https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1200&q=85&auto=format&fit=crop"
                    alt="گوشی پرچمدار موبی‌تل"
                    className="w-full h-full object-cover mix-blend-normal opacity-95"
                    fetchPriority="high"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/70 via-[#101114]/10 to-transparent" />
                  <div className="absolute bottom-0 right-0 left-0 p-7 sm:p-8">
                    <p className="text-[#FF702E] text-xs font-bold tracking-[0.2em] uppercase mb-2" style={{ fontFamily: 'var(--font-en)' }}>New Arrival</p>
                    <p className="text-white text-2xl sm:text-3xl font-extrabold mb-2">iPhone 16 Pro Max</p>
                    <p className="text-white/65 text-sm mb-5">قدرت تیتانیوم. هوش اپل.</p>
                    <Link to="/product/iphone-16-pro-max" className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#FF702E] transition-colors">
                      مشاهده و خرید
                      <ArrowLeft size={16} />
                    </Link>
                  </div>
                </div>

                {/* Floating card */}
                <div className="hidden sm:flex absolute -left-4 lg:-left-10 top-14 bg-white rounded-2xl shadow-[0_16px_40px_rgba(16,17,20,0.12)] p-4 items-center gap-4 border border-[#EFEFF1]">
                  <div className="w-12 h-12 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center">
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#101114]">ضمانت اصالت</p>
                    <p className="text-[11px] text-[#858991] mt-0.5">کالای اورجینال</p>
                  </div>
                </div>

                <div className="hidden sm:flex absolute -right-2 lg:-right-6 bottom-28 bg-[#101114] text-white rounded-2xl shadow-[0_16px_40px_rgba(16,17,20,0.2)] px-5 py-4 items-center gap-3">
                  <div className="flex -space-x-2 space-x-reverse">
                    <span className="w-7 h-7 rounded-full bg-[#FF702E] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">M</span>
                    <span className="w-7 h-7 rounded-full bg-[#3A3C42] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">T</span>
                    <span className="w-7 h-7 rounded-full bg-[#6B6D73] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">+</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold">انتخاب حرفه‌ای‌ها</p>
                    <p className="text-[10px] text-white/55 mt-0.5">فروشگاه تخصصی موبایل</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* BRANDS */}
      <section className="py-10 border-b border-[#ECECEE]">
        <div className="container-shell">
          <div className="flex items-center gap-6 mb-6">
            <p className="text-xs font-bold text-[#858991] tracking-[0.15em] uppercase whitespace-nowrap" style={{ fontFamily: 'var(--font-en)' }}>Top Brands</p>
            <span className="h-px flex-1 bg-[#E7E8EC]" />
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
            {(brands.length > 0 ? brands : [
              { id: '1', name: 'Apple', name_fa: 'اپل', slug: 'apple' },
              { id: '2', name: 'Samsung', name_fa: 'سامسونگ', slug: 'samsung' },
              { id: '3', name: 'Xiaomi', name_fa: 'شیائومی', slug: 'xiaomi' },
              { id: '4', name: 'Google', name_fa: 'گوگل', slug: 'google' },
              { id: '5', name: 'Nothing', name_fa: 'ناتینگ', slug: 'nothing' },
              { id: '6', name: 'OnePlus', name_fa: 'وان‌پلاس', slug: 'oneplus' },
            ] as any[]).map((b) => (
              <Link
                key={b.id}
                to={`/shop?brand=${b.slug}`}
                className="group h-20 sm:h-24 rounded-xl border border-[#E7E8EC] bg-white hover:border-[#FF702E]/40 hover:bg-[#FFFAF7] transition-all flex flex-col items-center justify-center gap-1.5"
              >
                <span className="text-[17px] sm:text-[20px] font-extrabold tracking-wide text-[#101114] group-hover:text-[#FF702E] transition-colors" style={{ fontFamily: 'var(--font-en)' }}>
                  {b.name}
                </span>
                <span className="text-[10px] text-[#9A9DA3] font-medium">{b.name_fa}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="py-20">
        <div className="container-shell">
          <SectionHeader
            eyebrow="Featured"
            title="منتخب موبی‌تل"
            subtitle="برترین گوشی‌های بازار که از نظر کیفیت، ارزش خرید و محبوبیت انتخاب شده‌اند."
            actionLabel="مشاهده همه"
            actionTo="/shop?sort=featured"
          />
          {loading ? <ProductSkeletonGrid /> : (
            <div className="product-grid">
              {(featured.length > 0 ? featured : bestsellers).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PROMO BANNER */}
      <section className="py-4">
        <div className="container-shell">
          <div className="relative rounded-[28px] overflow-hidden bg-[#101114] min-h-[340px] flex items-center">
            <div className="absolute inset-0">
              <img
                src="https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=1600&q=80&auto=format&fit=crop"
                alt="پیشنهاد ویژه سامسونگ"
                className="w-full h-full object-cover opacity-45"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-[#101114] via-[#101114]/75 to-transparent" />
            </div>
            <div className="relative z-10 p-8 sm:p-12 lg:p-16 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[#FF702E] text-xs font-bold tracking-[0.2em] uppercase mb-4">
                <span className="w-7 h-px bg-[#FF702E]" />
                Special Offer
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.2] mb-5">
                قدرت Galaxy
                <br />
                <span className="text-[#FF702E]">در دستان شما</span>
              </h2>
              <p className="text-white/70 text-[15px] leading-8 mb-8 max-w-lg">
                سری گلکسی S24 با هوش مصنوعی Galaxy AI، دوربین ۲۰۰ مگاپیکسلی و طراحی تیتانیومی. همین امروز سفارش دهید.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/product/galaxy-s24-ultra" className="btn btn-primary">
                  خرید Galaxy S24 Ultra
                  <ArrowLeft size={16} />
                </Link>
                <Link to="/shop?brand=samsung" className="btn btn-white !bg-transparent !text-white !border-white/30 hover:!bg-white hover:!text-[#101114]">
                  همه محصولات سامسونگ
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="py-20 bg-[#FAFAF8]">
        <div className="container-shell">
          <SectionHeader
            eyebrow="Categories"
            title="خرید بر اساس دسته‌بندی"
            subtitle="دسته مورد نظر خود را انتخاب کنید و سریع به محصول برسید."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { title: 'گوشی موبایل', desc: 'پرچمدار تا میان‌رده', to: '/shop?category=smartphones', img: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=900&q=80&auto=format&fit=crop', icon: Smartphone },
              { title: 'لوازم جانبی', desc: 'شارژر، قاب، هندزفری', to: '/shop?category=accessories', img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=900&q=80&auto=format&fit=crop', icon: Cable },
              { title: 'تبلت', desc: 'کار، سرگرمی و خلاقیت', to: '/shop?category=tablets', img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=900&q=80&auto=format&fit=crop', icon: Watch },
              { title: 'پوشیدنی', desc: 'ساعت و دستبند هوشمند', to: '/shop?category=wearables', img: 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=900&q=80&auto=format&fit=crop', icon: HeadphonesIcon },
            ].map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.to}
                  to={cat.to}
                  className="group relative rounded-2xl overflow-hidden min-h-[280px] bg-[#101114] flex items-end p-6"
                >
                  <img src={cat.img} alt={cat.title} className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-55 group-hover:scale-[1.03] transition-all duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/90 via-[#101114]/30 to-transparent" />
                  <div className="relative z-10 w-full">
                    <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur text-white flex items-center justify-center mb-4">
                      <Icon size={18} />
                    </div>
                    <h3 className="text-xl font-extrabold text-white mb-1">{cat.title}</h3>
                    <p className="text-sm text-white/65 mb-4">{cat.desc}</p>
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[#FF702E]">
                      مشاهده
                      <ChevronLeft size={15} className="transition-transform group-hover:-translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="py-20">
        <div className="container-shell">
          <SectionHeader
            eyebrow="New Arrivals"
            title="جدیدترین‌ها"
            subtitle="تازه‌واردهای موبی‌تل را زودتر از همه ببینید."
            actionLabel="مشاهده همه"
            actionTo="/shop?sort=newest"
          />
          {loading ? <ProductSkeletonGrid /> : (
            <div className="product-grid">
              {(newArrivals.length > 0 ? newArrivals : featured).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
      {/* DEALS */}
      <section className="py-20 bg-[#101114] text-white overflow-hidden">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="section-label">Special Deals</span>
              <h2 className="text-[clamp(28px,4vw,44px)] font-extrabold leading-[1.2] tracking-[-0.02em] text-white mb-5">
                پیشنهادهای ویژه
                <br />
                <span className="text-[#FF702E]">این هفته موبی‌تل</span>
              </h2>
              <p className="text-white/65 text-[15px] leading-8 max-w-lg mb-10">
                منتخب محصولاتی با قیمت ویژه و موجودی محدود. قبل از اتمام موجودی خرید کنید.
              </p>

              <div className="space-y-4">
                {(deals.length > 0 ? deals : featured).slice(0, 3).map((p, idx) => {
                  const price = Number(p.sale_price ?? p.base_price);
                  const original = Number(p.base_price);
                  const off = original > price ? Math.round(((original - price) / original) * 100) : 0;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setActiveDeal(idx)}
                      className={`w-full text-right flex items-center gap-4 p-4 rounded-xl border transition-all ${activeDeal === idx ? 'bg-white/10 border-[#FF702E]/60' : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'}`}
                    >
                      <div className="w-14 h-14 rounded-lg bg-white/10 overflow-hidden shrink-0">
                        <img src={p.images?.find(i=>i.is_primary)?.url || p.images?.[0]?.url || ''} alt={p.name_fa} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{p.name_fa}</p>
                        <p className="text-xs text-white/50 mt-1" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                      </div>
                      <div className="text-left shrink-0">
                        {off > 0 && <p className="text-[11px] text-[#FF702E] font-bold mb-1">{off}٪ تخفیف</p>}
                        <p className="text-sm font-bold text-white">{formatToman(price)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <Link to="/shop?sort=discount" className="inline-flex items-center gap-2 mt-8 text-sm font-bold text-[#FF702E] hover:text-[#ff8a55] transition-colors">
                مشاهده همه پیشنهادها
                <ArrowLeft size={16} />
              </Link>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 bg-[#FF702E]/10 rounded-full blur-3xl" />
              <div className="relative bg-gradient-to-br from-[#1E2026] to-[#14161A] rounded-[32px] border border-white/10 p-8 sm:p-10">
                {(() => {
                  const p = (deals.length > 0 ? deals : featured)[activeDeal] || (deals.length > 0 ? deals : featured)[0];
                  if (!p) {
                    return <div className="aspect-square rounded-2xl bg-white/5" />;
                  }
                  const img = p.images?.find(i => i.is_primary)?.url || p.images?.[0]?.url || '';
                  const price = Number(p.sale_price ?? p.base_price);
                  const original = Number(p.base_price);
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center">
                      <div className="aspect-square rounded-2xl bg-white/5 overflow-hidden">
                        <img src={img} alt={p.name_fa} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#FF702E] tracking-[0.15em] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                        <h3 className="text-2xl font-extrabold text-white leading-9 mb-4">{p.name_fa}</h3>
                        <p className="text-sm text-white/60 leading-7 mb-6 line-clamp-3">{p.short_description || p.description}</p>
                        <div className="mb-6">
                          {original > price && <p className="text-sm text-white/35 line-through mb-1">{formatToman(original)}</p>}
                          <p className="text-2xl font-extrabold text-white">{formatToman(price)}</p>
                        </div>
                        <Link to={`/product/${p.slug}`} className="btn btn-primary w-full sm:w-auto">
                          خرید این محصول
                          <ArrowLeft size={16} />
                        </Link>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BESTSELLERS */}
      <section className="py-20">
        <div className="container-shell">
          <SectionHeader
            eyebrow="Bestsellers"
            title="پرفروش‌ترین‌ها"
            subtitle="محصولاتی که کاربران موبی‌تل بیشتر از همه انتخاب کرده‌اند."
            actionLabel="مشاهده همه"
            actionTo="/shop?sort=bestseller"
          />
          {loading ? <ProductSkeletonGrid /> : (
            <div className="product-grid">
              {(bestsellers.length > 0 ? bestsellers : featured).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* WHY MOBITEL */}
      <section className="py-20 bg-[#FAFAF8]">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
            <div className="relative">
              <div className="rounded-[28px] overflow-hidden aspect-[5/6] bg-[#EAEAE8]">
                <img
                  src="https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=1200&q=80&auto=format&fit=crop"
                  alt="تجربه خرید موبایل از موبی‌تل"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -left-4 sm:-left-8 bg-[#FF702E] text-white rounded-2xl p-6 shadow-xl max-w-[220px]">
                <p className="text-3xl font-black mb-1" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL</p>
                <p className="text-sm text-white/85 leading-7">همراه مطمئن شما در دنیای تکنولوژی</p>
              </div>
            </div>

            <div>
              <span className="section-label">Why Mobitel</span>
              <h2 className="section-heading mb-5">
                چرا خرید از
                <span className="text-[#FF702E]"> موبی‌تل؟</span>
              </h2>
              <p className="text-[#5F626A] leading-8 mb-10 max-w-xl">
                موبی‌تل فقط یک فروشگاه نیست؛ یک تجربه خرید مطمئن و حرفه‌ای برای کسانی است که کیفیت و اصالت برایشان مهم است.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  { icon: BadgeCheck, title: 'ضمانت اصالت کالا', desc: 'تمام محصولات با ضمانت اصالت و گارانتی معتبر عرضه می‌شوند.' },
                  { icon: ShieldCheck, title: 'خرید امن و مطمئن', desc: 'فرآیند خرید شفاف با اطلاعات کامل محصول و قیمت واقعی.' },
                  { icon: Truck, title: 'ارسال سریع و مطمئن', desc: 'بسته‌بندی حرفه‌ای و ارسال سریع به سراسر ایران.' },
                  { icon: Headphones, title: 'پشتیبانی متخصص', desc: 'قبل و بعد از خرید کنار شما هستیم تا بهترین انتخاب را داشته باشید.' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#ECECEE] text-[#FF702E] flex items-center justify-center shrink-0">
                        <Icon size={20} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-[#101114] mb-1.5">{item.title}</h3>
                        <p className="text-[13px] text-[#6B6E75] leading-7">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST / TESTIMONIALS */}
      <section className="py-20">
        <div className="container-shell">
          <SectionHeader
            eyebrow="Customer Trust"
            title="اعتماد شما، افتخار ما"
            subtitle="تجربه مشتریان موبی‌تل، بهترین دلیل برای انتخاب ماست."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: 'علی محمدی', role: 'خریدار iPhone 16 Pro', text: 'ارسال خیلی سریع بود و بسته‌بندی عالی. گوشی کاملاً اورجینال و پلمپ. از خرید از موبی‌تل راضی‌ام.', rating: 5 },
              { name: 'سارا احمدی', role: 'خریدار Galaxy S24 Ultra', text: 'پشتیبانی قبل از خرید خیلی خوب راهنمایی کرد. قیمت شفاف بود و همون مدل دقیقاً رسید. حتماً دوباره خرید می‌کنم.', rating: 5 },
              { name: 'محمد رضایی', role: 'خریدار Xiaomi 14 Ultra', text: 'تنوع محصولات خوبه و مشخصات دقیق نوشته شده. تجربه خرید راحتی بود و پرداخت هم بدون مشکل انجام شد.', rating: 5 },
            ].map((t) => (
              <div key={t.name} className="bg-[#FAFAF8] border border-[#ECECEE] rounded-2xl p-7">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex gap-1 text-[#FF702E]">
                    {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                  </div>
                  <Quote size={22} className="text-[#D9DADF]" />
                </div>
                <p className="text-[14px] leading-8 text-[#4F5259] mb-6">{t.text}</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#101114] text-white flex items-center justify-center text-sm font-bold">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#101114]">{t.name}</p>
                    <p className="text-[11px] text-[#858991] mt-0.5">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="py-16">
        <div className="container-shell">
          <div className="relative bg-[#101114] rounded-[28px] overflow-hidden px-8 py-12 sm:px-12 sm:py-14">
            <div className="absolute top-0 left-0 w-72 h-72 bg-[#FF702E]/15 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-20 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <span className="section-label">Newsletter</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">از جدیدترین‌ها باخبر شوید</h2>
                <p className="text-white/65 text-[15px] leading-8 max-w-lg">
                  جدیدترین محصولات، تخفیف‌ها و پیشنهادهای ویژه موبی‌تل را زودتر از همه دریافت کنید.
                </p>
              </div>
              <div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.target as HTMLFormElement;
                    const input = form.elements.namedItem('email') as HTMLInputElement;
                    if (input.value.trim()) {
                      input.value = '';
                      alert('ایمیل شما با موفقیت ثبت شد. سپاس از همراهی شما!');
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="ایمیل خود را وارد کنید"
                    className="flex-1 h-13 px-5 rounded-lg bg-white/10 border border-white/15 text-white placeholder:text-white/40 outline-none focus:border-[#FF702E] transition-colors text-sm"
                    style={{ height: 52 }}
                  />
                  <button type="submit" className="btn btn-primary h-[52px] px-8 shrink-0">
                    عضویت
                  </button>
                </form>
                <p className="text-[11px] text-white/35 mt-3">با عضویت، از جدیدترین تخفیف‌ها و محصولات موبی‌تل باخبر می‌شوید.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
