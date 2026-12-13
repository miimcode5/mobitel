import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, ShoppingBag, Truck, ShieldCheck, BadgeCheck, Minus, Plus, ChevronLeft, Star, Check, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, ProductVariant, Review } from '@/types';
import { formatToman, formatPrice, formatDate } from '@/lib/format';
import { useCart } from '@/contexts/CartContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useAuth } from '@/contexts/AuthContext';
import { ProductCard } from '@/components/product/ProductCard';
import { cn, getErrorMessage } from '@/lib/utils';
import { toast } from 'sonner';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const { user, profile } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedStorage, setSelectedStorage] = useState<string | null>(null);
  const [selectedRam, setSelectedRam] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);

  // reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!slug) return;
      setLoading(true);
      setNotFound(false);
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*, brand:brands(*), category:categories(*), images:product_images(*), variants:product_variants(*), specifications:product_specifications(*)')
          .eq('slug', slug)
          .maybeSingle();
        if (error) throw error;
        if (!data) { if (alive) setNotFound(true); return; }
        if (!alive) return;
        const p = data as Product;
        setProduct(p);

        // init variant selection
        const active = (p.variants || []).filter(v => v.is_active);
        const firstInStock = active.find(v => v.stock > 0) || active[0];
        if (firstInStock) {
          setSelectedColor(firstInStock.color);
          setSelectedStorage(firstInStock.storage);
          setSelectedRam(firstInStock.ram);
        }

        // reviews
        const { data: revs } = await supabase
          .from('reviews')
          .select('*, profile:profiles(full_name, avatar_url)')
          .eq('product_id', p.id)
          .eq('is_approved', true)
          .order('created_at', { ascending: false });
        if (alive) setReviews((revs as unknown as Review[]) || []);

        // related
        const { data: rel } = await supabase
          .from('products')
          .select('*, brand:brands(*), images:product_images(*), variants:product_variants(*)')
          .eq('is_active', true)
          .neq('id', p.id)
          .or(`brand_id.eq.${p.brand_id ?? '00000000-0000-0000-0000-000000000000'},category_id.eq.${p.category_id ?? '00000000-0000-0000-0000-000000000000'}`)
          .limit(4);
        if (alive) setRelated((rel as Product[]) || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [slug]);

  const variants = useMemo(() => (product?.variants || []).filter(v => v.is_active), [product]);

  const colors = useMemo(() => {
    const map = new Map<string, string | null>();
    variants.forEach(v => { if (v.color) map.set(v.color, v.color_hex); });
    return Array.from(map.entries()).map(([color, hex]) => ({ color, hex }));
  }, [variants]);

  const storages = useMemo(() => {
    const s = new Set<string>();
    variants.forEach(v => {
      if (!v.storage) return;
      if (selectedColor && v.color !== selectedColor) return;
      s.add(v.storage);
    });
    return Array.from(s);
  }, [variants, selectedColor]);

  const rams = useMemo(() => {
    const s = new Set<string>();
    variants.forEach(v => {
      if (!v.ram) return;
      if (selectedColor && v.color !== selectedColor) return;
      if (selectedStorage && v.storage !== selectedStorage) return;
      s.add(v.ram);
    });
    return Array.from(s);
  }, [variants, selectedColor, selectedStorage]);

  // keep selection valid
  useEffect(() => {
    if (storages.length > 0 && (!selectedStorage || !storages.includes(selectedStorage))) {
      setSelectedStorage(storages[0]);
    }
  }, [storages, selectedStorage]);
  useEffect(() => {
    if (rams.length > 0 && (!selectedRam || !rams.includes(selectedRam))) {
      setSelectedRam(rams[0]);
    }
  }, [rams, selectedRam]);

  const selectedVariant: ProductVariant | null = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find(v =>
        (selectedColor ? v.color === selectedColor : true) &&
        (selectedStorage ? v.storage === selectedStorage : true) &&
        (selectedRam ? v.ram === selectedRam : true)
      ) ||
      variants.find(v => (selectedColor ? v.color === selectedColor : true) && (selectedStorage ? v.storage === selectedStorage : true)) ||
      variants.find(v => (selectedColor ? v.color === selectedColor : true)) ||
      variants[0] ||
      null
    );
  }, [variants, selectedColor, selectedStorage, selectedRam]);

  const displayPrice = selectedVariant ? Number(selectedVariant.sale_price ?? selectedVariant.price) : Number(product?.sale_price ?? product?.base_price ?? 0);
  const originalPrice = selectedVariant ? Number(selectedVariant.price) : Number(product?.base_price ?? 0);
  const hasDiscount = displayPrice < originalPrice;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100) : 0;
  const stock = selectedVariant ? selectedVariant.stock : 999;
  const inStockNow = stock > 0;

  const images = useMemo(() => {
    const list = [...(product?.images || [])].sort((a, b) => (a.sort_order - b.sort_order) || (a.is_primary === b.is_primary ? 0 : a.is_primary ? -1 : 1));
    if (list.length === 0) return [{ id: 'ph', url: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=1200&q=80&auto=format&fit=crop', alt: product?.name_fa || '' }];
    return list;
  }, [product]);

  useEffect(() => { setSelectedImage(0); }, [product?.id]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  }, [reviews]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (variants.length > 0 && !selectedVariant) {
      toast.error('لطفاً گزینه مورد نظر را انتخاب کنید.');
      return;
    }
    if (!inStockNow) {
      toast.error('این انتخاب در حال حاضر موجود نیست.');
      return;
    }
    await addItem(product, selectedVariant, qty);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) {
      toast.error('برای ثبت دیدگاه وارد حساب کاربری شوید.');
      return;
    }
    if (reviewBody.trim().length < 5) {
      toast.error('متن دیدگاه خیلی کوتاه است.');
      return;
    }
    setSubmittingReview(true);
    try {
      const { error } = await supabase.from('reviews').insert({
        product_id: product.id,
        user_id: user.id,
        rating: reviewRating,
        title: reviewTitle.trim() || null,
        body: reviewBody.trim(),
      });
      if (error) {
        if ((error as any).code === '23505') {
          toast.error('شما قبلاً برای این محصول دیدگاه ثبت کرده‌اید.');
        } else {
          throw error;
        }
        return;
      }
      toast.success('دیدگاه شما ثبت شد.');
      setReviewTitle('');
      setReviewBody('');
      setReviewRating(5);
      const { data: revs } = await supabase
        .from('reviews')
        .select('*, profile:profiles(full_name, avatar_url)')
        .eq('product_id', product.id)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      setReviews((revs as unknown as Review[]) || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container-shell py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="aspect-square skeleton rounded-2xl" />
          <div className="space-y-4">
            <div className="h-4 w-24 skeleton" />
            <div className="h-10 w-3/4 skeleton" />
            <div className="h-6 w-40 skeleton" />
            <div className="h-24 w-full skeleton" />
            <div className="h-12 w-full skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="container-shell py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[#101114] mb-3">محصول پیدا نشد</h1>
        <p className="text-[#6B6E75] mb-8">این محصول وجود ندارد یا حذف شده است.</p>
        <Link to="/shop" className="btn btn-primary">بازگشت به فروشگاه</Link>
      </div>
    );
  }

  const fav = isFavorite(product.id);

  return (
    <div className="bg-white">
      <div className="container-shell py-6">
        <div className="flex items-center gap-2 text-xs text-[#858991] mb-8 flex-wrap">
          <Link to="/" className="hover:text-[#101114]">خانه</Link>
          <ChevronLeft size={12} />
          <Link to="/shop" className="hover:text-[#101114]">فروشگاه</Link>
          {product.brand && (
            <>
              <ChevronLeft size={12} />
              <Link to={`/shop?brand=${product.brand.slug}`} className="hover:text-[#101114]">{product.brand.name_fa || product.brand.name}</Link>
            </>
          )}
          <ChevronLeft size={12} />
          <span className="text-[#101114]">{product.name_fa}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 xl:gap-16">
          {/* Gallery */}
          <div>
            <div
              className="relative aspect-square bg-[#F7F7F8] rounded-2xl overflow-hidden border border-[#ECECEE] cursor-zoom-in"
              onClick={() => setLightbox(true)}
            >
              <img
                src={images[selectedImage]?.url}
                alt={images[selectedImage]?.alt || product.name_fa}
                className="w-full h-full object-cover"
              />
              {hasDiscount && (
                <span className="absolute top-4 right-4 h-8 px-3 rounded-md bg-[#FF702E] text-white text-xs font-bold inline-flex items-center">
                  {discountPercent}٪ تخفیف
                </span>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-3 mt-4">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      'aspect-square rounded-xl overflow-hidden border-2 transition-all bg-[#F7F7F8]',
                      selectedImage === i ? 'border-[#FF702E]' : 'border-transparent hover:border-[#D8DADF]'
                    )}
                  >
                    <img src={img.url} alt={img.alt || ''} className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <p className="text-xs font-bold tracking-[0.15em] text-[#858991] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>
              {product.brand?.name || 'MOBITEL'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101114] leading-[1.3] mb-4">{product.name_fa}</h1>

            <div className="flex items-center gap-4 mb-6 flex-wrap">
              <div className="flex items-center gap-1 text-[#FFB400]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} fill={i < Math.round(avgRating) ? 'currentColor' : 'none'} className={i < Math.round(avgRating) ? '' : 'text-[#D9DADF]'} />
                ))}
              </div>
              <span className="text-sm text-[#6B6E75]">
                {reviews.length > 0 ? `${avgRating.toFixed(1)} از ۵ (${reviews.length} دیدگاه)` : 'هنوز دیدگاهی ثبت نشده'}
              </span>
              <span className={cn('text-xs font-bold px-2.5 py-1 rounded-md', inStockNow ? 'bg-[#ECF8F2] text-[#1A7F52]' : 'bg-[#FDECEC] text-[#D13A3A]')}>
                {inStockNow ? 'موجود' : 'ناموجود'}
              </span>
            </div>

            <div className="flex items-end gap-3 mb-6">
              <div>
                {hasDiscount && (
                  <p className="text-base text-[#A0A3A9] line-through mb-1">{formatToman(originalPrice)}</p>
                )}
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-[#101114] tabular-nums">{formatPrice(displayPrice)}</span>
                  <span className="text-sm text-[#6B6E75] font-medium">تومان</span>
                </div>
              </div>
            </div>

            <p className="text-[15px] leading-8 text-[#5F626A] mb-8 border-b border-[#ECECEE] pb-8">
              {product.short_description || product.description}
            </p>

            {/* Variant selectors */}
            {colors.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-bold text-[#101114] mb-3">رنگ: <span className="font-medium text-[#6B6E75]">{selectedColor}</span></p>
                <div className="flex flex-wrap gap-3">
                  {colors.map((c) => {
                    const active = selectedColor === c.color;
                    return (
                      <button
                        key={c.color}
                        onClick={() => setSelectedColor(c.color)}
                        className={cn(
                          'inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all',
                          active ? 'border-[#101114] bg-[#F9F9FA]' : 'border-[#E2E3E6] hover:border-[#A8ABB2]'
                        )}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{ backgroundColor: c.hex || '#ddd' }}
                        />
                        <span className="font-medium text-[#101114]">{c.color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {storages.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-bold text-[#101114] mb-3">حافظه داخلی</p>
                <div className="flex flex-wrap gap-2">
                  {storages.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedStorage(s)}
                      className={cn(
                        'min-w-[72px] h-10 px-4 rounded-lg border text-sm font-medium transition-all',
                        selectedStorage === s ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#101114] border-[#D9DADF] hover:border-[#101114]'
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {rams.length > 0 && (
              <div className="mb-8">
                <p className="text-sm font-bold text-[#101114] mb-3">رم</p>
                <div className="flex flex-wrap gap-2">
                  {rams.map((r) => (
                    <button
                      key={r}
                      onClick={() => setSelectedRam(r)}
                      className={cn(
                        'min-w-[72px] h-10 px-4 rounded-lg border text-sm font-medium transition-all',
                        selectedRam === r ? 'bg-[#101114] text-white border-[#101114]' : 'bg-white text-[#101114] border-[#D9DADF] hover:border-[#101114]'
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stock info */}
            {selectedVariant && (
              <p className="text-xs text-[#858991] mb-5">
                {inStockNow ? `موجودی انبار: ${stock} عدد` : 'این ترکیب در حال حاضر موجود نیست.'}
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <div className="inline-flex items-center h-12 border border-[#D9DADF] rounded-lg overflow-hidden shrink-0 self-start">
                <button
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="w-11 h-full inline-flex items-center justify-center hover:bg-[#F6F7F9] text-[#101114]"
                  aria-label="کاهش تعداد"
                >
                  <Minus size={16} />
                </button>
                <span className="w-12 text-center text-sm font-bold text-[#101114] tabular-nums">{qty}</span>
                <button
                  onClick={() => setQty(q => Math.min(99, q + 1, stock || 99))}
                  className="w-11 h-full inline-flex items-center justify-center hover:bg-[#F6F7F9] text-[#101114]"
                  aria-label="افزایش تعداد"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={!inStockNow}
                className="btn btn-primary flex-1 h-12"
              >
                <ShoppingBag size={18} />
                {inStockNow ? 'افزودن به سبد خرید' : 'ناموجود'}
              </button>

              <button
                onClick={() => toggle(product.id)}
                className={cn(
                  'w-12 h-12 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0',
                  fav ? 'bg-[#FFF1EB] border-[#FF702E] text-[#FF702E]' : 'border-[#D9DADF] text-[#101114] hover:border-[#FF702E] hover:text-[#FF702E]'
                )}
                aria-label="افزودن به علاقه‌مندی"
              >
                <Heart size={18} className={fav ? 'fill-current' : ''} />
              </button>
            </div>

            {/* Perks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-t border-b border-[#ECECEE]">
              <div className="flex items-center gap-3 text-sm text-[#3E4045]">
                <Truck size={18} className="text-[#FF702E] shrink-0" />
                <span>ارسال سریع</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#3E4045]">
                <ShieldCheck size={18} className="text-[#FF702E] shrink-0" />
                <span>ضمانت اصالت</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#3E4045]">
                <BadgeCheck size={18} className="text-[#FF702E] shrink-0" />
                <span>{product.warranty || 'گارانتی معتبر'}</span>
              </div>
            </div>

            {product.sku && (
              <p className="text-xs text-[#9A9DA3] mt-5">کد کالا: <span style={{ fontFamily: 'var(--font-en)' }}>{product.sku}</span></p>
            )}
          </div>
        </div>

        {/* Details tabs / sections */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="text-xl font-extrabold text-[#101114] mb-5">بررسی محصول</h2>
            <div className="text-[15px] leading-9 text-[#4F5259] whitespace-pre-line">
              {product.description || 'توضیحات این محصول به‌زودی تکمیل می‌شود.'}
            </div>

            {/* Reviews */}
            <div className="mt-14">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-extrabold text-[#101114]">دیدگاه کاربران</h2>
                <span className="text-sm text-[#858991]">{reviews.length} دیدگاه</span>
              </div>

              {reviews.length === 0 ? (
                <div className="p-8 bg-[#FAFAF8] border border-[#ECECEE] rounded-2xl text-center text-sm text-[#6B6E75]">
                  هنوز دیدگاهی برای این محصول ثبت نشده است. اولین نفر باشید.
                </div>
              ) : (
                <div className="space-y-5">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-5 border border-[#ECECEE] rounded-2xl">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-bold text-[#101114]">{r.profile?.full_name || 'کاربر موبی‌تل'}</p>
                            {r.is_verified_purchase && (
                              <span className="text-[10px] font-bold text-[#1A7F52] bg-[#ECF8F2] px-2 py-0.5 rounded">خریدار محصول</span>
                            )}
                          </div>
                          <div className="flex gap-0.5 text-[#FFB400]">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} size={12} fill={i < r.rating ? 'currentColor' : 'none'} className={i < r.rating ? '' : 'text-[#D9DADF]'} />
                            ))}
                          </div>
                        </div>
                        <span className="text-[11px] text-[#9A9DA3]">{formatDate(r.created_at)}</span>
                      </div>
                      {r.title && <p className="text-sm font-bold text-[#101114] mb-1">{r.title}</p>}
                      {r.body && <p className="text-sm leading-7 text-[#5F626A]">{r.body}</p>}
                    </div>
                  ))}
                </div>
              )}

              {/* Review form */}
              <div className="mt-8 p-6 bg-[#FAFAF8] border border-[#ECECEE] rounded-2xl">
                <h3 className="text-base font-bold text-[#101114] mb-4">ثبت دیدگاه</h3>
                {!user ? (
                  <p className="text-sm text-[#6B6E75]">
                    برای ثبت دیدگاه <Link to={`/login?next=/product/${product.slug}`} className="text-[#FF702E] font-semibold hover:underline">وارد حساب کاربری</Link> شوید.
                  </p>
                ) : (
                  <form onSubmit={submitReview} className="space-y-4">
                    <div>
                      <label className="field-label">امتیاز شما</label>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => {
                          const v = i + 1;
                          return (
                            <button type="button" key={v} onClick={() => setReviewRating(v)} className="p-1">
                              <Star size={22} className={v <= reviewRating ? 'text-[#FFB400]' : 'text-[#D4D5D9]'} fill={v <= reviewRating ? 'currentColor' : 'none'} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className="field-label">عنوان (اختیاری)</label>
                      <input value={reviewTitle} onChange={(e) => setReviewTitle(e.target.value)} className="field-input" placeholder="خلاصه تجربه شما" />
                    </div>
                    <div>
                      <label className="field-label">متن دیدگاه</label>
                      <textarea value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} className="field-input" placeholder="تجربه خود از این محصول را بنویسید..." />
                    </div>
                    <button type="submit" disabled={submittingReview} className="btn btn-primary">
                      {submittingReview ? 'در حال ثبت...' : 'ثبت دیدگاه'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-xl font-extrabold text-[#101114] mb-5">مشخصات فنی</h2>
            <div className="border border-[#ECECEE] rounded-2xl overflow-hidden">
              {(product.specifications || []).length === 0 ? (
                <div className="p-6 text-sm text-[#6B6E75]">مشخصات فنی این محصول به‌زودی ثبت می‌شود.</div>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {(product.specifications || []).sort((a,b)=>a.sort_order-b.sort_order).map((s, i) => (
                      <tr key={s.id} className={i % 2 === 0 ? 'bg-[#FAFAFA]' : 'bg-white'}>
                        <td className="px-5 py-4 text-[#6B6E75] font-medium w-[40%] align-top">{s.label}</td>
                        <td className="px-5 py-4 text-[#101114] font-semibold align-top">{s.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="mt-20 pb-10">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <span className="section-label">Related</span>
                <h2 className="section-heading">محصولات مشابه</h2>
              </div>
              <Link to="/shop" className="text-sm font-bold text-[#101114] hover:text-[#FF702E] inline-flex items-center gap-2">
                مشاهده همه <ChevronLeft size={16} />
              </Link>
            </div>
            <div className="product-grid">
              {related.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6" onClick={() => setLightbox(false)}>
          <button className="absolute top-5 left-5 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 inline-flex items-center justify-center" onClick={() => setLightbox(false)} aria-label="بستن">
            <X size={22} />
          </button>
          <img src={images[selectedImage]?.url} alt="" className="max-w-full max-h-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
