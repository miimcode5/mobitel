import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export function ResetPasswordPage() {
  const { updatePassword, user } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchanging, setExchanging] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          const { error: err } = await supabase.auth.exchangeCodeForSession(code);
          if (err) throw err;
          // clean url
          window.history.replaceState({}, '', `${import.meta.env.BASE_URL}auth/reset-password`);
        }
      } catch (e: any) {
        setError(e?.message || 'لینک بازیابی معتبر نیست.');
      } finally {
        setExchanging(false);
      }
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) { setError('رمز عبور باید حداقل ۶ کاراکتر باشد.'); return; }
    if (password !== confirm) { setError('تکرار رمز عبور مطابقت ندارد.'); return; }
    setLoading(true);
    const { error: err } = await updatePassword(password);
    setLoading(false);
    if (err) { setError(err); return; }
    toast.success('رمز عبور با موفقیت تغییر کرد.');
    navigate('/account', { replace: true });
  };

  if (exchanging) {
    return (
      <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
        <div className="container-shell">
          <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-10 text-center">
            <div className="w-10 h-10 border-2 border-[#FF702E] border-t-transparent rounded-full animate-spin mx-auto mb-5" />
            <p className="text-sm text-[#6B6E75]">در حال بررسی لینک بازیابی...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
        <div className="container-shell">
          <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10 text-center">
            <h1 className="text-2xl font-extrabold text-[#101114] mb-3">لینک نامعتبر</h1>
            <p className="text-sm text-[#6B6E75] leading-7 mb-6">برای تنظیم رمز عبور جدید، ابتدا باید از طریق لینک ارسال‌شده به ایمیل وارد شوید.</p>
            <Link to="/forgot-password" className="btn btn-primary">درخواست لینک جدید</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
      <div className="container-shell">
        <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10">
          <h1 className="text-3xl font-extrabold text-[#101114] mb-2">تنظیم رمز عبور جدید</h1>
          <p className="text-sm text-[#6B6E75] mb-8">رمز عبور جدید خود را وارد کنید.</p>
          {error && <div className="mb-5 p-4 rounded-xl bg-[#FDECEC] text-[#C93A3A] text-sm">{error}</div>}
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="field-label">رمز عبور جدید</label>
              <input type="password" className="field-input" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} required />
            </div>
            <div>
              <label className="field-label">تکرار رمز عبور جدید</label>
              <input type="password" className="field-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full h-12">
              {loading ? 'در حال ذخیره...' : 'ذخیره رمز عبور جدید'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
