import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AccountShell } from '@/components/layout/AccountShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/constants';

export function AccountOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user || !orderNumber) return;
      try {
        const { data } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .eq('user_id', user.id)
          .eq('order_number', orderNumber)
          .maybeSingle();
        if (alive) setOrder((data as Order) || null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user, orderNumber]);

  const statusLabel = (s: string) => ORDER_STATUSES.find(x => x.value === s)?.label || s;
  const paymentLabel = (s: string) => PAYMENT_STATUSES.find(x => x.value === s)?.label || s;

  return (
    <AccountShell title="جزئیات سفارش">
      {loading ? (
        <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 space-y-4">
          <div className="h-8 w-48 skeleton" />
          <div className="h-40 skeleton" />
        </div>
      ) : !order ? (
        <div className="bg-white border border-[#ECECEE] rounded-2xl p-10 text-center">
          <p className="text-[#6B6E75] mb-4">سفارش پیدا نشد.</p>
          <Link to="/account/orders" className="btn btn-outline btn-sm">بازگشت به سفارش‌ها</Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-[#ECECEE] rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
              <div>
                <p className="text-xs text-[#858991] mb-1">شماره سفارش</p>
                <h2 className="text-xl font-extrabold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>{order.order_number}</h2>
                <p className="text-xs text-[#858991] mt-2">{formatDateTime(order.created_at)}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#F6F7F9] text-[#4F5259]">{statusLabel(order.status)}</span>
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#F6F7F9] text-[#4F5259]">{paymentLabel(order.payment_status)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-[#858991] mb-1">گیرنده</p>
                <p className="font-semibold text-[#101114]">{order.recipient_name}</p>
                <p className="text-[#6B6E75] mt-1" dir="ltr" style={{ textAlign: 'right' }}>{order.phone}</p>
              </div>
              <div>
                <p className="text-[#858991] mb-1">آدرس</p>
                <p className="font-semibold text-[#101114] leading-7">{order.province}، {order.city}، {order.address_line}</p>
                {order.postal_code && <p className="text-[#6B6E75] mt-1">کد پستی: {order.postal_code}</p>}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#ECECEE] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ECECEE]">
              <h3 className="font-bold text-[#101114]">اقلام سفارش</h3>
            </div>
            <div className="divide-y divide-[#ECECEE]">
              {(order.items || []).map((item) => (
                <div key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {item.image_url && <img src={item.image_url} alt="" className="w-16 h-16 rounded-lg object-cover bg-[#F6F7F9]" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101114]">{item.product_name}</p>
                      <p className="text-xs text-[#858991] mt-1">{item.variant_label || '—'} · {toFaDigits(item.quantity)} عدد</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[#101114] whitespace-nowrap">{formatToman(item.line_total)}</p>
                </div>
              ))}
            </div>
            <div className="px-6 py-5 bg-[#FAFAFA] border-t border-[#ECECEE] space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#6B6E75]">جمع کالاها</span><span>{formatToman(order.subtotal)}</span></div>
              {order.discount_amount > 0 && <div className="flex justify-between"><span className="text-[#6B6E75]">تخفیف</span><span className="text-[#1A7F52]">− {formatToman(order.discount_amount)}</span></div>}
              <div className="flex justify-between"><span className="text-[#6B6E75]">ارسال</span><span>{order.shipping_cost === 0 ? 'رایگان' : formatToman(order.shipping_cost)}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#E5E6E8] font-bold text-base"><span className="text-[#101114]">مبلغ نهایی</span><span className="text-[#101114]">{formatToman(order.total)}</span></div>
            </div>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
