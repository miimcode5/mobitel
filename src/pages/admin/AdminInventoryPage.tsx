import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { toFaDigits } from '@/lib/format';

interface Row {
  id: string;
  product_name: string;
  product_id: string;
  color: string | null;
  ram: string | null;
  storage: string | null;
  sku: string | null;
  stock: number;
  is_active: boolean;
}

export function AdminInventoryPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('product_variants')
      .select('id, product_id, color, ram, storage, sku, stock, is_active, product:products(name_fa)')
      .order('stock', { ascending: true });
    const mapped = (data || []).map((v: any) => ({
      id: v.id,
      product_name: v.product?.name_fa || '—',
      product_id: v.product_id,
      color: v.color,
      ram: v.ram,
      storage: v.storage,
      sku: v.sku,
      stock: v.stock,
      is_active: v.is_active,
    }));
    setRows(mapped);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const saveStock = async (row: Row) => {
    setSavingId(row.id);
    const { error } = await supabase.from('product_variants').update({ stock: Number(row.stock), is_active: row.is_active }).eq('id', row.id);
    setSavingId(null);
    if (error) { toast.error(error.message); return; }
    toast.success('موجودی به‌روزرسانی شد.');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#858991] mb-2">عملیات</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">مدیریت موجودی</h1>
        <p className="text-sm text-[#6B6E75] mt-2">موجودی هر تنوع محصول را مستقیماً تنظیم کنید.</p>
      </div>

      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr>
                <th className="text-right font-semibold px-5 py-3">محصول</th>
                <th className="text-right font-semibold px-5 py-3">تنوع</th>
                <th className="text-right font-semibold px-5 py-3">SKU</th>
                <th className="text-right font-semibold px-5 py-3">موجودی</th>
                <th className="text-right font-semibold px-5 py-3">فعال</th>
                <th className="text-right font-semibold px-5 py-3">ذخیره</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-[#858991]">...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-[#858991]">تنوعی ثبت نشده.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4 font-medium text-[#101114]">{r.product_name}</td>
                  <td className="px-5 py-4 text-[#4F5259]">{[r.color, r.ram, r.storage].filter(Boolean).join(' / ') || '—'}</td>
                  <td className="px-5 py-4 text-[#6B6E75]" style={{ fontFamily: 'var(--font-en)' }}>{r.sku || '—'}</td>
                  <td className="px-5 py-4">
                    <input
                      type="number"
                      className="w-28 h-9 px-3 rounded-lg border border-[#E2E3E6] text-sm outline-none focus:border-[#FF702E]"
                      value={r.stock}
                      onChange={(e) => setRows(prev => prev.map(x => x.id === r.id ? { ...x, stock: Number(e.target.value) } : x))}
                    />
                  </td>
                  <td className="px-5 py-4">
                    <input type="checkbox" checked={r.is_active} onChange={(e) => setRows(prev => prev.map(x => x.id === r.id ? { ...x, is_active: e.target.checked } : x))} className="accent-[#FF702E]" />
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => saveStock(r)} disabled={savingId === r.id} className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#2a2c32] disabled:opacity-60">
                      <Save size={14} /> {savingId === r.id ? '...' : 'ذخیره'}
                    </button>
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
