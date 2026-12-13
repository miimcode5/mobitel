import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Order } from '@/types';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!orderNumber || !user) { setLoading(false); return; }
      try {
        const { data } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .eq('order_number', orderNumber)
          .eq('user_id', user.id)
          .maybeSingle();
        if (alive) setOrder((data as Order) || null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [orderNumber, user]);

  return (
    <div className="bg-[#FAFAF8] min-h-[60vh]">
      <div className="container-shell py-16">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-[#ECF8F2] text-[#1A7F52] flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={40} />
            </div>
            <p className="text-sm font-bold text-[#1A7F52] mb-3">سفارش شما ثبت شد</p>
            <h1 className="text-3xl font-extrabold text-[#101114] mb-4">از خرید شما سپاسگزاریم</h1>
            <p className="text-[#6B6E75] leading-8 mb-8">
              سفارش شما با موفقیت ثبت شد. جزئیات سفارش در حساب کاربری شما قابل مشاهده است.
            </p>

            <div className="inline-flex flex-col items-center bg-[#F6F7F9] rounded-2xl px-8 py-5 mb-10">
              <span className="text-xs text-[#858991] mb-2">شماره سفارش</span>
              <span className="text-2xl font-black text-[#101114] tracking-wider" style={{ fontFamily: 'var(--font-en)' }}>{orderNumber}</span>
            </div>

            {loading ? (
              <div className="h-32 skeleton rounded-2xl" />
            ) : order ? (
              <div className="text-right border border-[#ECECEE] rounded-2xl overflow-hidden mb-10">
                <div className="px-6 py-4 bg-[#FAFAFA] border-b border-[#ECECEE] flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm font-bold text-[#101114]">جزئیات سفارش</p>
                    <p className="text-xs text-[#858991] mt-1">{formatDateTime(order.created_at)}</p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full bg-[#FFF6E8] text-[#B86A00]">
                    <Package size={14} />
                    در انتظار بررسی
                  </span>
                </div>
                <div className="divide-y divide-[#ECECEE]">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        {item.image_url && <img src={item.image_url} alt="" className="w-14 h-14 rounded-lg object-cover bg-[#F6F7F9] shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#101114] truncate">{item.product_name}</p>
                          <p className="text-xs text-[#858991] mt-1">{item.variant_label || '—'} · {toFaDigits(item.quantity)} عدد</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-[#101114] whitespace-nowrap">{formatToman(item.line_total)}</p>
                    </div>
                  ))}
                </div>
                <div className="px-6 py-5 bg-[#FAFAFA] border-t border-[#ECECEE] space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-[#6B6E75]">جمع کالاها</span><span className="text-[#101114]">{formatToman(order.subtotal)}</span></div>
                  {order.discount_amount > 0 && <div className="flex justify-between"><span className="text-[#6B6E75]">تخفیف</span><span className="text-[#1A7F52]">− {formatToman(order.discount_amount)}</span></div>}
                  <div className="flex justify-between"><span className="text-[#6B6E75]">ارسال</span><span className="text-[#101114]">{order.shipping_cost === 0 ? 'رایگان' : formatToman(order.shipping_cost)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-[#E5E6E8] font-bold"><span className="text-[#101114]">مبلغ نهایی</span><span className="text-[#101114] text-base">{formatToman(order.total)}</span></div>
                </div>
              </div>
            ) : (
              <div className="mb-10" />
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/account/orders" className="btn btn-primary">
                مشاهده سفارش‌های من
                <ArrowLeft size={16} />
              </Link>
              <Link to="/shop" className="btn btn-outline">ادامه خرید</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
