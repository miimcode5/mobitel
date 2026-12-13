import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types';
import { formatToman, toFaDigits } from '@/lib/format';
import { toast } from 'sonner';

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('products')
      .select('*, brand:brands(*), category:categories(*), images:product_images(*), variants:product_variants(*)')
      .order('created_at', { ascending: false });
    setProducts((data as Product[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const remove = async (id: string) => {
    if (!confirm('این محصول حذف شود؟ این عملیات قابل بازگشت نیست.')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('محصول حذف شد.');
    setProducts((prev) => prev.filter(p => p.id !== id));
  };

  const filtered = products.filter(p => {
    if (!q.trim()) return true;
    const t = q.toLowerCase();
    return [p.name_fa, p.name, p.sku, p.brand?.name, p.brand?.name_fa].filter(Boolean).join(' ').toLowerCase().includes(t);
  });

  const totalStock = (p: Product) => (p.variants || []).reduce((s, v) => s + (v.stock || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs text-[#858991] mb-2">مدیریت کاتالوگ</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">محصولات</h1>
        </div>
        <Link to="/admin/products/new" className="btn btn-primary btn-sm">
          <Plus size={16} /> افزودن محصول
        </Link>
      </div>

      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E7E8EC]">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9DA3]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی محصول..." className="w-full h-10 pr-9 pl-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr>
                <th className="text-right font-semibold px-5 py-3">محصول</th>
                <th className="text-right font-semibold px-5 py-3">برند</th>
                <th className="text-right font-semibold px-5 py-3">قیمت</th>
                <th className="text-right font-semibold px-5 py-3">موجودی</th>
                <th className="text-right font-semibold px-5 py-3">وضعیت</th>
                <th className="text-right font-semibold px-5 py-3">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#858991]">در حال بارگذاری...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#858991]">محصولی یافت نشد.</td></tr>
              ) : filtered.map((p) => {
                const img = p.images?.find(i => i.is_primary)?.url || p.images?.[0]?.url;
                const stock = totalStock(p);
                return (
                  <tr key={p.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-[#F6F7F9] overflow-hidden shrink-0">
                          {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#101114] truncate">{p.name_fa}</p>
                          <p className="text-[11px] text-[#9A9DA3]" style={{ fontFamily: 'var(--font-en)' }}>{p.sku || p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#4F5259]">{p.brand?.name_fa || p.brand?.name || '—'}</td>
                    <td className="px-5 py-4 font-semibold text-[#101114]">{formatToman(p.sale_price ?? p.base_price)}</td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${stock === 0 ? 'bg-[#FDECEC] text-[#D13A3A]' : stock <= 5 ? 'bg-[#FFF6E0] text-[#B86A00]' : 'bg-[#ECF8F2] text-[#1A7F52]'}`}>
                        {toFaDigits(stock)} عدد
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.is_active ? 'bg-[#ECF8F2] text-[#1A7F52]' : 'bg-[#F3F4F6] text-[#6B6E75]'}`}>
                        {p.is_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <Link to={`/admin/products/${p.id}`} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9] text-[#5F626A] hover:text-[#101114]"><Pencil size={16} /></Link>
                        <button onClick={() => remove(p.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#5F626A] hover:text-[#D13A3A]"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
