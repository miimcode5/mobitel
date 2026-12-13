import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, Users, FolderTree, Tags,
  TicketPercent, Image as ImageIcon, Star, Boxes, Settings, LogOut, ChevronLeft, Menu, X, Store
} from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const nav = [
  { to: '/admin', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'محصولات', icon: Package },
  { to: '/admin/orders', label: 'سفارش‌ها', icon: ShoppingCart },
  { to: '/admin/customers', label: 'مشتریان', icon: Users },
  { to: '/admin/categories', label: 'دسته‌بندی‌ها', icon: FolderTree },
  { to: '/admin/brands', label: 'برندها', icon: Tags },
  { to: '/admin/inventory', label: 'موجودی', icon: Boxes },
  { to: '/admin/coupons', label: 'کوپن‌ها', icon: TicketPercent },
  { to: '/admin/banners', label: 'بنرها', icon: ImageIcon },
  { to: '/admin/reviews', label: 'دیدگاه‌ها', icon: Star },
  { to: '/admin/settings', label: 'تنظیمات', icon: Settings },
];

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const Sidebar = (
    <div className="h-full flex flex-col bg-[#101114] text-white">
      <div className="h-[72px] px-6 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" className="flex items-center gap-2">
          <Logo variant="light" size="sm" />
        </Link>
        <button className="lg:hidden w-9 h-9 inline-flex items-center justify-center text-white/70 hover:text-white" onClick={() => setOpen(false)}>
          <X size={20} />
        </button>
      </div>

      <div className="px-4 py-5 border-b border-white/10">
        <p className="text-[11px] text-white/40 mb-1">پنل مدیریت</p>
        <p className="text-sm font-semibold text-white truncate">{profile?.full_name || 'مدیر سیستم'}</p>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors',
                  isActive ? 'bg-[#FF702E] text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                )
              }
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-white/70 hover:bg-white/5 hover:text-white transition-colors">
          <Store size={17} />
          <span>مشاهده فروشگاه</span>
        </Link>
        <button onClick={handleSignOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-white/70 hover:bg-white/5 hover:text-white transition-colors">
          <LogOut size={17} />
          <span>خروج</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-layout min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen">
        {Sidebar}
      </aside>

      {/* Mobile sidebar */}
      <div className={cn('fixed inset-0 z-[80] lg:hidden', open ? 'visible' : 'invisible pointer-events-none')}>
        <div className={cn('absolute inset-0 bg-black/40 transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <div className={cn('absolute top-0 right-0 bottom-0 w-[280px] transition-transform duration-300', open ? 'translate-x-0' : 'translate-x-full')}>
          {Sidebar}
        </div>
      </div>

      <div className="min-w-0">
        <div className="lg:hidden h-[64px] bg-white border-b border-[#E7E8EC] px-4 flex items-center justify-between sticky top-0 z-30">
          <button onClick={() => setOpen(true)} className="w-10 h-10 inline-flex items-center justify-center -mr-2">
            <Menu size={22} />
          </button>
          <span className="text-sm font-bold text-[#101114]">پنل مدیریت موبی‌تل</span>
          <Link to="/" className="w-10 h-10 inline-flex items-center justify-center -ml-2 text-[#858991]">
            <ChevronLeft size={20} />
          </Link>
        </div>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
