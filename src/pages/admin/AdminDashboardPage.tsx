import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Users, DollarSign, ArrowUpLeft, AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatToman, formatDateTime, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES } from '@/lib/constants';
import type { Order } from '@/types';

export function AdminDashboardPage() {
  const [stats, setStats] = useState({ revenue: 0, orders: 0, products: 0, customers: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [ordersRes, productsRes, customersRes, recentRes, lowStockRes] = await Promise.all([
          supabase.from('orders').select('id,total,payment_status'),
          supabase.from('products').select('id', { count: 'exact', head: true }),
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('orders').select('*, items:order_items(*)').order('created_at', { ascending: false }).limit(6),
          supabase.from('product_variants').select('id,color,ram,storage,stock,sku,product:products(id,name_fa,slug)').lte('stock', 3).eq('is_active', true).order('stock', { ascending: true }).limit(8),
        ]);

        const orders = (ordersRes.data || []) as any[];
        const revenue = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total || 0), 0);
        // If no paid orders yet, show total of non-cancelled as "expected revenue" is misleading; better show paid revenue. Also show total orders.
        setStats({
          revenue,
          orders: orders.length,
          products: productsRes.count || 0,
          customers: customersRes.count || 0,
        });
        setRecentOrders((recentRes.data as Order[]) || []);
        setLowStock(lowStockRes.data || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const statusLabel = (s: string) => ORDER_STATUSES.find(x => x.value === s)?.label || s;

  const cards = [
    { label: 'درآمد (پرداخت‌شده)', value: formatToman(stats.revenue), icon: DollarSign, color: 'bg-[#FFF1EB] text-[#FF702E]' },
    { label: 'کل سفارش‌ها', value: toFaDigits(stats.orders), icon: ShoppingCart, color: 'bg-[#EEF4FF] text-[#3B6FD4]' },
    { label: 'محصولات', value: toFaDigits(stats.products), icon: Package, color: 'bg-[#ECF8F2] text-[#1A7F52]' },
    { label: 'مشتریان', value: toFaDigits(stats.customers), icon: Users, color: 'bg-[#F6F1FF] text-[#7A5BC7]' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-[#858991] mb-2">پنل مدیریت</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">داشبورد</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#E7E8EC] rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#858991] mb-2">{c.label}</p>
                  <p className="text-2xl font-extrabold text-[#101114]">{loading ? '—' : c.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.color}`}>
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E7E8EC] flex items-center justify-between gap-4">
            <h2 className="font-bold text-[#101114]">سفارش‌های اخیر</h2>
            <Link to="/admin/orders" className="text-sm text-[#FF702E] font-semibold inline-flex items-center gap-1">همه سفارش‌ها <ArrowUpLeft size={15} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-[#FAFAFA] text-[#6B6E75]">
                <tr>
                  <th className="text-right font-semibold px-6 py-3">شماره سفارش</th>
                  <th className="text-right font-semibold px-6 py-3">مشتری</th>
                  <th className="text-right font-semibold px-6 py-3">مبلغ</th>
                  <th className="text-right font-semibold px-6 py-3">وضعیت</th>
                  <th className="text-right font-semibold px-6 py-3">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECEE]">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">در حال بارگذاری...</td></tr>
                ) : recentOrders.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">هنوز سفارشی ثبت نشده است.</td></tr>
                ) : recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-6 py-4 font-semibold text-[#101114]">
                      <Link to={`/admin/orders/${o.id}`} className="hover:text-[#FF702E]" style={{ fontFamily: 'var(--font-en)' }}>{o.order_number}</Link>
                    </td>
                    <td className="px-6 py-4 text-[#4F5259]">{o.recipient_name}</td>
                    <td className="px-6 py-4 font-semibold text-[#101114]">{formatToman(o.total)}</td>
                    <td className="px-6 py-4"><span className="inline-flex px-2.5 py-1 rounded-full bg-[#F6F7F9] text-xs font-semibold text-[#4F5259]">{statusLabel(o.status)}</span></td>
                    <td className="px-6 py-4 text-[#6B6E75] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E7E8EC] flex items-center gap-2">
            <AlertTriangle size={16} className="text-[#D97706]" />
            <h2 className="font-bold text-[#101114]">هشدار موجودی</h2>
          </div>
          <div className="divide-y divide-[#ECECEE]">
            {loading ? (
              <div className="px-6 py-10 text-center text-sm text-[#858991]">...</div>
            ) : lowStock.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#858991]">موجودی همه محصولات مناسب است.</div>
            ) : lowStock.map((v: any) => (
              <div key={v.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#101114] truncate">{v.product?.name_fa || 'محصول'}</p>
                  <p className="text-[11px] text-[#858991] mt-1 truncate">{[v.color, v.ram, v.storage].filter(Boolean).join(' / ') || v.sku || '—'}</p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${v.stock === 0 ? 'bg-[#FDECEC] text-[#D13A3A]' : 'bg-[#FFF6E0] text-[#B86A00]'}`}>
                  {v.stock === 0 ? 'ناموجود' : `${toFaDigits(v.stock)} عدد`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
