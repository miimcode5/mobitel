import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Banner } from '@/types';
import { toast } from 'sonner';

const empty = { title: '', subtitle: '', image_url: '', link_url: '', cta_label: '', position: 'home_hero', sort_order: 0, is_active: true };

export function AdminBannersPage() {
  const [items, setItems] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState(empty);

  const load = async () => { setLoading(true); const { data } = await supabase.from('banners').select('*').order('sort_order'); setItems((data as Banner[]) || []); setLoading(false); };
  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (b: Banner) => { setEditing(b); setForm({ title: b.title, subtitle: b.subtitle || '', image_url: b.image_url || '', link_url: b.link_url || '', cta_label: b.cta_label || '', position: b.position, sort_order: b.sort_order, is_active: b.is_active }); setOpen(true); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, subtitle: form.subtitle || null, image_url: form.image_url || null, link_url: form.link_url || null, cta_label: form.cta_label || null };
    const { error } = editing ? await supabase.from('banners').update(payload).eq('id', editing.id) : await supabase.from('banners').insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success('ذخیره شد.'); setOpen(false); load();
  };
  const remove = async (id: string) => { if (!confirm('این بنر حذف شود؟')) return; const { error } = await supabase.from('banners').delete().eq('id', id); if (error) { toast.error(error.message); return; } setItems(p => p.filter(x => x.id !== id)); };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div><p className="text-xs text-[#858991] mb-2">محتوا</p><h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">بنرها</h1></div>
        <button onClick={startNew} className="btn btn-primary btn-sm"><Plus size={16} /> بنر جدید</button>
      </div>
      {open && (
        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
          <h2 className="font-bold text-[#101114] mb-5">{editing ? 'ویرایش بنر' : 'بنر جدید'}</h2>
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2"><label className="field-label">عنوان *</label><input className="field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
            <div className="sm:col-span-2"><label className="field-label">زیرعنوان</label><input className="field-input" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></div>
            <div><label className="field-label">تصویر (URL)</label><input className="field-input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} /></div>
            <div><label className="field-label">لینک</label><input className="field-input" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} /></div>
            <div><label className="field-label">متن دکمه</label><input className="field-input" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} /></div>
            <div><label className="field-label">موقعیت</label><select className="field-input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}><option value="home_hero">هیرو صفحه اصلی</option><option value="home_mid">میانی صفحه اصلی</option><option value="shop">فروشگاه</option></select></div>
            <div><label className="field-label">ترتیب</label><input type="number" className="field-input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></div>
            <div className="flex items-end"><label className="inline-flex items-center gap-2 text-sm pb-3"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#FF702E]" /> فعال</label></div>
            <div className="sm:col-span-2 flex gap-3"><button type="submit" className="btn btn-primary btn-sm">ذخیره</button><button type="button" onClick={() => setOpen(false)} className="btn btn-outline btn-sm">انصراف</button></div>
          </form>
        </div>
      )}
      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]"><tr><th className="text-right font-semibold px-5 py-3">عنوان</th><th className="text-right font-semibold px-5 py-3">موقعیت</th><th className="text-right font-semibold px-5 py-3">ترتیب</th><th className="text-right font-semibold px-5 py-3">وضعیت</th><th className="text-right font-semibold px-5 py-3">عملیات</th></tr></thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">...</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="px-6 py-10 text-center text-[#858991]">بنری ثبت نشده.</td></tr> : items.map(b => (
                <tr key={b.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4"><p className="font-semibold text-[#101114]">{b.title}</p><p className="text-[11px] text-[#9A9DA3] truncate max-w-[320px]">{b.subtitle}</p></td>
                  <td className="px-5 py-4 text-[#6B6E75]">{b.position}</td>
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
