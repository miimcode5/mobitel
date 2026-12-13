import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await resetPassword(email.trim());
    setLoading(false);
    if (err) { setError(err); return; }
    setSent(true);
  };

  return (
    <div className="bg-[#FAFAF8] min-h-[70vh] py-14">
      <div className="container-shell">
        <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-8 sm:p-10">
          <h1 className="text-3xl font-extrabold text-[#101114] mb-2">بازیابی رمز عبور</h1>
          <p className="text-sm text-[#6B6E75] mb-8">ایمیل خود را وارد کنید تا لینک بازیابی برای شما ارسال شود.</p>

          {sent ? (
            <div className="p-5 rounded-xl bg-[#ECF8F2] text-[#1A7F52] text-sm leading-7">
              اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی رمز عبور ارسال شد. صندوق ورودی خود را بررسی کنید.
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              {error && <div className="p-4 rounded-xl bg-[#FDECEC] text-[#C93A3A] text-sm">{error}</div>}
              <div>
                <label className="field-label">ایمیل</label>
                <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" dir="ltr" style={{ textAlign: 'right' }} required />
              </div>
              <button type="submit" disabled={loading} className="btn btn-primary w-full h-12">
                {loading ? 'در حال ارسال...' : 'ارسال لینک بازیابی'}
              </button>
            </form>
          )}

          <p className="mt-8 text-sm text-center text-[#6B6E75]">
            <Link to="/login" className="text-[#FF702E] font-bold hover:underline">بازگشت به ورود</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
