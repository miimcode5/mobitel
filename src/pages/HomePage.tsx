import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Truck, Headphones, BadgeCheck, Star, ChevronLeft, Smartphone, Watch, Cable, Sparkles, Zap, Quote, ArrowUpLeft, Tablet } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Brand, Category } from '@/types';
import { ProductCard } from '@/components/product/ProductCard';
import { formatToman } from '@/lib/format';
import { BRAND } from '@/lib/constants';
import { Reveal } from '@/components/ui/Reveal';
import { cn } from '@/lib/utils';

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

function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setValue(Math.round(eased * target));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, duration]);

  return { ref, value };
}

function AnimatedStat({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const { ref, value: v } = useCountUp(value);
  return (
    <div className="text-center sm:text-right">
      <p className="text-3xl sm:text-4xl font-black text-[#101114] tracking-tight" style={{ fontFamily: 'var(--font-en)' }}>
        <span ref={ref}>{v}</span>
        <span className="text-[#FF702E]">{suffix}</span>
      </p>
      <p className="text-xs sm:text-sm text-[#6B6E75] mt-2 font-medium">{label}</p>
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  light = false,
  align = 'right',
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  light?: boolean;
  align?: 'right' | 'center';
}) {
  return (
    <div className={cn('flex items-end justify-between gap-6 mb-10 sm:mb-14 flex-wrap', align === 'center' && 'flex-col items-center text-center')}>
      <div className={align === 'center' ? 'max-w-2xl' : ''}>
        <span className={cn('section-label', light && '!text-[#FF702E]', align === 'center' && 'justify-center before:hidden')}>
          {eyebrow}
        </span>
        <h2 className={light ? 'text-[clamp(28px,4vw,46px)] font-extrabold leading-[1.2] tracking-[-0.02em] text-white' : 'section-heading'}>
          {title}
        </h2>
        {subtitle && <p className={light ? 'mt-4 text-white/65 text-[15px] leading-8 max-w-xl mx-auto' : 'section-sub max-w-xl'}>{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={cn(
            'group inline-flex items-center gap-2 text-sm font-bold transition-colors shrink-0',
            light ? 'text-white hover:text-[#FF702E]' : 'text-[#101114] hover:text-[#FF702E]'
          )}
        >
          {actionLabel}
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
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

  const brandList = (brands.length > 0 ? brands : [
    { id: '1', name: 'Apple', name_fa: 'اپل', slug: 'apple' },
    { id: '2', name: 'Samsung', name_fa: 'سامسونگ', slug: 'samsung' },
    { id: '3', name: 'Xiaomi', name_fa: 'شیائومی', slug: 'xiaomi' },
    { id: '4', name: 'Google', name_fa: 'گوگل', slug: 'google' },
    { id: '5', name: 'Nothing', name_fa: 'ناتینگ', slug: 'nothing' },
    { id: '6', name: 'OnePlus', name_fa: 'وان‌پلاس', slug: 'oneplus' },
  ] as any[]);

  return (
    <div className="bg-white overflow-x-clip">
      {/* HERO */}
      <section className="relative bg-[#F7F7F8] overflow-hidden">
        <div className="hero-grid" />
        <div className="hero-glow w-[520px] h-[520px] bg-[#FF702E]/20 top-[-120px] left-[-80px] animate-pulse-glow" />
        <div className="hero-glow w-[340px] h-[340px] bg-[#101114]/[0.05] bottom-[10%] right-[10%]" />
        <div className="hero-ring w-[420px] h-[420px] top-[8%] left-[3%] animate-spin-slow hidden xl:block" />
        <div className="hero-ring w-[180px] h-[180px] bottom-[12%] left-[42%] hidden lg:block opacity-60" style={{ animation: 'spinSlow 18s linear infinite reverse' }} />

        <div className="container-shell relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[auto] lg:min-h-[720px] pt-10 pb-16 lg:py-10">
            {/* Text */}
            <div className="lg:col-span-6 relative z-10 order-2 lg:order-1">
              <div className="fade-up" style={{ animationDelay: '0.05s' }}>
                <span className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-[#E7E8EC] shadow-sm text-[12px] font-bold text-[#101114] mb-7">
                  <span className="w-2 h-2 rounded-full bg-[#FF702E] animate-pulse" />
                  <span className="tracking-[0.12em] uppercase" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL DIGITAL STORE</span>
                  <Sparkles size={14} className="text-[#FF702E]" />
                </span>
              </div>

              <h1 className="fade-up text-[clamp(38px,6vw,72px)] font-black leading-[1.12] tracking-[-0.03em] text-[#101114]" style={{ animationDelay: '0.12s' }}>
                آینده در
                <span className="relative inline-block mx-3">
                  <span className="text-gradient-orange">دستان</span>
                  <svg className="absolute -bottom-2 right-0 w-full" height="12" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none">
                    <path d="M2 9C40 3 90 1 198 7" stroke="#FF702E" strokeWidth="3.5" strokeLinecap="round" />
                  </svg>
                </span>
                تو
              </h1>

              <p className="fade-up mt-7 text-[16px] sm:text-[18px] leading-9 text-[#5F626A] max-w-[540px]" style={{ animationDelay: '0.2s' }}>
                جدیدترین گوشی‌های هوشمند جهان را با <span className="text-[#101114] font-semibold">ضمانت اصالت</span>، قیمت شفاف و ارسال سریع از موبی‌تل تجربه کنید.
              </p>

              <div className="fade-up mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: '0.28s' }}>
                <Link to="/shop" className="btn btn-primary btn-shine !px-8 !py-4 !text-[15px] shadow-[0_14px_34px_rgba(255,112,46,0.28)]">
                  مشاهده محصولات
                  <ArrowLeft size={17} />
                </Link>
                <Link to="/shop?sort=bestseller" className="btn btn-outline !px-8 !py-4 !text-[15px] group">
                  پرفروش‌ترین‌ها
                  <ChevronLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                </Link>
              </div>

              <div className="fade-up mt-12 pt-8 border-t border-[#DCDDDF] grid grid-cols-3 gap-6 max-w-[520px]" style={{ animationDelay: '0.36s' }}>
                <AnimatedStat value={100} suffix="%" label="ضمانت اصالت کالا" />
                <AnimatedStat value={24} suffix="h" label="ارسال سریع تهران" />
                <AnimatedStat value={7} suffix="+" label="روز ضمانت بازگشت" />
              </div>
            </div>

            {/* Visual */}
            <div className="lg:col-span-6 relative order-1 lg:order-2">
              <div className="relative mx-auto max-w-[580px]">
                <div className="absolute top-8 -right-4 sm:-right-8 w-28 h-28 rounded-full bg-[#FF702E] blur-[50px] opacity-50 animate-pulse-glow" />
                <div className="absolute -bottom-6 left-10 w-40 h-40 rounded-full bg-[#101114] blur-[60px] opacity-10" />

                <div className="relative animate-float-slow">
                  <div className="absolute inset-5 sm:inset-8 bg-gradient-to-br from-[#1A1C21] to-[#2D2F36] rounded-[44px] rotate-[-4deg] shadow-2xl" />
                  <div className="relative rounded-[38px] overflow-hidden aspect-[4/5] bg-[#15171B] shadow-[0_40px_100px_rgba(16,17,20,0.28)] border border-white/10">
                    <img
                      src="https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1400&q=85&auto=format&fit=crop"
                      alt="گوشی پرچمدار موبی‌تل"
                      className="w-full h-full object-cover opacity-95"
                      fetchPriority="high"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/10 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-l from-[#101114]/20 to-transparent" />

                    <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
                      <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold">
                        <Zap size={13} className="text-[#FF702E]" />
                        پرچمدار جدید
                      </span>
                    </div>

                    <div className="absolute bottom-0 right-0 left-0 p-7 sm:p-9">
                      <p className="text-[#FF702E] text-xs font-bold tracking-[0.22em] uppercase mb-2" style={{ fontFamily: 'var(--font-en)' }}>New Arrival</p>
                      <p className="text-white text-3xl sm:text-4xl font-black mb-2 tracking-tight">iPhone 16 Pro Max</p>
                      <p className="text-white/65 text-sm mb-6">قدرت تیتانیوم. هوش اپل. تجربه‌ای بی‌رقیب.</p>
                      <div className="flex items-center gap-4 flex-wrap">
                        <Link to="/product/iphone-16-pro-max" className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#FF702E] text-white text-sm font-bold hover:bg-[#E85D1C] transition-colors">
                          مشاهده و خرید
                          <ArrowLeft size={16} />
                        </Link>
                        <span className="text-white/80 text-sm font-semibold">از ۹۴,۹۰۰,۰۰۰ تومان</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating cards */}
                <div className="hidden sm:flex absolute -left-2 lg:-left-10 top-16 animate-float" style={{ animationDelay: '0.5s' }}>
                  <div className="glass-card rounded-2xl shadow-[0_20px_50px_rgba(16,17,20,0.12)] p-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center">
                      <ShieldCheck size={22} />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-[#101114]">ضمانت اصالت</p>
                      <p className="text-[11px] text-[#6B6E75] mt-0.5">۱۰۰٪ اورجینال</p>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex absolute -right-2 lg:-right-6 bottom-24 animate-float" style={{ animationDelay: '1.2s' }}>
                  <div className="bg-[#101114] text-white rounded-2xl shadow-[0_20px_50px_rgba(16,17,20,0.28)] px-5 py-4 border border-white/10">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex -space-x-2 space-x-reverse">
                        <span className="w-7 h-7 rounded-full bg-[#FF702E] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">A</span>
                        <span className="w-7 h-7 rounded-full bg-[#4A6B8A] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">S</span>
                        <span className="w-7 h-7 rounded-full bg-[#6B6D73] border-2 border-[#101114] flex items-center justify-center text-[10px] font-bold">M</span>
                      </div>
                      <div className="flex gap-0.5 text-[#FFB400]">
                        {[1,2,3,4,5].map(i => <Star key={i} size={11} fill="currentColor" />)}
                      </div>
                    </div>
                    <p className="text-xs font-bold">انتخاب حرفه‌ای‌ها</p>
                    <p className="text-[10px] text-white/55 mt-0.5">خرید مطمئن از موبی‌تل</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom ticker */}
        <div className="relative border-t border-[#E2E3E6] bg-white/70 backdrop-blur">
          <div className="container-shell py-4 flex items-center gap-8 overflow-hidden">
            <div className="flex items-center gap-8 text-[12px] font-semibold text-[#6B6E75] whitespace-nowrap">
              <span className="inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#FF702E]" />ارسال سریع به سراسر ایران</span>
              <span className="inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#FF702E]" />ضمانت اصالت و گارانتی معتبر</span>
              <span className="hidden md:inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#FF702E]" />پشتیبانی واقعی قبل و بعد از خرید</span>
              <span className="hidden lg:inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#FF702E]" />پرداخت امن</span>
            </div>
          </div>
        </div>
      </section>
      {/* BRANDS MARQUEE */}
      <section className="py-10 border-b border-[#ECECEE] bg-white overflow-hidden">
        <div className="container-shell mb-6">
          <div className="flex items-center gap-6">
            <p className="text-[11px] font-bold text-[#858991] tracking-[0.2em] uppercase whitespace-nowrap" style={{ fontFamily: 'var(--font-en)' }}>Trusted Brands</p>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#DCDDDF] to-transparent" />
          </div>
        </div>
        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-24 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-24 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
          <div className="marquee-track">
            {[...brandList, ...brandList, ...brandList].map((b, i) => (
              <Link
                key={`${b.id}-${i}`}
                to={`/shop?brand=${b.slug}`}
                className="group mx-3 sm:mx-4 shrink-0"
              >
                <div className="w-[150px] sm:w-[180px] h-20 sm:h-24 rounded-2xl border border-[#E7E8EC] bg-[#FAFAFA] hover:bg-white hover:border-[#FF702E]/40 hover:shadow-[0_10px_30px_rgba(255,112,46,0.08)] transition-all duration-300 flex flex-col items-center justify-center gap-1.5">
                  <span className="text-[18px] sm:text-[22px] font-extrabold tracking-wide text-[#101114] group-hover:text-[#FF702E] transition-colors" style={{ fontFamily: 'var(--font-en)' }}>
                    {b.name}
                  </span>
                  <span className="text-[10px] text-[#9A9DA3] font-medium">{b.name_fa}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="py-20 sm:py-24 relative">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#FF702E]/[0.03] rounded-full blur-3xl pointer-events-none" />
        <div className="container-shell relative">
          <Reveal>
            <SectionHeader
              eyebrow="Featured Collection"
              title={<>منتخب <span className="text-[#FF702E]">موبی‌تل</span></>}
              subtitle="برترین گوشی‌های بازار که از نظر کیفیت، ارزش خرید و محبوبیت انتخاب شده‌اند."
              actionLabel="مشاهده همه"
              actionTo="/shop?sort=featured"
            />
          </Reveal>
          {loading ? <ProductSkeletonGrid /> : (
            <Reveal variant="stagger">
              <div className="product-grid">
                {(featured.length > 0 ? featured : bestsellers).slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>
      {/* PROMO BANNER */}
      <section className="py-4">
        <div className="container-shell">
          <Reveal variant="scale">
            <div className="relative rounded-[32px] overflow-hidden bg-[#101114] min-h-[420px] flex items-center">
              <div className="absolute inset-0">
                <img
                  src="https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=1600&q=80&auto=format&fit=crop"
                  alt="پیشنهاد ویژه سامسونگ"
                  className="w-full h-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-l from-[#101114] via-[#101114]/80 to-[#101114]/30" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/60 via-transparent to-[#101114]/20" />
              </div>
              <div className="absolute top-10 left-10 w-48 h-48 rounded-full bg-[#FF702E]/25 blur-[80px]" />
              <div className="absolute bottom-10 right-1/3 w-32 h-32 rounded-full bg-[#FF702E]/20 blur-[60px]" />

              <div className="relative z-10 p-8 sm:p-12 lg:p-16 max-w-2xl">
                <span className="inline-flex items-center gap-3 text-[#FF702E] text-xs font-bold tracking-[0.2em] uppercase mb-5">
                  <span className="w-8 h-px bg-[#FF702E]" />
                  Special Offer
                  <span className="px-2.5 py-1 rounded-full bg-[#FF702E]/15 border border-[#FF702E]/20 text-[10px] tracking-normal">Galaxy Series</span>
                </span>
                <h2 className="text-3xl sm:text-4xl lg:text-6xl font-black text-white leading-[1.15] mb-6 tracking-tight">
                  قدرت Galaxy
                  <br />
                  <span className="text-[#FF702E]">در دستان شما</span>
                </h2>
                <p className="text-white/70 text-[15px] sm:text-base leading-8 mb-10 max-w-lg">
                  سری گلکسی S24 با هوش مصنوعی Galaxy AI، دوربین ۲۰۰ مگاپیکسلی و طراحی تیتانیومی. تجربه‌ای که فراتر از یک گوشی است.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link to="/product/galaxy-s24-ultra" className="btn btn-primary btn-shine !px-7">
                    خرید Galaxy S24 Ultra
                    <ArrowLeft size={16} />
                  </Link>
                  <Link to="/shop?brand=samsung" className="btn !bg-transparent !text-white !border-white/30 hover:!bg-white hover:!text-[#101114] !px-7">
                    همه محصولات سامسونگ
                  </Link>
                </div>
              </div>

              <div className="hidden lg:block absolute left-12 bottom-10">
                <div className="glass-card !bg-white/10 !border-white/15 rounded-2xl p-5 backdrop-blur-md">
                  <p className="text-white/60 text-[11px] mb-1">شروع قیمت از</p>
                  <p className="text-white text-2xl font-black" style={{ fontFamily: 'var(--font-fa)' }}>۷۶,۹۰۰,۰۰۰ <span className="text-sm font-medium text-white/60">تومان</span></p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="py-20 sm:py-24 bg-[#FAFAF8]">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Categories"
              title={<>خرید بر اساس <span className="text-[#FF702E]">دسته‌بندی</span></>}
              subtitle="دسته مورد نظر خود را انتخاب کنید و سریع به محصول برسید."
            />
          </Reveal>
          <Reveal variant="stagger">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { title: 'گوشی موبایل', desc: 'پرچمدار تا میان‌رده', to: '/shop?category=smartphones', img: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=900&q=80&auto=format&fit=crop', icon: Smartphone, accent: 'از ۱۷ میلیون تومان' },
                { title: 'لوازم جانبی', desc: 'شارژر، قاب، هندزفری', to: '/shop?category=accessories', img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=900&q=80&auto=format&fit=crop', icon: Cable, accent: 'تکمیل تجربه خرید' },
                { title: 'تبلت', desc: 'کار، سرگرمی و خلاقیت', to: '/shop?category=tablets', img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=900&q=80&auto=format&fit=crop', icon: Tablet, accent: 'بزرگ‌تر ببین' },
                { title: 'پوشیدنی', desc: 'ساعت و دستبند هوشمند', to: '/shop?category=wearables', img: 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=900&q=80&auto=format&fit=crop', icon: Watch, accent: 'هوشمند زندگی کن' },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    className="group relative rounded-[24px] overflow-hidden min-h-[320px] bg-[#101114] flex items-end p-6 shadow-[0_10px_30px_rgba(16,17,20,0.08)]"
                  >
                    <img src={cat.img} alt={cat.title} className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-55 group-hover:scale-[1.06] transition-all duration-700 ease-out" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/35 to-transparent" />
                    <div className="absolute top-5 left-5 w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                      <ArrowUpLeft size={16} />
                    </div>
                    <div className="relative z-10 w-full">
                      <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur text-white flex items-center justify-center mb-4 border border-white/10">
                        <Icon size={19} />
                      </div>
                      <p className="text-[10px] font-bold text-[#FF9A6A] tracking-wide mb-2">{cat.accent}</p>
                      <h3 className="text-2xl font-extrabold text-white mb-1.5">{cat.title}</h3>
                      <p className="text-sm text-white/65 mb-5">{cat.desc}</p>
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                        مشاهده
                        <ChevronLeft size={15} className="transition-transform group-hover:-translate-x-1 text-[#FF702E]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>
      {/* NEW ARRIVALS */}
      <section className="py-20 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="New Arrivals"
              title={<>جدیدترین <span className="text-[#FF702E]">محصولات</span></>}
              subtitle="تازه‌واردهای موبی‌تل را زودتر از همه ببینید."
              actionLabel="مشاهده همه"
              actionTo="/shop?sort=newest"
            />
          </Reveal>
          {loading ? <ProductSkeletonGrid /> : (
            <Reveal variant="stagger">
              <div className="product-grid">
                {(newArrivals.length > 0 ? newArrivals : featured).slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* DEALS */}
      <section className="py-20 sm:py-24 bg-[#101114] text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#FF702E]/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-[#FF702E]/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="container-shell relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <Reveal variant="right">
              <div>
                <span className="section-label">Special Deals</span>
                <h2 className="text-[clamp(30px,4.5vw,52px)] font-black leading-[1.15] tracking-[-0.02em] text-white mb-5">
                  پیشنهادهای ویژه
                  <br />
                  <span className="text-[#FF702E]">این هفته موبی‌تل</span>
                </h2>
                <p className="text-white/65 text-[15px] leading-8 max-w-lg mb-10">
                  منتخب محصولاتی با قیمت ویژه و موجودی محدود. قبل از اتمام موجودی خرید کنید.
                </p>

                <div className="space-y-3">
                  {(deals.length > 0 ? deals : featured).slice(0, 3).map((p, idx) => {
                    const price = Number(p.sale_price ?? p.base_price);
                    const original = Number(p.base_price);
                    const off = original > price ? Math.round(((original - price) / original) * 100) : 0;
                    const active = activeDeal === idx;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setActiveDeal(idx)}
                        className={cn(
                          'w-full text-right flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300',
                          active ? 'bg-white/10 border-[#FF702E]/60 shadow-[0_10px_30px_rgba(255,112,46,0.12)]' : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20'
                        )}
                      >
                        <div className="w-16 h-16 rounded-xl bg-white/10 overflow-hidden shrink-0 border border-white/10">
                          <img src={p.images?.find(i=>i.is_primary)?.url || p.images?.[0]?.url || ''} alt={p.name_fa} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{p.name_fa}</p>
                          <p className="text-xs text-white/45 mt-1" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                        </div>
                        <div className="text-left shrink-0">
                          {off > 0 && <p className="text-[11px] text-[#FF8A55] font-bold mb-1">{off}٪ تخفیف</p>}
                          <p className="text-sm font-bold text-white">{formatToman(price)}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <Link to="/shop?sort=discount" className="inline-flex items-center gap-2 mt-9 text-sm font-bold text-[#FF702E] hover:text-[#ff9a6a] transition-colors group">
                  مشاهده همه پیشنهادها
                  <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                </Link>
              </div>
            </Reveal>

            <Reveal variant="left">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-br from-[#FF702E]/20 to-transparent rounded-[36px] blur-2xl" />
                <div className="relative bg-gradient-to-br from-[#1E2026] to-[#14161A] rounded-[32px] border border-white/10 p-6 sm:p-8 lg:p-10 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
                  {(() => {
                    const p = (deals.length > 0 ? deals : featured)[activeDeal] || (deals.length > 0 ? deals : featured)[0];
                    if (!p) return <div className="aspect-square rounded-2xl bg-white/5" />;
                    const img = p.images?.find(i => i.is_primary)?.url || p.images?.[0]?.url || '';
                    const price = Number(p.sale_price ?? p.base_price);
                    const original = Number(p.base_price);
                    const off = original > price ? Math.round(((original - price) / original) * 100) : 0;
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center">
                        <div className="relative aspect-square rounded-2xl bg-white/5 overflow-hidden border border-white/10 group">
                          <img src={img} alt={p.name_fa} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                          {off > 0 && (
                            <span className="absolute top-4 right-4 h-9 px-3 rounded-lg bg-[#FF702E] text-white text-xs font-extrabold inline-flex items-center shadow-lg">
                              {off}٪ تخفیف
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#FF702E] tracking-[0.15em] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                          <h3 className="text-2xl sm:text-3xl font-black text-white leading-10 mb-4">{p.name_fa}</h3>
                          <p className="text-sm text-white/60 leading-7 mb-6 line-clamp-3">{p.short_description || p.description}</p>
                          <div className="mb-7">
                            {original > price && <p className="text-sm text-white/35 line-through mb-1">{formatToman(original)}</p>}
                            <p className="text-2xl sm:text-3xl font-black text-white">{formatToman(price)}</p>
                          </div>
                          <Link to={`/product/${p.slug}`} className="btn btn-primary btn-shine w-full sm:w-auto">
                            خرید این محصول
                            <ArrowLeft size={16} />
                          </Link>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
      {/* BESTSELLERS */}
      <section className="py-20 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Bestsellers"
              title={<>پرفروش‌ترین‌های <span className="text-[#FF702E]">موبی‌تل</span></>}
              subtitle="محصولاتی که کاربران موبی‌تل بیشتر از همه انتخاب کرده‌اند."
              actionLabel="مشاهده همه"
              actionTo="/shop?sort=bestseller"
            />
          </Reveal>
          {loading ? <ProductSkeletonGrid /> : (
            <Reveal variant="stagger">
              <div className="product-grid">
                {(bestsellers.length > 0 ? bestsellers : featured).slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* WHY MOBITEL */}
      <section className="py-20 sm:py-24 bg-[#FAFAF8] overflow-hidden">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-16 items-center">
            <Reveal variant="right">
              <div className="relative">
                <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full border border-[#FF702E]/20 hidden sm:block" />
                <div className="absolute -bottom-8 -left-6 w-40 h-40 rounded-full bg-[#FF702E]/10 blur-2xl" />
                <div className="relative rounded-[32px] overflow-hidden aspect-[4/5] bg-[#EAEAE8] shadow-[0_30px_80px_rgba(16,17,20,0.12)]">
                  <img
                    src="https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=1200&q=80&auto=format&fit=crop"
                    alt="تجربه خرید موبایل از موبی‌تل"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/30 to-transparent" />
                </div>
                <div className="absolute -bottom-6 -left-2 sm:-left-8 bg-[#FF702E] text-white rounded-2xl p-6 shadow-[0_20px_50px_rgba(255,112,46,0.35)] max-w-[240px]">
                  <p className="text-3xl font-black mb-1" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL</p>
                  <p className="text-sm text-white/90 leading-7">همراه مطمئن شما در دنیای تکنولوژی</p>
                </div>
                <div className="hidden sm:flex absolute top-8 -left-4 bg-white rounded-2xl shadow-xl p-4 items-center gap-3 border border-[#EFEFF1]">
                  <div className="w-10 h-10 rounded-full bg-[#ECF8F2] text-[#1A7F52] flex items-center justify-center">
                    <BadgeCheck size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#101114]">کالای اورجینال</p>
                    <p className="text-[10px] text-[#858991]">با ضمانت اصالت</p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal variant="left">
              <div>
                <span className="section-label">Why Mobitel</span>
                <h2 className="section-heading mb-5">
                  چرا خرید از
                  <span className="text-[#FF702E]"> موبی‌تل؟</span>
                </h2>
                <p className="text-[#5F626A] leading-8 mb-10 max-w-xl">
                  موبی‌تل فقط یک فروشگاه نیست؛ یک تجربه خرید مطمئن و حرفه‌ای برای کسانی است که کیفیت و اصالت برایشان مهم است.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {[
                    { icon: BadgeCheck, title: 'ضمانت اصالت کالا', desc: 'تمام محصولات با ضمانت اصالت و گارانتی معتبر عرضه می‌شوند.' },
                    { icon: ShieldCheck, title: 'خرید امن و مطمئن', desc: 'فرآیند خرید شفاف با اطلاعات کامل محصول و قیمت واقعی.' },
                    { icon: Truck, title: 'ارسال سریع و مطمئن', desc: 'بسته‌بندی حرفه‌ای و ارسال سریع به سراسر ایران.' },
                    { icon: Headphones, title: 'پشتیبانی متخصص', desc: 'قبل و بعد از خرید کنار شما هستیم تا بهترین انتخاب را داشته باشید.' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="group p-5 rounded-2xl bg-white border border-[#ECECEE] hover:border-[#FF702E]/30 hover:shadow-[0_14px_36px_rgba(16,17,20,0.06)] transition-all duration-300">
                        <div className="w-12 h-12 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                          <Icon size={21} />
                        </div>
                        <h3 className="text-[15px] font-bold text-[#101114] mb-2">{item.title}</h3>
                        <p className="text-[13px] text-[#6B6E75] leading-7">{item.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* TRUST / TESTIMONIALS */}
      <section className="py-20 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Customer Trust"
              title={<>اعتماد شما، <span className="text-[#FF702E]">افتخار ما</span></>}
              subtitle="تجربه مشتریان موبی‌تل، بهترین دلیل برای انتخاب ماست."
              align="center"
            />
          </Reveal>
          <Reveal variant="stagger">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'علی محمدی', role: 'خریدار iPhone 16 Pro', text: 'ارسال خیلی سریع بود و بسته‌بندی عالی. گوشی کاملاً اورجینال و پلمپ. از خرید از موبی‌تل راضی‌ام.', rating: 5 },
                { name: 'سارا احمدی', role: 'خریدار Galaxy S24 Ultra', text: 'پشتیبانی قبل از خرید خیلی خوب راهنمایی کرد. قیمت شفاف بود و همون مدل دقیقاً رسید. حتماً دوباره خرید می‌کنم.', rating: 5 },
                { name: 'محمد رضایی', role: 'خریدار Xiaomi 14 Ultra', text: 'تنوع محصولات خوبه و مشخصات دقیق نوشته شده. تجربه خرید راحتی بود و پرداخت هم بدون مشکل انجام شد.', rating: 5 },
              ].map((t) => (
                <div key={t.name} className="bg-white border border-[#ECECEE] rounded-2xl p-7 hover:shadow-[0_18px_40px_rgba(16,17,20,0.06)] hover:-translate-y-1 transition-all duration-300">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex gap-1 text-[#FFB400]">
                      {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                    </div>
                    <Quote size={22} className="text-[#E3E4E8]" />
                  </div>
                  <p className="text-[14px] leading-8 text-[#4F5259] mb-6">{t.text}</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#101114] to-[#3A3C42] text-white flex items-center justify-center text-sm font-bold">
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
          </Reveal>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="pb-20 sm:pb-24">
        <div className="container-shell">
          <Reveal variant="scale">
            <div className="relative bg-[#101114] rounded-[32px] overflow-hidden px-8 py-12 sm:px-12 sm:py-16">
              <div className="absolute inset-0 hero-grid opacity-20" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)' }} />
              <div className="absolute top-0 left-0 w-72 h-72 bg-[#FF702E]/25 rounded-full blur-[90px] -translate-x-1/3 -translate-y-1/3" />
              <div className="absolute bottom-0 right-10 w-56 h-56 bg-[#FF702E]/15 rounded-full blur-[80px]" />
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div>
                  <span className="section-label">Newsletter</span>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 leading-tight">
                    از جدیدترین‌ها
                    <br />
                    <span className="text-[#FF702E]">باخبر شوید</span>
                  </h2>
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
                      className="flex-1 h-[54px] px-5 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-white/40 outline-none focus:border-[#FF702E] focus:bg-white/[0.14] transition-all text-sm"
                    />
                    <button type="submit" className="btn btn-primary btn-shine h-[54px] px-8 shrink-0">
                      عضویت
                    </button>
                  </form>
                  <p className="text-[11px] text-white/35 mt-4">با عضویت، از جدیدترین تخفیف‌ها و محصولات موبی‌تل باخبر می‌شوید.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
