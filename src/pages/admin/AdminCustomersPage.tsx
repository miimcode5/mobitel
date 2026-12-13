import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types';
import { formatDateTime, toFaDigits } from '@/lib/format';

interface CustomerRow extends Profile {
  orders_count?: number;
}

export function AdminCustomersPage() {
  const [items, setItems] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: profiles } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      const { data: orders } = await supabase.from('orders').select('user_id');
      const counts = new Map<string, number>();
      (orders || []).forEach((o: any) => { if (o.user_id) counts.set(o.user_id, (counts.get(o.user_id) || 0) + 1); });
      const rows = ((profiles as Profile[]) || []).map(p => ({ ...p, orders_count: counts.get(p.id) || 0 }));
      setItems(rows);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#858991] mb-2">مدیریت کاربران</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">مشتریان</h1>
      </div>
      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr>
                <th className="text-right font-semibold px-5 py-3">نام</th>
                <th className="text-right font-semibold px-5 py-3">ایمیل</th>
                <th className="text-right font-semibold px-5 py-3">تلفن</th>
                <th className="text-right font-semibold px-5 py-3">سفارش‌ها</th>
                <th className="text-right font-semibold px-5 py-3">تاریخ عضویت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">مشتری‌ای ثبت نشده.</td></tr>
              ) : items.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4 font-medium text-[#101114]">{c.full_name || '—'}</td>
                  <td className="px-5 py-4 text-[#4F5259]" dir="ltr" style={{ textAlign: 'right' }}>{c.email || '—'}</td>
                  <td className="px-5 py-4 text-[#4F5259]" dir="ltr" style={{ textAlign: 'right' }}>{c.phone || '—'}</td>
                  <td className="px-5 py-4 text-[#101114]">{toFaDigits(c.orders_count || 0)}</td>
                  <td className="px-5 py-4 text-[#6B6E75] whitespace-nowrap">{formatDateTime(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-[#858991]">مدیریت نقش‌ها و دسترسی‌ها از طریق Supabase (جدول user_roles) انجام می‌شود.</p>
    </div>
  );
}
