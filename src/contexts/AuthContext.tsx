import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Profile, Role } from '@/types';
import { getErrorMessage } from '@/lib/utils';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: Role;
  isAdmin: boolean;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (data: { fullName: string; phone: string; email: string; password: string }) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<Role>('customer');
  const [loading, setLoading] = useState(true);

  const fetchProfileAndRole = useCallback(async (userId: string) => {
    try {
      const [profileRes, roleRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);
      } else {
        setProfile(null);
      }

      const roles = (roleRes.data || []).map((r: { role: Role }) => r.role);
      if (roles.includes('super_admin')) setRole('super_admin');
      else if (roles.includes('admin')) setRole('admin');
      else setRole('customer');
    } catch {
      // keep defaults
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await fetchProfileAndRole(user.id);
  }, [user, fetchProfileAndRole]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const s = data.session ?? null;
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          await fetchProfileAndRole(s.user.id);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        // Defer to avoid deadlocks in auth callback
        setTimeout(() => {
          fetchProfileAndRole(newSession.user!.id);
        }, 0);
      } else {
        setProfile(null);
        setRole('customer');
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [fetchProfileAndRole]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: translateAuthError(error.message) };
      return {};
    } catch (err) {
      return { error: getErrorMessage(err) };
    }
  }, []);

  const signUp = useCallback(
    async (data: { fullName: string; phone: string; email: string; password: string }) => {
      try {
        const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}auth/callback`;
        const { data: res, error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              full_name: data.fullName,
              phone: data.phone,
            },
          },
        });
        if (error) return { error: translateAuthError(error.message) };

        // If identities is empty, user already exists
        if (res.user && res.user.identities && res.user.identities.length === 0) {
          return { error: 'حسابی با این ایمیل قبلاً ثبت شده است. وارد شوید.' };
        }

        const needsEmailConfirm = !res.session;
        return { needsEmailConfirm };
      } catch (err) {
        return { error: getErrorMessage(err) };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setRole('customer');
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}auth/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return { error: translateAuthError(error.message) };
      return {};
    } catch (err) {
      return { error: getErrorMessage(err) };
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error: translateAuthError(error.message) };
      return {};
    } catch (err) {
      return { error: getErrorMessage(err) };
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      role,
      isAdmin: role === 'admin' || role === 'super_admin',
      loading,
      configured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      refreshProfile,
    }),
    [session, user, profile, role, loading, signIn, signUp, signOut, resetPassword, updatePassword, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'ایمیل یا رمز عبور نادرست است.';
  if (m.includes('email not confirmed')) return 'ایمیل شما هنوز تأیید نشده است. لطفاً صندوق ورودی خود را بررسی کنید.';
  if (m.includes('user already registered')) return 'حسابی با این ایمیل قبلاً ثبت شده است.';
  if (m.includes('password should be at least')) return 'رمز عبور باید حداقل ۶ کاراکتر باشد.';
  if (m.includes('unable to validate email address')) return 'ایمیل وارد شده معتبر نیست.';
  if (m.includes('signup is disabled')) return 'ثبت‌نام در حال حاضر غیرفعال است.';
  if (m.includes('rate limit') || m.includes('too many requests')) return 'تعداد تلاش‌ها زیاد بوده است. چند دقیقه بعد دوباره تلاش کنید.';
  return 'خطا در احراز هویت. لطفاً دوباره تلاش کنید.';
}
