import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Category } from '@/types';
import { toast } from 'sonner';
import { slugify } from '@/lib/format';

export function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', name_fa: '', slug: '', description: '', image_url: '', sort_order: 0, is_active: true });

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('categories').select('*').order('sort_order');
    setItems((data as Category[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing(null); setForm({ name: '', name_fa: '', slug: '', description: '', image_url: '', sort_order: items.length, is_active: true }); setOpen(true); };
  const startEdit = (c: Category) => { setEditing(c); setForm({ name: c.name, name_fa: c.name_fa, slug: c.slug, description: c.description || '', image_url: c.image_url || '', sort_order: c.sort_order, is_active: c.is_active }); setOpen(true); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, slug: form.slug || slugify(form.name || form.name_fa), description: form.description || null, image_url: form.image_url || null };
    const { error } = editing
      ? await supabase.from('categories').update(payload).eq('id', editing.id)
      : await supabase.from('categories').insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success('ذخیره شد.');
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('این دسته‌بندی حذف شود؟')) return;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('حذف شد.');
    setItems(prev => prev.filter(x => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs text-[#858991] mb-2">کاتالوگ</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">دسته‌بندی‌ها</h1>
        </div>
        <button onClick={startNew} className="btn btn-primary btn-sm"><Plus size={16} /> دسته‌بندی جدید</button>
      </div>

      {open && (
        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
          <h2 className="font-bold text-[#101114] mb-5">{editing ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید'}</h2>
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="field-label">نام فارسی *</label><input className="field-input" value={form.name_fa} onChange={(e) => setForm({ ...form, name_fa: e.target.value })} required /></div>
            <div><label className="field-label">نام انگلیسی *</label><input className="field-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} required /></div>
            <div><label className="field-label">اسلاگ</label><input className="field-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} /></div>
            <div><label className="field-label">ترتیب</label><input type="number" className="field-input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></div>
            <div className="sm:col-span-2"><label className="field-label">تصویر (URL)</label><input className="field-input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} /></div>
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
              {loading ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">...</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">دسته‌بندی ثبت نشده.</td></tr> : items.map(c => (
                <tr key={c.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4"><p className="font-semibold text-[#101114]">{c.name_fa}</p><p className="text-[11px] text-[#9A9DA3]">{c.name}</p></td>
                  <td className="px-5 py-4 text-[#6B6E75]">{c.slug}</td>
                  <td className="px-5 py-4 text-[#6B6E75]">{c.sort_order}</td>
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
