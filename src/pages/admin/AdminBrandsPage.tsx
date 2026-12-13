import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Brand } from '@/types';
import { toast } from 'sonner';
import { slugify } from '@/lib/format';

export function AdminBrandsPage() {
  const [items, setItems] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', name_fa: '', slug: '', logo_url: '', description: '', is_active: true, sort_order: 0 });

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('brands').select('*').order('sort_order');
    setItems((data as Brand[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing(null); setForm({ name: '', name_fa: '', slug: '', logo_url: '', description: '', is_active: true, sort_order: items.length }); setOpen(true); };
  const startEdit = (b: Brand) => { setEditing(b); setForm({ name: b.name, name_fa: b.name_fa || '', slug: b.slug, logo_url: b.logo_url || '', description: b.description || '', is_active: b.is_active, sort_order: b.sort_order }); setOpen(true); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, slug: form.slug || slugify(form.name), logo_url: form.logo_url || null, description: form.description || null, name_fa: form.name_fa || null };
    const { error } = editing
      ? await supabase.from('brands').update(payload).eq('id', editing.id)
      : await supabase.from('brands').insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success('ذخیره شد.');
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('این برند حذف شود؟')) return;
    const { error } = await supabase.from('brands').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('حذف شد.');
    setItems(prev => prev.filter(x => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs text-[#858991] mb-2">کاتالوگ</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">برندها</h1>
        </div>
        <button onClick={startNew} className="btn btn-primary btn-sm"><Plus size={16} /> برند جدید</button>
      </div>

      {open && (
        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
          <h2 className="font-bold text-[#101114] mb-5">{editing ? 'ویرایش برند' : 'برند جدید'}</h2>
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="field-label">نام انگلیسی *</label><input className="field-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} required /></div>
            <div><label className="field-label">نام فارسی</label><input className="field-input" value={form.name_fa} onChange={(e) => setForm({ ...form, name_fa: e.target.value })} /></div>
            <div><label className="field-label">اسلاگ</label><input className="field-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} /></div>
            <div><label className="field-label">ترتیب</label><input type="number" className="field-input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></div>
            <div className="sm:col-span-2"><label className="field-label">توضیح</label><input className="field-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#FF702E]" /> فعال</label></div>
            <div className="sm:col-span-2 flex gap-3"><button type="submit" className="btn btn-primary btn-sm">ذخیره</button><button type="button" onClick={() => setOpen(false)} className="btn btn-outline btn-sm">انصراف</button></div>
          </form>
        </div>
      )}

      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr><th className="text-right font-semibold px-5 py-3">نام</th><th className="text-right font-semibold px-5 py-3">اسلاگ</th><th className="text-right font-semibold px-5 py-3">ترتیب</th><th className="text-right font-semibold px-5 py-3">وضعیت</th><th className="text-right font-semibold px-5 py-3">عملیات</th></tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">...</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">برندی ثبت نشده.</td></tr> : items.map(b => (
                <tr key={b.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4"><p className="font-semibold text-[#101114]">{b.name_fa || b.name}</p><p className="text-[11px] text-[#9A9DA3]" style={{ fontFamily: 'var(--font-en)' }}>{b.name}</p></td>
                  <td className="px-5 py-4 text-[#6B6E75]">{b.slug}</td>
                  <td className="px-5 py-4 text-[#6B6E75]">{b.sort_order}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${b.is_active ? 'bg-[#ECF8F2] text-[#1A7F52]' : 'bg-[#F3F4F6] text-[#6B6E75]'}`}>{b.is_active ? 'فعال' : 'غیرفعال'}</span></td>
                  <td className="px-5 py-4"><div className="flex gap-1"><button onClick={() => startEdit(b)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9]"><Pencil size={16} /></button><button onClick={() => remove(b.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#D13A3A]"><Trash2 size={16} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
