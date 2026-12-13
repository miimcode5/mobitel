import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function LoginPage() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    navigate(next, { replace: true });
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await signIn(email.trim(), password);
    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    toast.success('با موفقیت وارد شدید.');
    navigate(next, { replace: true });
  };

  return (
    <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
      <div className="container-shell">
        <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10">
          <p className="text-xs font-bold tracking-[0.18em] text-[#FF702E] uppercase mb-3" style={{ fontFamily: 'var(--font-en)' }}>MOBITEL</p>
          <h1 className="text-3xl font-extrabold text-[#101114] mb-2">ورود به حساب کاربری</h1>
          <p className="text-sm text-[#6B6E75] mb-8">خوش آمدید. برای ادامه وارد شوید.</p>

          {error && <div className="mb-5 p-4 rounded-xl bg-[#FDECEC] text-[#C93A3A] text-sm">{error}</div>}

          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="field-label">ایمیل</label>
              <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" dir="ltr" style={{ textAlign: 'right' }} required />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="field-label !mb-0">رمز عبور</label>
                <Link to="/forgot-password" className="text-xs text-[#FF702E] hover:underline">فراموشی رمز عبور؟</Link>
              </div>
              <div className="relative">
                <input type={show ? 'text' : 'password'} className="field-input pl-12" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="رمز عبور" dir="ltr" style={{ textAlign: 'right' }} required />
                <button type="button" onClick={() => setShow(v => !v)} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858991] hover:text-[#101114]">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full h-12">
              {loading ? 'در حال ورود...' : 'ورود'}
            </button>
          </form>

          <p className="mt-8 text-sm text-center text-[#6B6E75]">
            حساب کاربری ندارید؟{' '}
            <Link to={`/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-[#FF702E] font-bold hover:underline">
              ثبت‌نام کنید
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
