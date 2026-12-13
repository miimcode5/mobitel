import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, MapPin, Heart, ChevronLeft, Pencil } from 'lucide-react';
import { AccountShell } from '@/components/layout/AccountShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatToman, formatDate, toFaDigits } from '@/lib/format';
import { ORDER_STATUSES } from '@/lib/constants';
import { toast } from 'sonner';

export function AccountPage() {
  const { user, profile, refreshProfile, isAdmin } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user) return;
      try {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(3);
        if (alive) setOrders((data as Order[]) || []);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim(), phone: phone.trim() })
        .eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      toast.success('اطلاعات حساب به‌روزرسانی شد.');
      setEditing(false);
    } catch {
      toast.error('خطا در ذخیره اطلاعات.');
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = (s: string) => ORDER_STATUSES.find(x => x.value === s)?.label || s;

  const bootstrapAdmin = async () => {
    try {
      const { data, error } = await supabase.rpc('bootstrap_admin');
      if (error) throw error;
      if (data === true) {
        toast.success('دسترسی مدیر فعال شد. صفحه را رفرش کنید.');
        await refreshProfile();
        window.location.href = `${import.meta.env.BASE_URL}admin`;
      } else {
        toast.error('مدیر سیستم قبلاً تعیین شده است.');
      }
    } catch {
      toast.error('امکان فعال‌سازی نقش مدیر وجود ندارد.');
    }
  };

  return (
    <AccountShell title="حساب کاربری">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/account/orders" className="bg-white border border-[#ECECEE] rounded-2xl p-5 hover:border-[#FF702E]/40 transition-colors group">
            <div className="w-11 h-11 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center mb-4"><Package size={20} /></div>
            <p className="text-sm font-bold text-[#101114] mb-1">سفارش‌های من</p>
            <p className="text-xs text-[#858991]">پیگیری و مشاهده سفارش‌ها</p>
          </Link>
          <Link to="/account/addresses" className="bg-white border border-[#ECECEE] rounded-2xl p-5 hover:border-[#FF702E]/40 transition-colors group">
            <div className="w-11 h-11 rounded-xl bg-[#F6F7F9] text-[#101114] flex items-center justify-center mb-4"><MapPin size={20} /></div>
            <p className="text-sm font-bold text-[#101114] mb-1">آدرس‌ها</p>
            <p className="text-xs text-[#858991]">مدیریت آدرس‌های ارسال</p>
          </Link>
          <Link to="/favorites" className="bg-white border border-[#ECECEE] rounded-2xl p-5 hover:border-[#FF702E]/40 transition-colors group">
            <div className="w-11 h-11 rounded-xl bg-[#F6F7F9] text-[#101114] flex items-center justify-center mb-4"><Heart size={20} /></div>
            <p className="text-sm font-bold text-[#101114] mb-1">علاقه‌مندی‌ها</p>
            <p className="text-xs text-[#858991]">محصولات ذخیره‌شده</p>
          </Link>
        </div>

        <div className="bg-white border border-[#ECECEE] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-extrabold text-[#101114]">اطلاعات حساب</h2>
            {!editing && (
              <button onClick={() => setEditing(true)} className="inline-flex items-center gap-2 text-sm text-[#FF702E] font-semibold">
                <Pencil size={15} /> ویرایش
              </button>
            )}
          </div>
          {editing ? (
            <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="field-label">نام و نام خانوادگی</label>
                <input className="field-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="field-label">شماره موبایل</label>
                <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="field-label">ایمیل</label>
                <input className="field-input bg-[#F6F7F9]" value={user?.email || ''} disabled dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div className="sm:col-span-2 flex items-center gap-3">
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">{saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-outline btn-sm">انصراف</button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
              <div>
                <p className="text-[#858991] mb-1">نام و نام خانوادگی</p>
                <p className="font-semibold text-[#101114]">{profile?.full_name || '—'}</p>
              </div>
              <div>
                <p className="text-[#858991] mb-1">ایمیل</p>
                <p className="font-semibold text-[#101114]" dir="ltr" style={{ textAlign: 'right' }}>{user?.email || '—'}</p>
              </div>
              <div>
                <p className="text-[#858991] mb-1">شماره موبایل</p>
                <p className="font-semibold text-[#101114]" dir="ltr" style={{ textAlign: 'right' }}>{profile?.phone || '—'}</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#ECECEE] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-extrabold text-[#101114]">آخرین سفارش‌ها</h2>
            <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-[#FF702E] font-semibold">
              مشاهده همه <ChevronLeft size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-16 skeleton rounded-xl" />)}</div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6B6E75]">
              هنوز سفارشی ثبت نکرده‌اید.
              <div className="mt-4"><Link to="/shop" className="btn btn-primary btn-sm">شروع خرید</Link></div>
            </div>
          ) : (
            <div className="divide-y divide-[#ECECEE]">
              {orders.map((o) => (
                <Link key={o.id} to={`/account/orders/${o.order_number}`} className="flex items-center justify-between gap-4 py-4 hover:bg-[#FAFAFA] -mx-2 px-2 rounded-lg transition-colors">
                  <div>
                    <p className="text-sm font-bold text-[#101114]" style={{ fontFamily: 'var(--font-en)' }}>{o.order_number}</p>
                    <p className="text-xs text-[#858991] mt-1">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-[#101114]">{formatToman(o.total)}</p>
                    <p className="text-xs text-[#858991] mt-1">{statusLabel(o.status)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {!loading && !isAdmin && (
          <div className="bg-white border border-[#ECECEE] rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#101114] mb-2">دسترسی مدیریت</h2>
            <p className="text-sm text-[#6B6E75] leading-7 mb-4">
              اگر اولین مدیر فروشگاه هستید و هنوز نقشی تعریف نشده، می‌توانید دسترسی مدیر را فعال کنید.
            </p>
            <button onClick={bootstrapAdmin} className="btn btn-outline btn-sm">فعال‌سازی دسترسی مدیر</button>
          </div>
        )}
      </div>
    </AccountShell>
  );
}
