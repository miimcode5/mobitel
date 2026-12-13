import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/constants';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from('orders')
        .select('*, items:order_items(*)')
        .order('created_at', { ascending: false });
      setOrders((data as Order[]) || []);
      setLoading(false);
    })();
  }, []);

  const statusLabel = (s: string) => ORDER_STATUSES.find(x => x.value === s)?.label || s;
  const paymentLabel = (s: string) => PAYMENT_STATUSES.find(x => x.value === s)?.label || s;

  const filtered = orders.filter(o => {
    if (statusFilter && o.status !== statusFilter) return false;
    if (!q.trim()) return true;
    const t = q.toLowerCase();
    return [o.order_number, o.recipient_name, o.phone, o.user_id].filter(Boolean).join(' ').toLowerCase().includes(t);
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#858991] mb-2">مدیریت فروش</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">سفارش‌ها</h1>
      </div>

      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E7E8EC] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9DA3]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو شماره سفارش، نام، تلفن..." className="w-full h-10 pr-9 pl-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 px-3 rounded-lg border border-[#E2E3E6] text-sm bg-white outline-none focus:border-[#FF702E]">
            <option value="">همه وضعیت‌ها</option>
            {ORDER_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[920px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr>
                <th className="text-right font-semibold px-5 py-3">شماره</th>
                <th className="text-right font-semibold px-5 py-3">مشتری</th>
                <th className="text-right font-semibold px-5 py-3">اقلام</th>
                <th className="text-right font-semibold px-5 py-3">مبلغ</th>
                <th className="text-right font-semibold px-5 py-3">پرداخت</th>
                <th className="text-right font-semibold px-5 py-3">وضعیت</th>
                <th className="text-right font-semibold px-5 py-3">تاریخ</th>
                <th className="text-right font-semibold px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? (
                <tr><td colSpan={8} className="px-6 py-12 text-center text-[#858991]">در حال بارگذاری...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-12 text-center text-[#858991]">سفارشی یافت نشد.</td></tr>
              ) : filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4 font-semibold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>{o.order_number}</td>
                  <td className="px-5 py-4">
                    <p className="text-[#101114] font-medium">{o.recipient_name}</p>
                    <p className="text-[11px] text-[#858991]" dir="ltr" style={{ textAlign: 'right' }}>{o.phone}</p>
                  </td>
                  <td className="px-5 py-4 text-[#4F5259]">{toFaDigits((o.items || []).length)} قلم</td>
                  <td className="px-5 py-4 font-semibold text-[#101114]">{formatToman(o.total)}</td>
                  <td className="px-5 py-4"><span className="inline-flex px-2.5 py-1 rounded-full bg-[#F6F7F9] text-xs font-semibold text-[#4F5259]">{paymentLabel(o.payment_status)}</span></td>
                  <td className="px-5 py-4"><span className="inline-flex px-2.5 py-1 rounded-full bg-[#F6F7F9] text-xs font-semibold text-[#4F5259]">{statusLabel(o.status)}</span></td>
                  <td className="px-5 py-4 text-[#6B6E75] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                  <td className="px-5 py-4">
                    <Link to={`/admin/orders/${o.id}`} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9] text-[#5F626A] hover:text-[#101114]"><Eye size={16} /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
