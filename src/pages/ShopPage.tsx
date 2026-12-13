import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronDown, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Brand, Category } from '@/types';
import { ProductCard } from '@/components/product/ProductCard';
import { toFaDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

const SORTS = [
  { value: 'newest', label: 'جدیدترین' },
  { value: 'bestseller', label: 'پرفروش‌ترین' },
  { value: 'price_asc', label: 'ارزان‌ترین' },
  { value: 'price_desc', label: 'گران‌ترین' },
  { value: 'discount', label: 'بیشترین تخفیف' },
];

function getMinPrice(p: Product): number {
  const vs = (p.variants || []).filter(v => v.is_active);
  if (vs.length > 0) {
    return Math.min(...vs.map(v => Number(v.sale_price ?? v.price)));
  }
  return Number(p.sale_price ?? p.base_price);
}
function getMaxPrice(p: Product): number {
  const vs = (p.variants || []).filter(v => v.is_active);
  if (vs.length > 0) {
    return Math.max(...vs.map(v => Number(v.sale_price ?? v.price)));
  }
  return Number(p.sale_price ?? p.base_price);
}
function hasDiscount(p: Product): boolean {
  const vs = (p.variants || []).filter(v => v.is_active);
  if (vs.length > 0) return vs.some(v => v.sale_price != null && Number(v.sale_price) < Number(v.price));
  return p.sale_price != null && Number(p.sale_price) < Number(p.base_price);
}
function inStock(p: Product): boolean {
  const vs = (p.variants || []).filter(v => v.is_active);
  if (vs.length === 0) return true;
  return vs.some(v => v.stock > 0);
}

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = params.get('q') || '';
  const brandSlug = params.get('brand') || '';
  const categorySlug = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const minPriceParam = params.get('min') || '';
  const maxPriceParam = params.get('max') || '';
  const inStockOnly = params.get('stock') === '1';
  const ramFilter = params.get('ram') || '';
  const storageFilter = params.get('storage') || '';
  const [qInput, setQInput] = useState(q);

  useEffect(() => { setQInput(q); }, [q]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [pRes, bRes, cRes] = await Promise.all([
          supabase
            .from('products')
            .select('*, brand:brands(*), category:categories(*), images:product_images(*), variants:product_variants(*), specifications:product_specifications(*)')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase.from('brands').select('*').eq('is_active', true).order('sort_order'),
          supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
        ]);
        if (!alive) return;
        setProducts((pRes.data as Product[]) || []);
        setBrands((bRes.data as Brand[]) || []);
        setCategories((cRes.data as Category[]) || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const availableRams = useMemo(() => {
    const s = new Set<string>();
    products.forEach(p => (p.variants || []).forEach(v => { if (v.ram && v.is_active) s.add(v.ram); }));
    return Array.from(s).sort();
  }, [products]);

  const availableStorages = useMemo(() => {
    const s = new Set<string>();
    products.forEach(p => (p.variants || []).forEach(v => { if (v.storage && v.is_active) s.add(v.storage); }));
    return Array.from(s);
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (q) {
      const term = q.toLowerCase().trim();
      list = list.filter(p => {
        const hay = [
          p.name, p.name_fa, p.description, p.short_description,
          p.brand?.name, p.brand?.name_fa,
          p.category?.name, p.category?.name_fa,
          ...(p.specifications || []).map(s => `${s.label} ${s.value}`),
        ].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(term);
      });
    }

    if (brandSlug) {
      list = list.filter(p => p.brand?.slug === brandSlug);
    }
    if (categorySlug) {
      list = list.filter(p => p.category?.slug === categorySlug);
    }
    if (inStockOnly) {
      list = list.filter(inStock);
    }
    if (minPriceParam) {
      const min = Number(minPriceParam);
      if (!Number.isNaN(min)) list = list.filter(p => getMaxPrice(p) >= min);
    }
    if (maxPriceParam) {
      const max = Number(maxPriceParam);
      if (!Number.isNaN(max)) list = list.filter(p => getMinPrice(p) <= max);
    }
    if (ramFilter) {
      list = list.filter(p => (p.variants || []).some(v => v.ram === ramFilter && v.is_active));
    }
    if (storageFilter) {
      list = list.filter(p => (p.variants || []).some(v => v.storage === storageFilter && v.is_active));
    }

    switch (sort) {
      case 'price_asc':
        list.sort((a, b) => getMinPrice(a) - getMinPrice(b));
        break;
      case 'price_desc':
        list.sort((a, b) => getMinPrice(b) - getMinPrice(a));
        break;
      case 'discount':
        list.sort((a, b) => {
          const da = hasDiscount(a) ? 1 : 0;
          const db = hasDiscount(b) ? 1 : 0;
          if (db !== da) return db - da;
          return getMinPrice(a) - getMinPrice(b);
        });
        break;
      case 'bestseller':
        list.sort((a, b) => (b.is_bestseller ? 1 : 0) - (a.is_bestseller ? 1 : 0));
        break;
      case 'featured':
        list.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
        break;
      case 'newest':
      default:
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }

    return list;
  }, [products, q, brandSlug, categorySlug, sort, minPriceParam, maxPriceParam, inStockOnly, ramFilter, storageFilter]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  const clearAll = () => setParams({});

  const activeFilterCount = [brandSlug, categorySlug, minPriceParam, maxPriceParam, inStockOnly ? '1' : '', ramFilter, storageFilter, q].filter(Boolean).length;

  const activeBrand = brands.find(b => b.slug === brandSlug);
  const activeCategory = categories.find(c => c.slug === categorySlug);

  const pageTitle = q
    ? `نتایج جستجو: ${q}`
    : activeBrand
      ? `گوشی‌های ${activeBrand.name_fa || activeBrand.name}`
      : activeCategory
        ? activeCategory.name_fa
        : 'فروشگاه موبی‌تل';

  const Filters = (
    <div className="space-y-8">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#101114]">فیلترها</h3>
          {activeFilterCount > 0 && (
            <button onClick={clearAll} className="text-xs text-[#FF702E] hover:underline">حذف همه</button>
          )}
        </div>
        <div className="relative">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9DA3]" />
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setParam('q', qInput.trim());
            }}
            onBlur={() => { if (qInput.trim() !== q) setParam('q', qInput.trim()); }}
            placeholder="جستجو در محصولات..."
            className="w-full h-10 pr-9 pl-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]"
          />
        </div>
      </div>

      <div>
        <h4 className="text-[13px] font-bold text-[#101114] mb-3">دسته‌بندی</h4>
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 text-sm text-[#3E4045] cursor-pointer">
            <input type="radio" name="cat" checked={categorySlug === ''} onChange={() => setParam('category', '')} className="accent-[#FF702E]" />
            <span>همه دسته‌ها</span>
          </label>
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-2.5 text-sm text-[#3E4045] cursor-pointer">
              <input type="radio" name="cat" checked={categorySlug === c.slug} onChange={() => setParam('category', c.slug)} className="accent-[#FF702E]" />
              <span>{c.name_fa}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[#ECECEE] pt-6">
        <h4 className="text-[13px] font-bold text-[#101114] mb-3">برند</h4>
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 text-sm text-[#3E4045] cursor-pointer">
            <input type="radio" name="brand" checked={brandSlug === ''} onChange={() => setParam('brand', '')} className="accent-[#FF702E]" />
            <span>همه برندها</span>
          </label>
          {brands.map((b) => (
            <label key={b.id} className="flex items-center gap-2.5 text-sm text-[#3E4045] cursor-pointer">
              <input type="radio" name="brand" checked={brandSlug === b.slug} onChange={() => setParam('brand', b.slug)} className="accent-[#FF702E]" />
              <span>{b.name_fa || b.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[#ECECEE] pt-6">
        <h4 className="text-[13px] font-bold text-[#101114] mb-3">محدوده قیمت (تومان)</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="از"
            value={minPriceParam}
            onChange={(e) => setParam('min', e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]"
          />
          <span className="text-[#A0A3A9] text-xs">تا</span>
          <input
            type="number"
            placeholder="تا"
            value={maxPriceParam}
            onChange={(e) => setParam('max', e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]"
          />
        </div>
      </div>

      {availableRams.length > 0 && (
        <div className="border-t border-[#ECECEE] pt-6">
          <h4 className="text-[13px] font-bold text-[#101114] mb-3">رم</h4>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setParam('ram', '')} className={cn('px-3 py-1.5 rounded-md text-xs font-medium border transition-colors', !ramFilter ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#3E4045] border-[#E2E3E6] hover:border-[#101114]')}>همه</button>
            {availableRams.map((r) => (
              <button key={r} onClick={() => setParam('ram', r === ramFilter ? '' : r)} className={cn('px-3 py-1.5 rounded-md text-xs font-medium border transition-colors', ramFilter === r ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#3E4045] border-[#E2E3E6] hover:border-[#101114]')}>{r}</button>
            ))}
          </div>
        </div>
      )}

      {availableStorages.length > 0 && (
        <div className="border-t border-[#ECECEE] pt-6">
          <h4 className="text-[13px] font-bold text-[#101114] mb-3">حافظه داخلی</h4>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setParam('storage', '')} className={cn('px-3 py-1.5 rounded-md text-xs font-medium border transition-colors', !storageFilter ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#3E4045] border-[#E2E3E6] hover:border-[#101114]')}>همه</button>
            {availableStorages.map((s) => (
              <button key={s} onClick={() => setParam('storage', s === storageFilter ? '' : s)} className={cn('px-3 py-1.5 rounded-md text-xs font-medium border transition-colors', storageFilter === s ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#3E4045] border-[#E2E3E6] hover:border-[#101114]')}>{s}</button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-[#ECECEE] pt-6">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setParam('stock', e.target.checked ? '1' : '')}
            className="w-4 h-4 accent-[#FF702E]"
          />
          <span className="text-sm text-[#3E4045]">فقط کالاهای موجود</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-white">
      {/* Page header */}
      <div className="relative bg-[#0F1013] overflow-hidden border-b border-white/5">
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(ellipse 60% 70% at 80% 30%, rgba(255,112,46,0.28), transparent 60%), radial-gradient(ellipse 40% 50% at 10% 80%, rgba(255,112,46,0.12), transparent 60%)' }} />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.8) 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
        <div className="absolute -top-20 left-10 w-64 h-64 bg-[#FF702E]/20 rounded-full blur-[90px]" />
        <div className="container-shell relative py-12 sm:py-16">
          <div className="flex items-center gap-2 text-xs text-white/45 mb-5">
            <Link to="/" className="hover:text-white transition-colors">خانه</Link>
            <ChevronDown size={12} className="rotate-90" />
            <span className="text-white/80">فروشگاه</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-2 text-[#FF702E] text-[11px] font-bold tracking-[0.2em] uppercase mb-4">
                <span className="w-6 h-px bg-[#FF702E]" />
                MOBITEL STORE
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 tracking-tight">{pageTitle}</h1>
              <p className="text-sm text-white/55">
                {loading ? 'در حال بارگذاری محصولات...' : `${toFaDigits(filtered.length)} محصول برای شما`}
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <div className="px-5 py-4 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur">
                <p className="text-[10px] text-white/45 mb-1">انتخاب هوشمند</p>
                <p className="text-sm font-bold text-white">اصالت + قیمت شفاف</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-shell py-10">
        <div className="flex items-center justify-between gap-4 mb-8 lg:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-[#E2E3E6] text-sm font-medium text-[#101114]"
          >
            <SlidersHorizontal size={16} />
            فیلترها
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#FF702E] text-white text-[10px] font-bold inline-flex items-center justify-center">{activeFilterCount}</span>
            )}
          </button>
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#858991] whitespace-nowrap">مرتب‌سازی:</label>
            <select
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="h-11 px-3 rounded-lg border border-[#E2E3E6] text-sm bg-white outline-none focus:border-[#FF702E]"
            >
              {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Sidebar filters (desktop) */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-[100px] bg-white border border-[#EBECEF] rounded-2xl p-6">
              {Filters}
            </div>
          </aside>

          {/* Products */}
          <div className="lg:col-span-9">
            <div className="hidden lg:flex items-center justify-between gap-4 mb-6 pb-6 border-b border-[#ECECEE]">
              <p className="text-sm text-[#6B6E75]">
                نمایش <span className="font-bold text-[#101114]">{toFaDigits(filtered.length)}</span> محصول
              </p>
              <div className="flex items-center gap-3">
                <label className="text-sm text-[#6B6E75]">مرتب‌سازی:</label>
                <select
                  value={sort}
                  onChange={(e) => setParam('sort', e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#E2E3E6] text-sm bg-white outline-none focus:border-[#FF702E] min-w-[180px]"
                >
                  {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {q && (
                  <button onClick={() => setParam('q', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    جستجو: {q} <X size={13} />
                  </button>
                )}
                {activeBrand && (
                  <button onClick={() => setParam('brand', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    {activeBrand.name_fa || activeBrand.name} <X size={13} />
                  </button>
                )}
                {activeCategory && (
                  <button onClick={() => setParam('category', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    {activeCategory.name_fa} <X size={13} />
                  </button>
                )}
                {inStockOnly && (
                  <button onClick={() => setParam('stock', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    فقط موجود <X size={13} />
                  </button>
                )}
                {ramFilter && (
                  <button onClick={() => setParam('ram', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    رم: {ramFilter} <X size={13} />
                  </button>
                )}
                {storageFilter && (
                  <button onClick={() => setParam('storage', '')} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F6F7F9] text-xs text-[#101114]">
                    حافظه: {storageFilter} <X size={13} />
                  </button>
                )}
                <button onClick={clearAll} className="text-xs text-[#FF702E] mr-2 hover:underline">پاک کردن همه</button>
              </div>
            )}

            {loading ? (
              <div className="product-grid">
                {Array.from({ length: 8 }).map((_, i) => (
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
            ) : filtered.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-[#DCDDDF] rounded-2xl bg-[#FAFAFA]">
                <div className="w-16 h-16 rounded-full bg-[#F0F1F3] flex items-center justify-center mx-auto mb-5 text-[#858991]">
                  <Search size={26} />
                </div>
                <h3 className="text-lg font-bold text-[#101114] mb-2">محصولی پیدا نشد</h3>
                <p className="text-sm text-[#6B6E75] mb-6">فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.</p>
                <button onClick={clearAll} className="btn btn-primary btn-sm">حذف فیلترها</button>
              </div>
            ) : (
              <div className="product-grid">
                {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filters drawer */}
      <div className={cn('fixed inset-0 z-[80] lg:hidden', mobileFiltersOpen ? 'visible' : 'invisible pointer-events-none')}>
        <div className={cn('absolute inset-0 bg-black/40 transition-opacity', mobileFiltersOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setMobileFiltersOpen(false)} />
        <div className={cn('absolute top-0 right-0 bottom-0 w-[min(340px,calc(100%-40px))] bg-white transition-transform duration-300 flex flex-col', mobileFiltersOpen ? 'translate-x-0' : 'translate-x-full')}>
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECECEE] shrink-0">
            <span className="font-bold text-[#101114]">فیلترها</span>
            <button onClick={() => setMobileFiltersOpen(false)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9]"><X size={20} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            {Filters}
          </div>
          <div className="p-4 border-t border-[#ECECEE]">
            <button onClick={() => setMobileFiltersOpen(false)} className="btn btn-primary w-full">مشاهده {toFaDigits(filtered.length)} محصول</button>
          </div>
        </div>
      </div>
    </div>
  );
}
