import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Truck, Headphones, BadgeCheck, Star, ChevronLeft, Smartphone, Watch, Cable, Sparkles, Zap, Quote, ArrowUpLeft, Tablet, Cpu, Camera, Battery, ChevronDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Brand } from '@/types';
import { ProductCard } from '@/components/product/ProductCard';
import { formatToman, formatPrice, toFaDigits } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/ui/Reveal';

function AnimatedStat({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [display, setDisplay] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || done) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      setDone(true);
      io.disconnect();
      const duration = 1600;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(eased * value));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value, done]);

  return (
    <div ref={ref} className="text-center sm:text-right">
      <p className="text-[28px] sm:text-[34px] font-black text-white tracking-tight leading-none" style={{ fontFamily: 'var(--font-en)' }}>
        {display}{suffix}
      </p>
      <p className="text-[12px] text-white/55 mt-2 font-medium">{label}</p>
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  align = 'right',
  light = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  align?: 'right' | 'center';
  light?: boolean;
}) {
  return (
    <div className={cn('mb-10 sm:mb-14', align === 'center' ? 'text-center' : 'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between')}>
      <div className={cn(align === 'center' && 'mx-auto max-w-2xl')}>
        <span className={cn('section-label', light && 'before:bg-[#FF702E]')} style={light ? { color: '#FF8A55' } : undefined}>{eyebrow}</span>
        <h2 className={cn('section-heading', light && '!text-white')}>{title}</h2>
        {subtitle && <p className={cn('mt-4 text-[15px] leading-8 max-w-2xl', light ? 'text-white/60' : 'text-[#5F626A]', align === 'center' && 'mx-auto')}>{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={cn(
            'inline-flex items-center gap-2 text-sm font-bold transition-colors shrink-0 group',
            light ? 'text-[#FF8A55] hover:text-[#FF702E]' : 'text-[#FF702E] hover:text-[#E85D1C]'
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
        <div key={i} className="rounded-2xl bg-white border border-[#ECECEE] overflow-hidden">
          <div className="aspect-[4/5] bg-gradient-to-br from-[#F0F0F1] to-[#F8F8F8] animate-pulse" />
          <div className="p-5 space-y-3">
            <div className="h-3 bg-[#F0F0F1] rounded w-1/3 animate-pulse" />
            <div className="h-4 bg-[#F0F0F1] rounded w-4/5 animate-pulse" />
            <div className="h-5 bg-[#F0F0F1] rounded w-2/5 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDeal, setActiveDeal] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const select = '*, brand:brands(*), category:categories(*), images:product_images(*), variants:product_variants(*)';
        const [featuredRes, bestRes, newRes, dealRes, brandsRes] = await Promise.all([
          supabase.from('products').select(select).eq('is_active', true).eq('is_featured', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).eq('is_bestseller', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).eq('is_new', true).order('created_at', { ascending: false }).limit(4),
          supabase.from('products').select(select).eq('is_active', true).not('sale_price', 'is', null).order('updated_at', { ascending: false }).limit(6),
          supabase.from('brands').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        ]);
        if (!alive) return;
        setFeatured((featuredRes.data as Product[]) || []);
        setBestsellers((bestRes.data as Product[]) || []);
        setNewArrivals((newRes.data as Product[]) || []);
        setDeals((dealRes.data as Product[]) || []);
        setBrands((brandsRes.data as Brand[]) || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const brandList = brands.length > 0 ? brands : [
    { id: '1', name: 'Apple', name_fa: 'اپل', slug: 'apple' },
    { id: '2', name: 'Samsung', name_fa: 'سامسونگ', slug: 'samsung' },
    { id: '3', name: 'Xiaomi', name_fa: 'شیائومی', slug: 'xiaomi' },
    { id: '4', name: 'Google', name_fa: 'گوگل', slug: 'google' },
    { id: '5', name: 'Nothing', name_fa: 'ناتینگ', slug: 'nothing' },
    { id: '6', name: 'OnePlus', name_fa: 'وان‌پلاس', slug: 'oneplus' },
  ] as Brand[];

  const dealProduct = (deals.length > 0 ? deals : featured)[activeDeal] || (deals.length > 0 ? deals : featured)[0] || null;

  return (
    <div className="bg-white overflow-x-clip">
      {/* ==================== HERO ==================== */}
      <section className="relative min-h-[92svh] bg-[#0C0D10] text-white overflow-hidden flex items-center">
        {/* Ambient background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_40%,rgba(255,112,46,0.28),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_20%_80%,rgba(255,112,46,0.14),transparent_60%)]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-l from-transparent via-white/10 to-transparent" />
          <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '72px 72px' }} />
          <div className="ambient-orb animate-orb w-[520px] h-[520px] bg-[#FF702E]/20 top-[-80px] right-[15%]" />
          <div className="ambient-orb animate-orb-slow w-[320px] h-[320px] bg-[#FF702E]/10 bottom-[10%] left-[8%]" />
          {/* Decorative giant text */}
          <div className="absolute left-[-2%] bottom-[8%] text-[18vw] font-black leading-none tracking-tighter text-white/[0.025] select-none pointer-events-none" style={{ fontFamily: 'var(--font-en)' }}>
            MOBITEL
          </div>
          {/* Rings */}
          <div className="absolute top-[12%] left-[6%] w-[340px] h-[340px] rounded-full border border-white/[0.06] animate-spin-slow hidden lg:block" />
          <div className="absolute top-[18%] left-[9%] w-[220px] h-[220px] rounded-full border border-[#FF702E]/15 hidden lg:block" style={{ animation: 'spinSlow 18s linear infinite reverse' }} />
        </div>

        <div className="container-shell relative z-10 py-10 lg:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Copy */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="fade-up" style={{ animationDelay: '0.05s' }}>
                <span className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.07] border border-white/10 backdrop-blur-md text-[12px] font-bold text-white/90 mb-7">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF702E] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF702E]"></span>
                  </span>
                  <span className="tracking-[0.16em] uppercase" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL Digital Store</span>
                  <Sparkles size={13} className="text-[#FF702E]" />
                </span>
              </div>

              <div className="mb-6">
                <h1 className="text-[clamp(40px,6.8vw,84px)] font-black leading-[1.08] tracking-[-0.035em]">
                  <span className="hero-title-line"><span style={{ animationDelay: '0.08s' }}>نسل جدید</span></span>
                  <span className="hero-title-line">
                    <span style={{ animationDelay: '0.18s' }}>
                      <span className="text-transparent bg-clip-text bg-gradient-to-l from-[#FF702E] via-[#FF9A5A] to-[#FF702E] animate-gradient">موبایل</span>
                      <span className="text-white/90">،</span>
                    </span>
                  </span>
                  <span className="hero-title-line"><span style={{ animationDelay: '0.28s' }}>انتخاب هوشمند.</span></span>
                </h1>
              </div>

              <p className="fade-up text-[15px] sm:text-[18px] leading-9 text-white/62 max-w-[540px] mb-10" style={{ animationDelay: '0.38s' }}>
                در موبی‌تل، جدیدترین گوشی‌های دنیا را با <span className="text-white font-semibold">ضمانت اصالت</span>، قیمت شفاف و تجربه خریدی لوکس انتخاب کنید.
              </p>

              <div className="fade-up flex flex-wrap items-center gap-4 mb-12" style={{ animationDelay: '0.46s' }}>
                <Link to="/shop" className="btn btn-primary btn-shine !h-[54px] !px-8 !text-[15px] shadow-[0_16px_40px_rgba(255,112,46,0.35)]">
                  مشاهده محصولات
                  <ArrowLeft size={17} />
                </Link>
                <Link to="/shop?sort=bestseller" className="group inline-flex items-center gap-3 h-[54px] px-7 rounded-xl border border-white/15 text-white/90 font-bold text-[15px] hover:bg-white hover:text-[#101114] transition-all duration-300">
                  <span className="w-8 h-8 rounded-full bg-white/10 group-hover:bg-[#FF702E]/10 flex items-center justify-center transition-colors">
                    <ChevronLeft size={15} className="group-hover:text-[#FF702E] transition-colors" />
                  </span>
                  پرفروش‌ترین‌ها
                </Link>
              </div>

              <div className="fade-up grid grid-cols-3 gap-5 sm:gap-8 max-w-[520px] pt-8 border-t border-white/10" style={{ animationDelay: '0.56s' }}>
                <AnimatedStat value={100} suffix="٪" label="ضمانت اصالت کالا" />
                <AnimatedStat value={24} suffix="ساعت" label="ارسال سریع تهران" />
                <AnimatedStat value={7} suffix="روز" label="ضمانت بازگشت" />
              </div>
            </div>

            {/* Visual */}
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative mx-auto max-w-[620px] px-4 sm:px-8 lg:px-0">
                {/* Glow behind */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] aspect-square rounded-full bg-[#FF702E]/25 blur-[90px] pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[58%] aspect-square rounded-full border border-white/[0.07]" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] aspect-square rounded-full border border-white/[0.05]" />

                <div className="relative animate-float-slow">
                  <div className="relative mx-auto w-[82%] sm:w-[78%] aspect-[3/4] rounded-[44px] overflow-hidden border border-white/10 shadow-[0_40px_120px_rgba(0,0,0,0.55)] bg-[#18191D]">
                    <img
                      src="https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1400&q=85&auto=format&fit=crop"
                      alt="iPhone 16 Pro Max - موبی‌تل"
                      className="w-full h-full object-cover"
                      fetchPriority="high"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D10] via-[#0C0D10]/10 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0C0D10]/30 to-transparent" />
                    <div className="absolute top-5 right-5">
                      <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold">
                        <Zap size={13} className="text-[#FF702E]" />
                        پرچمدار جدید
                      </span>
                    </div>
                    <div className="absolute bottom-0 right-0 left-0 p-6 sm:p-8">
                      <p className="text-[#FF702E] text-[11px] font-bold tracking-[0.25em] uppercase mb-2" style={{ fontFamily: 'var(--font-en)' }}>Flagship</p>
                      <p className="text-white text-2xl sm:text-3xl font-black tracking-tight mb-1">iPhone 16 Pro Max</p>
                      <p className="text-white/60 text-sm mb-5">تیتانیوم. قدرت. بی‌رقابت.</p>
                      <Link to="/product/iphone-16-pro-max" className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#FF702E] text-white text-sm font-bold hover:bg-[#ff7f42] transition-colors shadow-lg shadow-[#FF702E]/25">
                        خرید کنید
                        <ArrowLeft size={15} />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Floating spec cards */}
                <div className="hidden sm:block absolute top-[10%] -right-2 lg:-right-4 float-y z-20">
                  <div className="glass-card !bg-white/10 !border-white/15 backdrop-blur-xl rounded-2xl p-4 shadow-2xl min-w-[170px]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FF702E]/20 text-[#FF702E] flex items-center justify-center">
                        <Cpu size={18} />
                      </div>
                      <div>
                        <p className="text-[10px] text-white/50 mb-0.5">پردازنده</p>
                        <p className="text-sm font-bold text-white">A18 Pro</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:block absolute bottom-[18%] -left-2 lg:-left-6 float-y-delay z-20">
                  <div className="glass-card !bg-white/10 !border-white/15 backdrop-blur-xl rounded-2xl p-4 shadow-2xl min-w-[170px]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FF702E]/20 text-[#FF702E] flex items-center justify-center">
                        <Camera size={18} />
                      </div>
                      <div>
                        <p className="text-[10px] text-white/50 mb-0.5">دوربین</p>
                        <p className="text-sm font-bold text-white">48MP Pro</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden lg:block absolute top-[48%] -left-10 z-20">
                  <div className="bg-[#FF702E] text-white rounded-2xl px-5 py-4 shadow-[0_18px_40px_rgba(255,112,46,0.4)] rotate-[-6deg]">
                    <p className="text-[10px] text-white/80 mb-1">شروع قیمت</p>
                    <p className="text-lg font-black">۹۴,۹۰۰,۰۰۰ <span className="text-[11px] font-medium">تومان</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll hint */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden lg:flex flex-col items-center gap-2 text-white/35">
          <span className="text-[10px] tracking-[0.25em] uppercase" style={{ fontFamily: 'var(--font-en)' }}>Scroll</span>
          <ChevronDown size={16} className="animate-bounce" />
        </div>
      </section>

      {/* ==================== FEATURE STRIP ==================== */}
      <section className="relative z-20 -mt-2">
        <div className="container-shell">
          <div className="bg-white rounded-[24px] border border-[#EAEAEA] shadow-[0_20px_60px_rgba(16,17,20,0.08)] px-6 sm:px-8 py-5 sm:py-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              {[
                { icon: ShieldCheck, title: 'ضمانت اصالت', desc: 'کالای ۱۰۰٪ اورجینال' },
                { icon: Truck, title: 'ارسال سریع', desc: 'تحویل امن و به‌موقع' },
                { icon: Headphones, title: 'پشتیبانی تخصصی', desc: 'راهنمایی قبل و بعد خرید' },
                { icon: BadgeCheck, title: 'خرید مطمئن', desc: 'قیمت شفاف و پرداخت امن' },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className={cn('flex items-center gap-4', idx > 0 && 'lg:border-r lg:border-[#EFEFF1] lg:pr-6')}>
                    <div className="w-12 h-12 rounded-2xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center shrink-0">
                      <Icon size={21} />
                    </div>
                    <div>
                      <p className="text-[14px] font-extrabold text-[#101114]">{item.title}</p>
                      <p className="text-[11px] text-[#7A7D84] mt-1">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== BRANDS MARQUEE ==================== */}
      <section className="py-12 sm:py-14 overflow-hidden">
        <div className="container-shell mb-7">
          <div className="flex items-center gap-6">
            <p className="text-[11px] font-bold text-[#858991] tracking-[0.22em] uppercase whitespace-nowrap" style={{ fontFamily: 'var(--font-en)' }}>Top Brands</p>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#DCDDDF] to-transparent" />
            <p className="text-[12px] text-[#858991] hidden sm:block">برندهایی که به آن‌ها اعتماد دارید</p>
          </div>
        </div>
        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
          <div className="marquee-track">
            {[...brandList, ...brandList, ...brandList, ...brandList].map((b, i) => (
              <Link key={`${b.id}-${i}`} to={`/shop?brand=${b.slug}`} className="group mx-3 sm:mx-4 shrink-0">
                <div className="w-[150px] sm:w-[190px] h-[84px] sm:h-[96px] rounded-2xl border border-[#E8E8EA] bg-[#FAFAFA] hover:bg-white hover:border-[#FF702E]/40 hover:shadow-[0_14px_40px_rgba(255,112,46,0.10)] transition-all duration-300 flex flex-col items-center justify-center gap-1.5 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#FF702E]/0 to-[#FF702E]/0 group-hover:from-[#FF702E]/[0.03] group-hover:to-transparent transition-all" />
                  <span className="text-[20px] sm:text-[24px] font-extrabold tracking-wide text-[#101114] group-hover:text-[#FF702E] transition-colors" style={{ fontFamily: 'var(--font-en)' }}>
                    {b.name}
                  </span>
                  <span className="text-[10px] text-[#9A9DA3] font-medium">{b.name_fa}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== FEATURED ==================== */}
      <section className="py-16 sm:py-24 relative">
        <div className="absolute top-20 right-0 w-[420px] h-[420px] bg-[#FF702E]/[0.04] rounded-full blur-3xl pointer-events-none" />
        <div className="container-shell relative">
          <Reveal>
            <SectionHeader
              eyebrow="Featured Collection"
              title={<>منتخب <span className="text-[#FF702E]">موبی‌تل</span></>}
              subtitle="منتخب‌ترین گوشی‌ها برای کسانی که بهترین را می‌خواهند."
              actionLabel="مشاهده همه محصولات"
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

      {/* ==================== CINEMATIC PROMO BENTO ==================== */}
      <section className="pb-6 sm:pb-10">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Reveal variant="scale" className="lg:col-span-7">
              <div className="group relative rounded-[32px] overflow-hidden bg-[#101114] min-h-[460px] sm:min-h-[520px] flex items-end">
                <img
                  src="https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=1600&q=80&auto=format&fit=crop"
                  alt="گلکسی اس ۲۴ اولترا"
                  className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-[1.03] transition-transform duration-[1400ms] ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/45 to-[#101114]/10" />
                <div className="absolute inset-0 bg-gradient-to-l from-[#101114]/60 via-transparent to-transparent" />
                <div className="absolute top-8 left-8 w-40 h-40 rounded-full bg-[#FF702E]/30 blur-[70px] pointer-events-none" />
                <div className="relative z-10 p-8 sm:p-10 lg:p-12 max-w-xl">
                  <span className="inline-flex items-center gap-3 text-[#FF702E] text-xs font-bold tracking-[0.2em] uppercase mb-5">
                    <span className="w-8 h-px bg-[#FF702E]" />
                    Galaxy AI
                  </span>
                  <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.15] mb-5 tracking-tight">
                    قدرتی که
                    <br />
                    <span className="text-[#FF702E]">جایگزین ندارد.</span>
                  </h3>
                  <p className="text-white/68 text-[14px] sm:text-[15px] leading-8 mb-8 max-w-md">
                    Galaxy S24 Ultra با هوش مصنوعی Galaxy AI، دوربین ۲۰۰ مگاپیکسل و بدنه تیتانیومی؛ ساخته‌شده برای فراتر از انتظار.
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link to="/product/galaxy-s24-ultra" className="btn btn-primary btn-shine">
                      خرید Galaxy S24 Ultra
                      <ArrowLeft size={16} />
                    </Link>
                    <span className="text-white/70 text-sm">از <span className="text-white font-bold">۷۶,۹۰۰,۰۰۰</span> تومان</span>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal variant="left" className="lg:col-span-5">
              <div className="group relative rounded-[32px] overflow-hidden bg-[#F3F3F1] min-h-[460px] sm:min-h-[520px] flex items-end border border-[#EAEAE8]">
                <img
                  src="https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=1200&q=80&auto=format&fit=crop"
                  alt="آیفون ۱۶ پرو"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-[1400ms] ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/85 via-[#101114]/20 to-transparent" />
                <div className="relative z-10 p-8 sm:p-10 w-full">
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/15 text-white text-[10px] font-bold tracking-[0.18em] uppercase mb-4" style={{ fontFamily: 'var(--font-en)' }}>
                    Apple Intelligence
                  </span>
                  <h3 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-3">iPhone 16 Pro</h3>
                  <p className="text-white/68 text-sm leading-7 mb-6 max-w-sm">طراحی تیتانیومی، دوربین حرفه‌ای و قدرت A18 Pro در یک تجربه بی‌نقص.</p>
                  <Link to="/product/iphone-16-pro" className="inline-flex items-center gap-2 text-sm font-bold text-white group/link">
                    مشاهده محصول
                    <span className="w-8 h-8 rounded-full bg-[#FF702E] flex items-center justify-center transition-transform group-hover/link:-translate-x-1">
                      <ArrowLeft size={14} />
                    </span>
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ==================== CATEGORIES ==================== */}
      <section className="py-16 sm:py-24 bg-[#FAFAF8]">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Browse Categories"
              title={<>خرید بر اساس <span className="text-[#FF702E]">دسته‌بندی</span></>}
              subtitle="مسیر سریع به چیزی که دقیقاً می‌خواهید."
            />
          </Reveal>
          <Reveal variant="stagger">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { title: 'گوشی موبایل', desc: 'پرچمدار تا میان‌رده', to: '/shop?category=smartphones', img: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=900&q=80&auto=format&fit=crop', icon: Smartphone, accent: 'قدرت در دستان شما' },
                { title: 'لوازم جانبی', desc: 'شارژر، قاب، هندزفری', to: '/shop?category=accessories', img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=900&q=80&auto=format&fit=crop', icon: Cable, accent: 'تکمیل سبک دیجیتال' },
                { title: 'تبلت', desc: 'کار، سرگرمی و خلاقیت', to: '/shop?category=tablets', img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=900&q=80&auto=format&fit=crop', icon: Tablet, accent: 'بزرگ‌تر ببین، بهتر بساز' },
                { title: 'پوشیدنی', desc: 'ساعت و دستبند هوشمند', to: '/shop?category=wearables', img: 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=900&q=80&auto=format&fit=crop', icon: Watch, accent: 'هوشمندتر زندگی کن' },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    className="group relative rounded-[28px] overflow-hidden min-h-[340px] bg-[#101114] flex items-end p-6 shadow-[0_12px_36px_rgba(16,17,20,0.10)] isolate"
                  >
                    <img src={cat.img} alt={cat.title} className="absolute inset-0 w-full h-full object-cover opacity-[0.72] group-hover:opacity-[0.55] group-hover:scale-[1.07] transition-all duration-700 ease-out" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/30 to-[#101114]/5" />
                    <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[28px] pointer-events-none" />
                    <div className="absolute top-5 left-5 w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                      <ArrowUpLeft size={17} />
                    </div>
                    <div className="relative z-10 w-full">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md text-white flex items-center justify-center mb-5 border border-white/10 group-hover:bg-[#FF702E] group-hover:border-[#FF702E] transition-all duration-300">
                        <Icon size={20} />
                      </div>
                      <p className="text-[10px] font-bold text-[#FF9A6A] tracking-[0.12em] mb-2 uppercase">{cat.accent}</p>
                      <h3 className="text-[26px] font-black text-white mb-1.5 leading-tight">{cat.title}</h3>
                      <p className="text-sm text-white/62 mb-5">{cat.desc}</p>
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                        مشاهده محصولات
                        <ChevronLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-1 text-[#FF702E]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== NEW ARRIVALS ==================== */}
      <section className="py-16 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="New Arrivals"
              title={<>جدیدترین <span className="text-[#FF702E]">رسیده‌ها</span></>}
              subtitle="تازه‌ترین محصولاتی که همین حالا به موبی‌تل اضافه شده‌اند."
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

      {/* ==================== DEALS / SPOTLIGHT ==================== */}
      <section className="py-20 sm:py-28 bg-[#0C0D10] text-white overflow-hidden relative">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-[10%] w-[600px] h-[600px] bg-[#FF702E]/18 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-[-10%] left-[5%] w-[420px] h-[420px] bg-[#FF702E]/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)', backgroundSize: '72px 72px' }} />
        </div>
        <div className="container-shell relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <Reveal variant="right">
              <div>
                <span className="section-label" style={{ color: '#FF8A55' }}>Special Deals</span>
                <h2 className="text-[clamp(32px,4.8vw,58px)] font-black leading-[1.1] tracking-[-0.02em] text-white mb-5">
                  پیشنهادهایی که
                  <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-l from-[#FF702E] to-[#FFB088]">نمی‌شود رد کرد.</span>
                </h2>
                <p className="text-white/60 text-[15px] leading-8 max-w-lg mb-10">
                  منتخب محصولات با قیمت ویژه. همین حالا انتخاب کن قبل از اینکه موجودی تمام شود.
                </p>

                <div className="space-y-3">
                  {(deals.length > 0 ? deals : featured).slice(0, 3).map((p, idx) => {
                    const price = Number(p.sale_price ?? p.base_price);
                    const original = Number(p.base_price);
                    const off = original > price ? Math.round(((original - price) / original) * 100) : 0;
                    const active = activeDeal === idx;
                    const img = p.images?.find(i => i.is_primary)?.url || p.images?.[0]?.url || '';
                    return (
                      <button
                        key={p.id}
                        onClick={() => setActiveDeal(idx)}
                        className={cn(
                          'w-full text-right flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300',
                          active
                            ? 'bg-white/[0.10] border-[#FF702E]/60 shadow-[0_12px_34px_rgba(255,112,46,0.14)]'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                        )}
                      >
                        <div className="w-16 h-16 rounded-xl bg-white/10 overflow-hidden shrink-0 border border-white/10">
                          {img ? <img src={img} alt={p.name_fa} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full bg-white/5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{p.name_fa}</p>
                          <p className="text-xs text-white/40 mt-1" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                        </div>
                        <div className="text-left shrink-0">
                          {off > 0 && <p className="text-[11px] text-[#FF8A55] font-bold mb-1">{toFaDigits(off)}٪ تخفیف</p>}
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
                <div className="absolute -inset-6 bg-[radial-gradient(ellipse_at_center,rgba(255,112,46,0.25),transparent_65%)] blur-2xl pointer-events-none" />
                <div className="relative bg-gradient-to-br from-[#1C1E24] to-[#121318] rounded-[36px] border border-white/10 p-6 sm:p-8 lg:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
                  <div className="absolute top-0 left-10 right-10 h-px bg-gradient-to-l from-transparent via-[#FF702E]/50 to-transparent" />
                  {(() => {
                    const p = dealProduct;
                    if (!p) return <div className="aspect-square rounded-2xl bg-white/5 animate-pulse" />;
                    const img = p.images?.find(i => i.is_primary)?.url || p.images?.[0]?.url || '';
                    const price = Number(p.sale_price ?? p.base_price);
                    const original = Number(p.base_price);
                    const off = original > price ? Math.round(((original - price) / original) * 100) : 0;
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center">
                        <div className="relative aspect-square rounded-[24px] bg-gradient-to-br from-white/[0.08] to-white/[0.02] overflow-hidden border border-white/10 group">
                          <div className="absolute inset-0 product-spotlight-glow opacity-80" />
                          {img ? (
                            <img src={img} alt={p.name_fa} className="relative w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                          ) : (
                            <div className="w-full h-full bg-white/5" />
                          )}
                          {off > 0 && (
                            <span className="absolute top-4 right-4 h-9 px-3 rounded-xl bg-[#FF702E] text-white text-xs font-black inline-flex items-center shadow-lg shadow-[#FF702E]/30">
                              {toFaDigits(off)}٪ تخفیف
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#FF702E] tracking-[0.2em] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                          <h3 className="text-2xl sm:text-[30px] font-black text-white leading-10 mb-4">{p.name_fa}</h3>
                          <p className="text-sm text-white/55 leading-7 mb-7 line-clamp-3">{p.short_description || p.description}</p>
                          <div className="mb-8">
                            {original > price && <p className="text-sm text-white/30 line-through mb-1">{formatToman(original)}</p>}
                            <div className="flex items-baseline gap-2">
                              <p className="text-3xl font-black text-white">{formatToman(price)}</p>
                              <span className="text-sm text-white/45">تومان</span>
                            </div>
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

      {/* ==================== BESTSELLERS ==================== */}
      <section className="py-16 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Bestsellers"
              title={<>پرفروش‌ترین‌های <span className="text-[#FF702E]">موبی‌تل</span></>}
              subtitle="انتخاب‌هایی که کاربران موبی‌تل بارها به آن‌ها اعتماد کرده‌اند."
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

      {/* ==================== LIFESTYLE VISUAL BREAK ==================== */}
      <section className="py-4">
        <div className="container-shell">
          <Reveal variant="scale">
            <div className="relative rounded-[36px] overflow-hidden min-h-[420px] sm:min-h-[500px] flex items-center bg-[#111215]">
              <img
                src="https://images.unsplash.com/photo-1611472173362-3f53dbd65d80?w=1800&q=80&auto=format&fit=crop"
                alt="تجربه پرمیوم موبایل"
                className="absolute inset-0 w-full h-full object-cover opacity-45"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#101114]/40 via-[#101114]/60 to-[#101114]/90" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/70 via-transparent to-[#101114]/20" />
              <div className="relative z-10 w-full p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10">
                <div className="max-w-2xl">
                  <span className="section-label" style={{ color: '#FF8A55' }}>The Mobitel Experience</span>
                  <h2 className="text-[clamp(30px,4.8vw,58px)] font-black text-white leading-[1.12] tracking-tight mb-5">
                    فقط یک گوشی نمی‌خرید.
                    <br />
                    <span className="text-[#FF702E]">یک انتخاب هوشمند</span> می‌کنید.
                  </h2>
                  <p className="text-white/65 text-[15px] sm:text-base leading-8 max-w-xl">
                    از مقایسه تا خرید، همه‌چیز در موبی‌تل طوری طراحی شده که با اطمینان انتخاب کنید.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row lg:flex-col gap-4 shrink-0">
                  <Link to="/shop" className="btn btn-primary btn-shine !px-8">
                    ورود به فروشگاه
                    <ArrowLeft size={16} />
                  </Link>
                  <Link to="/about" className="btn !bg-white/10 !text-white !border-white/20 hover:!bg-white hover:!text-[#101114] !px-8 backdrop-blur">
                    درباره موبی‌تل
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== WHY MOBITEL ==================== */}
      <section className="py-16 sm:py-24 bg-[#FAFAF8] overflow-hidden">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-16 items-center">
            <Reveal variant="right">
              <div className="relative">
                <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full border border-[#FF702E]/20 hidden sm:block" />
                <div className="absolute -bottom-10 -left-8 w-52 h-52 rounded-full bg-[#FF702E]/10 blur-2xl" />
                <div className="relative rounded-[36px] overflow-hidden aspect-[4/5] bg-[#EAEAE8] shadow-[0_30px_90px_rgba(16,17,20,0.14)]">
                  <img
                    src="https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=1200&q=80&auto=format&fit=crop"
                    alt="تجربه خرید موبایل از موبی‌تل"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/45 via-transparent to-transparent" />
                  <div className="absolute bottom-6 right-6 left-6">
                    <div className="glass-card !bg-white/12 !border-white/20 backdrop-blur-xl rounded-2xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-white font-black text-lg" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL</p>
                        <p className="text-white/65 text-xs mt-1">تجربه‌ای متفاوت از خرید موبایل</p>
                      </div>
                      <div className="w-11 h-11 rounded-full bg-[#FF702E] flex items-center justify-center text-white shrink-0">
                        <Sparkles size={18} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hidden sm:flex absolute top-8 -left-4 lg:-left-8 bg-white rounded-2xl shadow-[0_18px_50px_rgba(16,17,20,0.12)] p-4 items-center gap-3 border border-[#EFEFF1]">
                  <div className="w-11 h-11 rounded-2xl bg-[#ECF8F2] text-[#1A7F52] flex items-center justify-center">
                    <BadgeCheck size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#101114]">کالای اورجینال</p>
                    <p className="text-[11px] text-[#858991]">با ضمانت اصالت موبی‌تل</p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal variant="left">
              <div>
                <span className="section-label">Why Mobitel</span>
                <h2 className="section-heading mb-5">
                  چرا <span className="text-[#FF702E]">موبی‌تل</span>؟
                </h2>
                <p className="text-[#5F626A] leading-8 mb-10 max-w-xl">
                  موبی‌تل فقط یک فروشگاه نیست؛ یک استاندارد جدید از خرید موبایل است. از اصالت کالا تا تجربه کاربری، همه‌چیز با دقت طراحی شده.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {[
                    { icon: BadgeCheck, title: 'ضمانت اصالت کالا', desc: 'تمام محصولات اورجینال و با ضمانت معتبر ارائه می‌شوند.' },
                    { icon: ShieldCheck, title: 'خرید امن و شفاف', desc: 'قیمت واقعی، مشخصات دقیق و فرآیند خرید بدون ابهام.' },
                    { icon: Truck, title: 'ارسال سریع و مطمئن', desc: 'بسته‌بندی حرفه‌ای و ارسال سریع به سراسر ایران.' },
                    { icon: Headphones, title: 'پشتیبانی متخصص', desc: 'قبل و بعد از خرید کنار شما هستیم تا درست انتخاب کنید.' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="group p-5 rounded-2xl bg-white border border-[#ECECEE] hover:border-[#FF702E]/30 hover:shadow-[0_16px_40px_rgba(16,17,20,0.07)] transition-all duration-300 hover:-translate-y-1">
                        <div className="w-12 h-12 rounded-2xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-[#FF702E] group-hover:text-white transition-all duration-300">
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

      {/* ==================== TESTIMONIALS ==================== */}
      <section className="py-16 sm:py-24">
        <div className="container-shell">
          <Reveal>
            <SectionHeader
              eyebrow="Customer Trust"
              title={<>اعتماد شما، <span className="text-[#FF702E]">افتخار ماست</span></>}
              subtitle="تجربه واقعی مشتریانی که موبی‌تل را انتخاب کرده‌اند."
              align="center"
            />
          </Reveal>
          <Reveal variant="stagger">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'علی محمدی', role: 'خریدار iPhone 16 Pro', text: 'بسته‌بندی عالی، ارسال سریع و گوشی کاملاً اورجینال. از لحظه خرید تا تحویل همه‌چیز حرفه‌ای بود.', rating: 5 },
                { name: 'سارا احمدی', role: 'خریدار Galaxy S24 Ultra', text: 'مشخصات محصول دقیق بود و پشتیبانی واقعاً راهنمایی کرد. خرید از موبی‌تل حس اعتماد می‌دهد.', rating: 5 },
                { name: 'محمد رضایی', role: 'خریدار Xiaomi 14 Ultra', text: 'رابط سایت عالی بود و خرید خیلی راحت انجام شد. قیمت شفاف و بدون استرس. پیشنهاد می‌کنم.', rating: 5 },
              ].map((t) => (
                <div key={t.name} className="bg-white border border-[#ECECEE] rounded-[24px] p-7 hover:shadow-[0_20px_50px_rgba(16,17,20,0.07)] hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-[#FF702E]/[0.04] rounded-full blur-2xl group-hover:bg-[#FF702E]/[0.08] transition-colors" />
                  <div className="flex items-center justify-between mb-5 relative">
                    <div className="flex gap-1 text-[#FFB400]">
                      {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                    </div>
                    <Quote size={22} className="text-[#E3E4E8]" />
                  </div>
                  <p className="text-[14px] leading-8 text-[#4F5259] mb-7 relative">{t.text}</p>
                  <div className="flex items-center gap-3 relative">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#101114] to-[#3A3C42] text-white flex items-center justify-center text-sm font-bold ring-4 ring-[#F7F7F8]">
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

      {/* ==================== NEWSLETTER ==================== */}
      <section className="pb-20 sm:pb-24">
        <div className="container-shell">
          <Reveal variant="scale">
            <div className="relative bg-[#0C0D10] rounded-[36px] overflow-hidden px-8 py-12 sm:px-12 sm:py-16">
              <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
              <div className="absolute top-0 left-0 w-80 h-80 bg-[#FF702E]/25 rounded-full blur-[100px] -translate-x-1/3 -translate-y-1/3" />
              <div className="absolute bottom-0 right-0 w-72 h-72 bg-[#FF702E]/15 rounded-full blur-[90px] translate-x-1/4 translate-y-1/4" />
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div>
                  <span className="section-label" style={{ color: '#FF8A55' }}>Newsletter</span>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 leading-tight">
                    زودتر از همه
                    <br />
                    <span className="text-[#FF702E]">خبر دار شو.</span>
                  </h2>
                  <p className="text-white/60 text-[15px] leading-8 max-w-lg">
                    جدیدترین محصولات، پیشنهادهای ویژه و تخفیف‌های موبی‌تل را مستقیم دریافت کن.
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
                      className="flex-1 h-[54px] px-5 rounded-xl bg-white/[0.08] border border-white/15 text-white placeholder:text-white/35 outline-none focus:border-[#FF702E] focus:bg-white/[0.12] transition-all text-sm backdrop-blur"
                    />
                    <button type="submit" className="btn btn-primary btn-shine h-[54px] px-8 shrink-0">
                      عضویت
                      <ArrowLeft size={16} />
                    </button>
                  </form>
                  <p className="text-[11px] text-white/35 mt-4 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-[#FF702E]" />
                    بدون اسپم. فقط خبرهای مهم و پیشنهادهای واقعی.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
