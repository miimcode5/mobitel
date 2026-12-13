import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const next = url.searchParams.get('next') || '/account';
        const type = url.searchParams.get('type');

        if (code) {
          const { error: err } = await supabase.auth.exchangeCodeForSession(code);
          if (err) throw err;
        }

        // If this is a recovery flow, Supabase sets the session and we should go to reset password
        if (type === 'recovery') {
          navigate('/auth/reset-password', { replace: true });
          return;
        }

        navigate(next, { replace: true });
      } catch (e: any) {
        setError(e?.message || 'خطا در تأیید حساب کاربری.');
      }
    })();
  }, [navigate]);

  return (
    <div className="bg-[#FAFAF8] min-h-[60vh] py-20">
      <div className="container-shell">
        <div className="max-w-[480px] mx-auto bg-white border border-[#ECECEE] rounded-3xl p-10 text-center">
          {error ? (
            <>
              <h1 className="text-xl font-extrabold text-[#101114] mb-3">مشکلی پیش آمد</h1>
              <p className="text-sm text-[#6B6E75] mb-6">{error}</p>
              <Link to="/login" className="btn btn-primary">رفتن به ورود</Link>
            </>
          ) : (
            <>
              <div className="w-10 h-10 border-2 border-[#FF702E] border-t-transparent rounded-full animate-spin mx-auto mb-5" />
              <p className="text-sm text-[#6B6E75]">در حال تأیید حساب کاربری...</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
