import { NavLink, Link } from 'react-router-dom';
import { User, Package, MapPin, Heart, LogOut, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const links = [
  { to: '/account', label: 'داشبورد', icon: User, end: true },
  { to: '/account/orders', label: 'سفارش‌های من', icon: Package },
  { to: '/account/addresses', label: 'آدرس‌ها', icon: MapPin },
  { to: '/favorites', label: 'علاقه‌مندی‌ها', icon: Heart },
];

export function AccountShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { profile, user, signOut, isAdmin } = useAuth();

  return (
    <div className="bg-[#FAFAF8] min-h-[60vh]">
      <div className="bg-white border-b border-[#ECECEE]">
        <div className="container-shell py-10">
          <p className="text-xs text-[#858991] mb-3"><Link to="/" className="hover:text-[#101114]">خانه</Link> / <span className="text-[#101114]">حساب کاربری</span></p>
          <h1 className="text-3xl font-extrabold text-[#101114]">{title}</h1>
        </div>
      </div>
      <div className="container-shell py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3">
            <div className="bg-white border border-[#ECECEE] rounded-2xl overflow-hidden sticky top-[100px]">
              <div className="p-5 border-b border-[#ECECEE]">
                <p className="text-sm font-bold text-[#101114] truncate">{profile?.full_name || 'کاربر موبی‌تل'}</p>
                <p className="text-xs text-[#858991] mt-1 truncate" dir="ltr" style={{ textAlign: 'right' }}>{user?.email}</p>
              </div>
              <nav className="p-2">
                {links.map((l) => {
                  const Icon = l.icon;
                  return (
                    <NavLink
                      key={l.to}
                      to={l.to}
                      end={l.end}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors',
                          isActive ? 'bg-[#FFF1EB] text-[#D45518]' : 'text-[#3E4045] hover:bg-[#F6F7F9]'
                        )
                      }
                    >
                      <Icon size={17} />
                      {l.label}
                    </NavLink>
                  );
                })}
                {isAdmin && (
                  <Link to="/admin" className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#3E4045] hover:bg-[#F6F7F9] transition-colors">
                    <Shield size={17} />
                    پنل مدیریت
                  </Link>
                )}
                <button onClick={() => signOut()} className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[#C93A3A] hover:bg-[#FDECEC] transition-colors">
                  <LogOut size={17} />
                  خروج از حساب
                </button>
              </nav>
            </div>
          </aside>
          <div className="lg:col-span-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
