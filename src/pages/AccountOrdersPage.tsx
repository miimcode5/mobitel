import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronLeft } from 'lucide-react';
import { AccountShell } from '@/components/layout/AccountShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/constants';

export function AccountOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user) return;
      try {
        const { data } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (alive) setOrders((data as Order[]) || []);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user]);

  const statusLabel = (s: string) => ORDER_STATUSES.find(x => x.value === s)?.label || s;
  const paymentLabel = (s: string) => PAYMENT_STATUSES.find(x => x.value === s)?.label || s;

  return (
    <AccountShell title="سفارش‌های من">
      <div className="bg-white border border-[#ECECEE] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">{[1,2,3].map(i => <div key={i} className="h-20 skeleton rounded-xl" />)}</div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center px-6">
            <div className="w-16 h-16 rounded-full bg-[#F6F7F9] text-[#858991] flex items-center justify-center mx-auto mb-5">
              <Package size={28} />
            </div>
            <h2 className="text-lg font-bold text-[#101114] mb-2">هنوز سفارشی ثبت نشده</h2>
            <p className="text-sm text-[#6B6E75] mb-6">اولین سفارش خود را از فروشگاه موبی‌تل ثبت کنید.</p>
            <Link to="/shop" className="btn btn-primary btn-sm">مشاهده محصولات</Link>
          </div>
        ) : (
          <div className="divide-y divide-[#ECECEE]">
            {orders.map((o) => (
              <Link key={o.id} to={`/account/orders/${o.order_number}`} className="block p-5 sm:p-6 hover:bg-[#FAFAFA] transition-colors">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <p className="text-base font-bold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>{o.order_number}</p>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F6F7F9] text-[#4F5259]">{statusLabel(o.status)}</span>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F6F7F9] text-[#4F5259]">{paymentLabel(o.payment_status)}</span>
                    </div>
                    <p className="text-xs text-[#858991]">{formatDateTime(o.created_at)} · {toFaDigits((o.items || []).length)} قلم کالا</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-base font-extrabold text-[#101114]">{formatToman(o.total)}</p>
                    <ChevronLeft size={18} className="text-[#B8BABF]" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
