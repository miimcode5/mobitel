import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Coupon } from '@/types';
import { toast } from 'sonner';
import { formatToman, toFaDigits } from '@/lib/format';

const empty = { code: '', type: 'percent' as 'percent'|'fixed', value: 10, min_order: '' as number | '', max_discount: '' as number | '', usage_limit: '' as number | '', is_active: true };

export function AdminCouponsPage() {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState(empty);

  const load = async () => { setLoading(true); const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false }); setItems((data as Coupon[]) || []); setLoading(false); };
  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (c: Coupon) => { setEditing(c); setForm({ code: c.code, type: c.type, value: c.value, min_order: c.min_order ?? '', max_discount: c.max_discount ?? '', usage_limit: c.usage_limit ?? '', is_active: c.is_active }); setOpen(true); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { code: form.code.trim().toUpperCase(), type: form.type, value: Number(form.value), min_order: form.min_order === '' ? null : Number(form.min_order), max_discount: form.max_discount === '' ? null : Number(form.max_discount), usage_limit: form.usage_limit === '' ? null : Number(form.usage_limit), is_active: form.is_active };
    const { error } = editing ? await supabase.from('coupons').update(payload).eq('id', editing.id) : await supabase.from('coupons').insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success('ذخیره شد.'); setOpen(false); load();
  };

  const remove = async (id: string) => { if (!confirm('این کوپن حذف شود؟')) return; const { error } = await supabase.from('coupons').delete().eq('id', id); if (error) { toast.error(error.message); return; } setItems(p => p.filter(x => x.id !== id)); };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div><p className="text-xs text-[#858991] mb-2">فروش</p><h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">کوپن‌های تخفیف</h1></div>
        <button onClick={startNew} className="btn btn-primary btn-sm"><Plus size={16} /> کوپن جدید</button>
      </div>
      {open && (
        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
          <h2 className="font-bold text-[#101114] mb-5">{editing ? 'ویرایش کوپن' : 'کوپن جدید'}</h2>
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="field-label">کد *</label><input className="field-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} required /></div>
            <div><label className="field-label">نوع</label><select className="field-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}><option value="percent">درصدی</option><option value="fixed">مبلغ ثابت</option></select></div>
            <div><label className="field-label">مقدار *</label><input type="number" className="field-input" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} required /></div>
            <div><label className="field-label">حداقل سفارش (تومان)</label><input type="number" className="field-input" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
            <div><label className="field-label">سقف تخفیف (تومان)</label><input type="number" className="field-input" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
            <div><label className="field-label">سقف تعداد استفاده</label><input type="number" className="field-input" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
            <div className="sm:col-span-2"><label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#FF702E]" /> فعال</label></div>
            <div className="sm:col-span-2 flex gap-3"><button type="submit" className="btn btn-primary btn-sm">ذخیره</button><button type="button" onClick={() => setOpen(false)} className="btn btn-outline btn-sm">انصراف</button></div>
          </form>
        </div>
      )}
      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]"><tr><th className="text-right font-semibold px-5 py-3">کد</th><th className="text-right font-semibold px-5 py-3">نوع</th><th className="text-right font-semibold px-5 py-3">مقدار</th><th className="text-right font-semibold px-5 py-3">مصرف</th><th className="text-right font-semibold px-5 py-3">وضعیت</th><th className="text-right font-semibold px-5 py-3">عملیات</th></tr></thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? <tr><td colSpan={6} className="px-6 py-10 text-center text-[#858991]">...</td></tr> : items.length === 0 ? <tr><td colSpan={6} className="px-6 py-10 text-center text-[#858991]">کوپنی ثبت نشده.</td></tr> : items.map(c => (
                <tr key={c.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4 font-semibold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>{c.code}</td>
                  <td className="px-5 py-4 text-[#4F5259]">{c.type === 'percent' ? 'درصدی' : 'مبلغ ثابت'}</td>
                  <td className="px-5 py-4 text-[#101114]">{c.type === 'percent' ? `${toFaDigits(c.value)}٪` : formatToman(c.value)}</td>
                  <td className="px-5 py-4 text-[#4F5259]">{toFaDigits(c.used_count)} / {c.usage_limit ? toFaDigits(c.usage_limit) : '∞'}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${c.is_active ? 'bg-[#ECF8F2] text-[#1A7F52]' : 'bg-[#F3F4F6] text-[#6B6E75]'}`}>{c.is_active ? 'فعال' : 'غیرفعال'}</span></td>
                  <td className="px-5 py-4"><div className="flex gap-1"><button onClick={() => startEdit(c)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9]"><Pencil size={16} /></button><button onClick={() => remove(c.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#D13A3A]"><Trash2 size={16} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
