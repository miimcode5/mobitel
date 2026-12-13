import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function RegisterPage() {
  const { signUp, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (user) {
    navigate(next, { replace: true });
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) { setError('نام و نام خانوادگی را کامل وارد کنید.'); return; }
    if (password.length < 6) { setError('رمز عبور باید حداقل ۶ کاراکتر باشد.'); return; }
    if (password !== confirm) { setError('تکرار رمز عبور مطابقت ندارد.'); return; }

    setLoading(true);
    const { error: err, needsEmailConfirm } = await signUp({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (err) { setError(err); return; }

    if (needsEmailConfirm) {
      setSuccess(true);
    } else {
      toast.success('حساب کاربری شما ساخته شد.');
      navigate(next, { replace: true });
    }
  };

  if (success) {
    return (
      <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
        <div className="container-shell">
          <div className="max-w-[520px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-[#ECF8F2] text-[#1A7F52] flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={30} />
            </div>
            <h1 className="text-2xl font-extrabold text-[#101114] mb-3">تأیید ایمیل</h1>
            <p className="text-sm text-[#6B6E75] leading-8 mb-6">
              یک لینک تأیید به <span className="font-semibold text-[#101114]" dir="ltr">{email}</span> ارسال شد.
              لطفاً ایمیل خود را بررسی و روی لینک تأیید کلیک کنید.
            </p>
            <p className="text-xs text-[#858991] mb-8">اگر ایمیل را نمی‌بینید، پوشه Spam را هم بررسی کنید.</p>
            <Link to="/login" className="btn btn-primary">رفتن به صفحه ورود</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
      <div className="container-shell">
        <div className="max-w-[520px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10">
          <p className="text-xs font-bold tracking-[0.18em] text-[#FF702E] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL</p>
          <h1 className="text-3xl font-extrabold text-[#101114] mb-2">ساخت حساب کاربری</h1>
          <p className="text-sm text-[#6B6E75] mb-8">به خانواده موبی‌تل بپیوندید.</p>

          {error && <div className="mb-5 p-4 rounded-xl bg-[#FDECEC] text-[#C93A3A] text-sm">{error}</div>}

          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="field-label">نام و نام خانوادگی</label>
              <input className="field-input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثال: علی محمدی" required />
            </div>
            <div>
              <label className="field-label">شماره موبایل</label>
              <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="۰۹۱۲۳۴۵۶۷۸۹" dir="ltr" style={{ textAlign: 'right' }} />
            </div>
            <div>
              <label className="field-label">ایمیل</label>
              <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" dir="ltr" style={{ textAlign: 'right' }} required />
            </div>
            <div>
              <label className="field-label">رمز عبور</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} className="field-input pl-12" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="حداقل ۶ کاراکتر" dir="ltr" style={{ textAlign: 'right' }} required />
                <button type="button" onClick={() => setShow(v => !v)} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858991] hover:text-[#101114]">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label className="field-label">تکرار رمز عبور</label>
              <input type={show ? 'text' : 'password'} className="field-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="تکرار رمز عبور" dir="ltr" style={{ textAlign: 'right' }} required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full h-12">
              {loading ? 'در حال ثبت‌نام...' : 'ایجاد حساب کاربری'}
            </button>
          </form>

          <p className="mt-8 text-sm text-center text-[#6B6E75]">
            قبلاً ثبت‌نام کرده‌اید؟{' '}
            <Link to={`/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-[#FF702E] font-bold hover:underline">
              وارد شوید
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
