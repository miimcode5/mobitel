import { Link } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, ArrowLeft, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { formatToman, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';

export function CartPage() {
  const { items, subtotal, discountTotal, total, loading, updateQuantity, removeItem } = useCart();

  return (
    <div className="bg-[#FAFAF8] min-h-[60vh]">
      <div className="bg-white border-b border-[#ECECEE]">
        <div className="container-shell py-10">
          <p className="text-xs text-[#858991] mb-3"><Link to="/" className="hover:text-[#101114]">خانه</Link> / <span className="text-[#101114]">سبد خرید</span></p>
          <h1 className="text-3xl font-extrabold text-[#101114]">سبد خرید</h1>
        </div>
      </div>

      <div className="container-shell py-10">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              {[1,2].map(i => <div key={i} className="h-36 skeleton rounded-2xl" />)}
            </div>
            <div className="lg:col-span-4"><div className="h-72 skeleton rounded-2xl" /></div>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#ECECEE] rounded-2xl py-20 text-center px-6">
            <div className="w-20 h-20 rounded-full bg-[#F6F7F9] flex items-center justify-center mx-auto mb-6 text-[#858991]">
              <ShoppingBag size={32} />
            </div>
            <h2 className="text-xl font-extrabold text-[#101114] mb-2">سبد خرید شما خالی است</h2>
            <p className="text-[#6B6E75] mb-8">محصول مورد نظر خود را انتخاب کنید و به سبد خرید اضافه کنید.</p>
            <Link to="/shop" className="btn btn-primary">
              رفتن به فروشگاه
              <ArrowLeft size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const p = item.product;
                if (!p) return null;
                const variant = item.variant as any;
                const img = p.images?.find((i: any) => i.is_primary)?.url || p.images?.[0]?.url || 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&q=70&auto=format&fit=crop';
                const unit = Number(variant?.sale_price ?? variant?.price ?? p.sale_price ?? p.base_price);
                const original = Number(variant?.price ?? p.base_price);
                const lineTotal = unit * item.quantity;
                const variantLabel = [variant?.color, variant?.ram, variant?.storage].filter(Boolean).join(' / ');
                const maxStock = variant?.stock ?? 99;

                return (
                  <div key={item.id} className="bg-white border border-[#ECECEE] rounded-2xl p-4 sm:p-5 flex gap-4 sm:gap-5">
                    <Link to={`/product/${p.slug}`} className="w-28 h-28 sm:w-32 sm:h-32 bg-[#F7F7F8] rounded-xl overflow-hidden shrink-0">
                      <img src={img} alt={p.name_fa} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#858991] font-semibold mb-1" style={{ fontFamily: 'var(--font-en)' }}>{p.brand?.name}</p>
                          <Link to={`/product/${p.slug}`} className="text-[15px] font-bold text-[#101114] hover:text-[#FF702E] transition-colors line-clamp-2">
                            {p.name_fa}
                          </Link>
                          {variantLabel && <p className="text-xs text-[#6B6E75] mt-1.5">{variantLabel}</p>}
                        </div>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#9A9DA3] hover:text-[#D13A3A] hover:bg-[#FDECEC] transition-colors shrink-0"
                          aria-label="حذف"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="mt-4 flex items-end justify-between gap-4 flex-wrap">
                        <div className="inline-flex items-center h-10 border border-[#D9DADF] rounded-lg overflow-hidden">
                          <button
                            onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                            className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F6F7F9] text-[#101114]"
                            aria-label="کاهش"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-10 text-center text-sm font-bold text-[#101114] tabular-nums">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, Math.min(99, maxStock, item.quantity + 1))}
                            className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F6F7F9] text-[#101114]"
                            aria-label="افزایش"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <div className="text-left">
                          {original > unit && (
                            <p className="text-xs text-[#A0A3A9] line-through mb-0.5">{formatToman(original * item.quantity)}</p>
                          )}
                          <p className="text-lg font-extrabold text-[#101114]">{formatToman(lineTotal)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-medium text-[#5F626A] hover:text-[#FF702E] transition-colors">
                  <ArrowLeft size={15} className="rotate-180" />
                  ادامه خرید
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sticky top-[100px]">
                <h2 className="text-lg font-extrabold text-[#101114] mb-6">خلاصه سفارش</h2>
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6E75]">جمع جزء</span>
                    <span className="font-semibold text-[#101114]">{formatToman(subtotal)}</span>
                  </div>
                  {discountTotal > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B6E75]">سود شما از خرید</span>
                      <span className="font-semibold text-[#1A7F52]">{formatToman(discountTotal)} −</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6E75]">هزینه ارسال</span>
                    <span className="text-[#6B6E75] text-xs">در مرحله بعد محاسبه می‌شود</span>
                  </div>
                  <div className="border-t border-[#ECECEE] pt-4 flex items-center justify-between">
                    <span className="font-bold text-[#101114]">مبلغ قابل پرداخت</span>
                    <span className="text-xl font-black text-[#101114]">{formatToman(total)}</span>
                  </div>
                </div>

                <Link to="/checkout" className="btn btn-primary w-full mt-6">
                  ادامه فرآیند خرید
                  <ArrowLeft size={16} />
                </Link>

                <div className="mt-6 pt-5 border-t border-[#ECECEE] space-y-3">
                  <div className="flex items-center gap-3 text-xs text-[#6B6E75]">
                    <ShieldCheck size={16} className="text-[#FF702E] shrink-0" />
                    <span>ضمانت اصالت و سلامت فیزیکی کالا</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#6B6E75]">
                    <Truck size={16} className="text-[#FF702E] shrink-0" />
                    <span>ارسال سریع و بسته‌بندی ایمن</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
