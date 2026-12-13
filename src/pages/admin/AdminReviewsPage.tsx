import { useEffect, useState } from 'react';
import { Trash2, Check, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Review } from '@/types';
import { toast } from 'sonner';
import { formatDateTime } from '@/lib/format';

export function AdminReviewsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('reviews').select('*, product:products(name_fa,slug), profile:profiles(full_name)').order('created_at', { ascending: false });
    setItems(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const setApproved = async (id: string, approved: boolean) => {
    const { error } = await supabase.from('reviews').update({ is_approved: approved }).eq('id', id);
    if (error) { toast.error(error.message); return; }
    setItems(prev => prev.map(x => x.id === id ? { ...x, is_approved: approved } : x));
  };

  const remove = async (id: string) => {
    if (!confirm('این دیدگاه حذف شود؟')) return;
    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    setItems(prev => prev.filter(x => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#858991] mb-2">محتوا</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">دیدگاه‌ها</h1>
      </div>
      <div className="bg-white border border-[#E7E8EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead className="bg-[#FAFAFA] text-[#6B6E75]">
              <tr><th className="text-right font-semibold px-5 py-3">محصول</th><th className="text-right font-semibold px-5 py-3">کاربر</th><th className="text-right font-semibold px-5 py-3">امتیاز</th><th className="text-right font-semibold px-5 py-3">دیدگاه</th><th className="text-right font-semibold px-5 py-3">وضعیت</th><th className="text-right font-semibold px-5 py-3">تاریخ</th><th className="text-right font-semibold px-5 py-3">عملیات</th></tr>
            </thead>
            <tbody className="divide-y divide-[#ECECEE]">
              {loading ? <tr><td colSpan={7} className="px-6 py-10 text-center text-[#858991]">...</td></tr> : items.length === 0 ? <tr><td colSpan={7} className="px-6 py-10 text-center text-[#858991]">دیدگاهی ثبت نشده.</td></tr> : items.map(r => (
                <tr key={r.id} className="hover:bg-[#FAFAFA] align-top">
                  <td className="px-5 py-4 font-medium text-[#101114] max-w-[180px]"><span className="line-clamp-2">{r.product?.name_fa || '—'}</span></td>
                  <td className="px-5 py-4 text-[#4F5259]">{r.profile?.full_name || '—'}{r.is_verified_purchase && <span className="block text-[10px] text-[#1A7F52] mt-1">خریدار</span>}</td>
                  <td className="px-5 py-4 text-[#101114]">{r.rating} / 5</td>
                  <td className="px-5 py-4 text-[#4F5259] max-w-[320px]"><p className="font-medium text-[#101114]">{r.title}</p><p className="line-clamp-2 mt-1">{r.body}</p></td>
                  <td className="px-5 py-4"><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.is_approved ? 'bg-[#ECF8F2] text-[#1A7F52]' : 'bg-[#FFF6E0] text-[#B86A00]'}`}>{r.is_approved ? 'تأیید شده' : 'در انتظار'}</span></td>
                  <td className="px-5 py-4 text-[#6B6E75] whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                  <td className="px-5 py-4">
                    <div className="flex gap-1">
                      {!r.is_approved ? (
                        <button onClick={() => setApproved(r.id, true)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#ECF8F2] text-[#1A7F52]" title="تأیید"><Check size={16} /></button>
                      ) : (
                        <button onClick={() => setApproved(r.id, false)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FFF6E0] text-[#B86A00]" title="عدم تأیید"><X size={16} /></button>
                      )}
                      <button onClick={() => remove(r.id)} className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#D13A3A]" title="حذف"><Trash2 size={16} /></button>
                    </div>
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
