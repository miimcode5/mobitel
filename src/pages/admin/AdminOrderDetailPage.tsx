import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/constants';
import { toast } from 'sonner';

export function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await supabase.from('orders').select('*, items:order_items(*)').eq('id', id).maybeSingle();
    setOrder((data as Order) || null);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const update = async (patch: Partial<Order>) => {
    if (!order) return;
    setSaving(true);
    const { error } = await supabase.from('orders').update(patch).eq('id', order.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('سفارش به‌روزرسانی شد.');
    setOrder({ ...order, ...patch } as Order);
  };

  if (loading) return <div className="py-20 text-center text-[#858991]">در حال بارگذاری...</div>;
  if (!order) return <div className="py-20 text-center text-[#858991]">سفارش پیدا نشد. <Link to="/admin/orders" className="text-[#FF702E]">بازگشت</Link></div>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin/orders" className="inline-flex items-center gap-2 text-sm text-[#6B6E75] hover:text-[#101114] mb-3">
          <ArrowRight size={16} /> بازگشت به سفارش‌ها
        </Link>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">سفارش <span style={{ fontFamily: 'var(--font-en)' }}>{order.order_number}</span></h1>
            <p className="text-sm text-[#858991] mt-2">{formatDateTime(order.created_at)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7E8EC]">
              <h2 className="font-bold text-[#101114]">اقلام سفارش</h2>
            </div>
            <div className="divide-y divide-[#ECECEE]">
              {(order.items || []).map((item) => (
                <div key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {item.image_url && <img src={item.image_url} alt="" className="w-16 h-16 rounded-lg object-cover bg-[#F6F7F9]" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101114]">{item.product_name}</p>
                      <p className="text-xs text-[#858991] mt-1">{item.variant_label || '—'} · {toFaDigits(item.quantity)} عدد × {formatToman(item.unit_price)}</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[#101114] whitespace-nowrap">{formatToman(item.line_total)}</p>
                </div>
              ))}
            </div>
            <div className="px-6 py-5 bg-[#FAFAFA] border-t border-[#E7E8EC] space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#6B6E75]">جمع کالاها</span><span>{formatToman(order.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#6B6E75]">تخفیف</span><span className="text-[#1A7F52]">− {formatToman(order.discount_amount)}</span></div>
              <div className="flex justify-between"><span className="text-[#6B6E75]">ارسال</span><span>{formatToman(order.shipping_cost)}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#E5E6E8] font-bold text-base"><span className="text-[#101114]">مبلغ نهایی</span><span className="text-[#101114]">{formatToman(order.total)}</span></div>
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
            <h2 className="font-bold text-[#101114] mb-4">اطلاعات ارسال</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div><p className="text-[#858991] mb-1">گیرنده</p><p className="font-semibold text-[#101114]">{order.recipient_name}</p></div>
              <div><p className="text-[#858991] mb-1">تلفن</p><p className="font-semibold text-[#101114]" dir="ltr" style={{ textAlign: 'right' }}>{order.phone}</p></div>
              <div className="sm:col-span-2"><p className="text-[#858991] mb-1">آدرس</p><p className="font-semibold text-[#101114] leading-7">{order.province}، {order.city}، {order.address_line}</p></div>
              {order.postal_code && <div><p className="text-[#858991] mb-1">کد پستی</p><p className="font-semibold text-[#101114]">{order.postal_code}</p></div>}
              {order.notes && <div className="sm:col-span-2"><p className="text-[#858991] mb-1">یادداشت مشتری</p><p className="text-[#101114]">{order.notes}</p></div>}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
            <h2 className="font-bold text-[#101114]">مدیریت وضعیت</h2>
            <div>
              <label className="field-label">وضعیت سفارش</label>
              <select className="field-input" value={order.status} onChange={(e) => update({ status: e.target.value as any })} disabled={saving}>
                {ORDER_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">وضعیت پرداخت</label>
              <select className="field-input" value={order.payment_status} onChange={(e) => update({ payment_status: e.target.value as any })} disabled={saving}>
                {PAYMENT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">کد پیگیری پرداخت</label>
              <div className="flex gap-2">
                <input className="field-input" defaultValue={order.payment_ref || ''} id="payment_ref" dir="ltr" style={{ textAlign: 'right' }} placeholder="Ref..." />
                <button className="btn btn-dark btn-sm" onClick={() => {
                  const val = (document.getElementById('payment_ref') as HTMLInputElement)?.value || '';
                  update({ payment_ref: val || null } as any);
                }}>ذخیره</button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 text-sm space-y-3">
            <h2 className="font-bold text-[#101114] mb-2">خلاصه</h2>
            <div className="flex justify-between"><span className="text-[#858991]">روش ارسال</span><span className="text-[#101114]">{order.shipping_method || '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#858991]">روش پرداخت</span><span className="text-[#101114]">{order.payment_method || '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#858991]">کد تخفیف</span><span className="text-[#101114]">{order.coupon_code || '—'}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
