import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

export function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [storeName, setStoreName] = useState('موبی‌تل');
  const [storeNameEn, setStoreNameEn] = useState('MOBITEL');
  const [slogan, setSlogan] = useState('تجربه‌ای متفاوت از دنیای تکنولوژی');
  const [phone, setPhone] = useState('02191001234');
  const [email, setEmail] = useState('support@mobitel.ir');
  const [address, setAddress] = useState('');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number | ''>('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from('site_settings').select('*').in('key', ['store', 'shipping']);
        for (const row of (data || []) as any[]) {
          if (row.key === 'store') {
            const v = row.value || {};
            setStoreName(v.name || 'موبی‌تل');
            setStoreNameEn(v.name_en || 'MOBITEL');
            setSlogan(v.slogan || '');
            setPhone(v.phone || '');
            setEmail(v.email || '');
            setAddress(v.address || '');
          }
          if (row.key === 'shipping') {
            const v = row.value || {};
            setFreeShippingThreshold(v.free_shipping_threshold ?? '');
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const storePayload = { key: 'store', value: { name: storeName, name_en: storeNameEn, slogan, phone, email, address } };
      const shippingPayload = { key: 'shipping', value: { free_shipping_threshold: freeShippingThreshold === '' ? null : Number(freeShippingThreshold), default_cost: 79000 } };
      const { error: e1 } = await supabase.from('site_settings').upsert(storePayload, { onConflict: 'key' });
      if (e1) throw e1;
      const { error: e2 } = await supabase.from('site_settings').upsert(shippingPayload, { onConflict: 'key' });
      if (e2) throw e2;
      toast.success('تنظیمات ذخیره شد.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-[#858991]">در حال بارگذاری...</div>;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#858991] mb-2">پیکربندی</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">تنظیمات فروشگاه</h1>
      </div>

      <form onSubmit={save} className="space-y-6 max-w-3xl">
        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
          <h2 className="font-bold text-[#101114]">اطلاعات فروشگاه</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="field-label">نام فارسی</label><input className="field-input" value={storeName} onChange={(e) => setStoreName(e.target.value)} /></div>
            <div><label className="field-label">نام انگلیسی</label><input className="field-input" value={storeNameEn} onChange={(e) => setStoreNameEn(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} /></div>
          </div>
          <div><label className="field-label">شعار</label><input className="field-input" value={slogan} onChange={(e) => setSlogan(e.target.value)} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="field-label">تلفن</label><input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} /></div>
            <div><label className="field-label">ایمیل</label><input className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} /></div>
          </div>
          <div><label className="field-label">آدرس</label><textarea className="field-input" value={address} onChange={(e) => setAddress(e.target.value)} /></div>
        </div>

        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
          <h2 className="font-bold text-[#101114]">ارسال</h2>
          <div>
            <label className="field-label">آستانه ارسال رایگان (تومان)</label>
            <input type="number" className="field-input max-w-sm" value={freeShippingThreshold} onChange={(e) => setFreeShippingThreshold(e.target.value === '' ? '' : Number(e.target.value))} />
            <p className="field-hint">خالی بگذارید اگر ارسال رایگان ندارید.</p>
          </div>
        </div>

        <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
          <h2 className="font-bold text-[#101114] mb-3">درگاه پرداخت</h2>
          <p className="text-sm text-[#6B6E75] leading-7">
            ساختار پرداخت در پروژه آماده است. برای فعال‌سازی پرداخت آنلاین، کلیدهای درگاه (زرین‌پال/زیبال/...) باید در لایه سرور/Edge Function تنظیم و تایید پرداخت سمت سرور انجام شود.
            در نسخه فعلی، سفارش ثبت می‌شود و وضعیت پرداخت «در انتظار پرداخت» خواهد بود.
          </p>
        </div>

        <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</button>
      </form>
    </div>
  );
}
