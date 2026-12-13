import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, MapPin, Star } from 'lucide-react';
import { AccountShell } from '@/components/layout/AccountShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Address } from '@/types';
import { PROVINCES } from '@/lib/constants';
import { toast } from 'sonner';
import { cn, getErrorMessage } from '@/lib/utils';

const empty = { title: 'خانه', recipient_name: '', phone: '', province: '', city: '', address_line: '', postal_code: '', is_default: false };

export function AccountAddressesPage() {
  const { user, profile } = useAuth();
  const [items, setItems] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Address | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from('addresses').select('*').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at', { ascending: false });
    setItems((data as Address[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...empty, recipient_name: profile?.full_name || '', phone: profile?.phone || '' });
    setCreating(true);
  };

  const openEdit = (a: Address) => {
    setEditing(a);
    setForm({
      title: a.title,
      recipient_name: a.recipient_name,
      phone: a.phone,
      province: a.province,
      city: a.city,
      address_line: a.address_line,
      postal_code: a.postal_code || '',
      is_default: a.is_default,
    });
    setCreating(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.recipient_name.trim() || !form.phone.trim() || !form.province || !form.city.trim() || form.address_line.trim().length < 8) {
      toast.error('لطفاً فیلدهای ضروری را کامل وارد کنید.');
      return;
    }
    setSaving(true);
    try {
      if (form.is_default) {
        await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
      }
      const payload = {
        user_id: user.id,
        title: form.title.trim() || 'آدرس',
        recipient_name: form.recipient_name.trim(),
        phone: form.phone.trim(),
        province: form.province,
        city: form.city.trim(),
        address_line: form.address_line.trim(),
        postal_code: form.postal_code.trim() || null,
        is_default: form.is_default,
      };
      if (editing) {
        const { error } = await supabase.from('addresses').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success('آدرس به‌روزرسانی شد.');
      } else {
        const { error } = await supabase.from('addresses').insert(payload);
        if (error) throw error;
        toast.success('آدرس اضافه شد.');
      }
      setCreating(false);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('این آدرس حذف شود؟')) return;
    const { error } = await supabase.from('addresses').delete().eq('id', id);
    if (error) { toast.error(getErrorMessage(error)); return; }
    toast.success('آدرس حذف شد.');
    setItems((prev) => prev.filter(x => x.id !== id));
  };

  const setDefault = async (id: string) => {
    if (!user) return;
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('addresses').update({ is_default: true }).eq('id', id);
    await load();
  };

  return (
    <AccountShell title="آدرس‌های من">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-[#6B6E75]">آدرس‌های خود را برای تسویه حساب سریع‌تر مدیریت کنید.</p>
          <button onClick={openCreate} className="btn btn-primary btn-sm shrink-0">
            <Plus size={16} /> آدرس جدید
          </button>
        </div>

        {creating && (
          <div className="bg-white border border-[#ECECEE] rounded-2xl p-6">
            <h2 className="text-lg font-extrabold text-[#101114] mb-5">{editing ? 'ویرایش آدرس' : 'آدرس جدید'}</h2>
            <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="field-label">عنوان آدرس</label>
                <input className="field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="خانه، محل کار..." />
              </div>
              <div>
                <label className="field-label">نام گیرنده *</label>
                <input className="field-input" value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} />
              </div>
              <div>
                <label className="field-label">شماره موبایل *</label>
                <input className="field-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="field-label">استان *</label>
                <select className="field-input" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })}>
                  <option value="">انتخاب استان</option>
                  {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">شهر *</label>
                <input className="field-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <label className="field-label">کد پستی</label>
                <input className="field-input" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">آدرس دقیق *</label>
                <textarea className="field-input" value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-[#3E4045] cursor-pointer">
                  <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="accent-[#FF702E]" />
                  تنظیم به‌عنوان آدرس پیش‌فرض
                </label>
              </div>
              <div className="sm:col-span-2 flex items-center gap-3">
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">{saving ? 'در حال ذخیره...' : 'ذخیره آدرس'}</button>
                <button type="button" onClick={() => { setCreating(false); setEditing(null); }} className="btn btn-outline btn-sm">انصراف</button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white border border-[#ECECEE] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-4">{[1,2].map(i => <div key={i} className="h-24 skeleton rounded-xl" />)}</div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center px-6">
              <div className="w-16 h-16 rounded-full bg-[#F6F7F9] text-[#858991] flex items-center justify-center mx-auto mb-5">
                <MapPin size={28} />
              </div>
              <p className="text-sm text-[#6B6E75]">هنوز آدرسی ثبت نکرده‌اید.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#ECECEE]">
              {items.map((a) => (
                <div key={a.id} className="p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <p className="text-sm font-bold text-[#101114]">{a.title}</p>
                      {a.is_default && <span className="text-[10px] font-bold text-[#D45518] bg-[#FFF1EB] px-2 py-0.5 rounded">پیش‌فرض</span>}
                    </div>
                    <p className="text-sm text-[#3E4045]">{a.recipient_name} — <span dir="ltr">{a.phone}</span></p>
                    <p className="text-sm text-[#6B6E75] mt-1 leading-7">{a.province}، {a.city}، {a.address_line}</p>
                    {a.postal_code && <p className="text-xs text-[#858991] mt-1">کد پستی: {a.postal_code}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!a.is_default && (
                      <button onClick={() => setDefault(a.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9] text-[#858991] hover:text-[#FF702E]" title="تنظیم به‌عنوان پیش‌فرض">
                        <Star size={16} />
                      </button>
                    )}
                    <button onClick={() => openEdit(a)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9] text-[#858991] hover:text-[#101114]" title="ویرایش">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(a.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#858991] hover:text-[#D13A3A]" title="حذف">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AccountShell>
  );
}
