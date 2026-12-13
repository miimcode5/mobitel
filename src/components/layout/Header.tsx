import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, Heart, ShoppingBag, Menu, X, Phone, ChevronLeft } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { cn } from '@/lib/utils';
import { BRAND } from '@/lib/constants';

const navLinks = [
  { to: '/', label: 'خانه' },
  { to: '/shop', label: 'فروشگاه' },
  { to: '/shop?category=smartphones', label: 'گوشی موبایل' },
  { to: '/shop?category=accessories', label: 'لوازم جانبی' },
  { to: '/shop?sort=newest', label: 'جدیدترین‌ها' },
  { to: '/contact', label: 'تماس با ما' },
];

export function Header() {
  const { user, profile, isAdmin } = useAuth();
  const { count: cartCount } = useCart();
  const { count: favCount } = useFavorites();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [q, setQ] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [mobileOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop');
    setSearchOpen(false);
  };

  return (
    <>
      {/* Top bar */}
      <div className="hidden lg:block bg-[#101114] text-white/80 text-[12px]">
        <div className="container-shell h-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-2">
              <Phone size={13} className="text-[#FF702E]" />
              <span className="font-medium tracking-wide" style={{ fontFamily: 'var(--font-fa)' }}>{BRAND.phone}</span>
            </span>
            <span className="text-white/30">|</span>
            <span>ارسال رایگان سفارش‌های بالای ۵۰ میلیون تومان</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-white transition-colors">درباره موبی‌تل</Link>
            <Link to="/contact" className="hover:text-white transition-colors">پشتیبانی</Link>
            {isAdmin && (
              <Link to="/admin" className="text-[#FF702E] hover:text-[#ff8a55] transition-colors font-medium">
                پنل مدیریت
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main header */}
      <header
        className={cn(
          'sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#EAEAEC] transition-shadow duration-300',
          scrolled && 'shadow-[0_4px_24px_rgba(16,17,20,0.06)]'
        )}
      >
        <div className="container-shell h-[72px] lg:h-[80px] flex items-center justify-between gap-4">
          {/* Right: hamburger + logo */}
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 -mr-2 text-[#101114]"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منو"
            >
              <Menu size={22} />
            </button>
            <Link to="/" className="shrink-0" aria-label="صفحه اصلی موبی‌تل">
              <Logo size="md" />
            </Link>
          </div>

          {/* Center: nav */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <NavLink
                key={link.to + link.label}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'text-[14px] font-medium transition-colors relative py-1',
                    isActive ? 'text-[#101114]' : 'text-[#5C5F66] hover:text-[#101114]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && <span className="absolute -bottom-[29px] right-0 left-0 h-[2px] bg-[#FF702E] rounded-full" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Left: actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#101114] hover:bg-[#F6F7F9] transition-colors"
              aria-label="جستجو"
            >
              <Search size={20} />
            </button>

            <Link
              to={user ? '/account' : '/login'}
              className="hidden sm:inline-flex w-10 h-10 items-center justify-center rounded-lg text-[#101114] hover:bg-[#F6F7F9] transition-colors"
              aria-label="حساب کاربری"
              title={profile?.full_name || 'حساب کاربری'}
            >
              <User size={20} />
            </Link>

            <Link
              to="/favorites"
              className="hidden sm:inline-flex w-10 h-10 items-center justify-center rounded-lg text-[#101114] hover:bg-[#F6F7F9] transition-colors relative"
              aria-label="علاقه‌مندی‌ها"
            >
              <Heart size={20} />
              {favCount > 0 && (
                <span className="absolute top-1 left-1 min-w-[18px] h-[18px] px-1 bg-[#FF702E] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {favCount > 9 ? '۹+' : favCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#101114] hover:bg-[#F6F7F9] transition-colors relative"
              aria-label="سبد خرید"
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute top-1 left-1 min-w-[18px] h-[18px] px-1 bg-[#FF702E] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {cartCount > 99 ? '۹۹+' : cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Search bar */}
        <div
          className={cn(
            'border-t border-[#ECECEE] overflow-hidden transition-all duration-300 bg-white',
            searchOpen ? 'max-h-24' : 'max-h-0 border-transparent'
          )}
        >
          <div className="container-shell py-3">
            <form onSubmit={submitSearch} className="relative">
              <Search size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858991]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی گوشی، برند یا مدل..."
                className="w-full h-12 pr-11 pl-28 rounded-lg bg-[#F6F7F9] border border-transparent focus:border-[#FF702E] focus:bg-white outline-none text-sm transition-all"
                autoFocus={searchOpen}
              />
              <button
                type="submit"
                className="absolute left-2 top-1/2 -translate-y-1/2 h-8 px-4 bg-[#101114] text-white text-xs font-bold rounded-md hover:bg-[#2a2c32] transition-colors"
              >
                جستجو
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          'fixed inset-0 z-[70] lg:hidden transition-all duration-300',
          mobileOpen ? 'visible' : 'invisible pointer-events-none'
        )}
      >
        <div
          className={cn('absolute inset-0 bg-black/40 transition-opacity duration-300', mobileOpen ? 'opacity-100' : 'opacity-0')}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={cn(
            'absolute top-0 right-0 bottom-0 w-[min(340px,calc(100%-48px))] bg-white shadow-2xl transition-transform duration-300 flex flex-col',
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          )}
        >
          <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#ECECEE] shrink-0">
            <Logo size="sm" />
            <button
              onClick={() => setMobileOpen(false)}
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-[#F6F7F9]"
              aria-label="بستن منو"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-5 border-b border-[#F0F0F1]">
            <form onSubmit={submitSearch} className="relative">
              <Search size={17} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858991]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی محصول..."
                className="w-full h-11 pr-10 pl-4 rounded-lg bg-[#F6F7F9] border border-transparent focus:border-[#FF702E] outline-none text-sm"
              />
            </form>
          </div>

          <nav className="flex-1 overflow-y-auto py-3">
            {navLinks.map((link) => (
              <NavLink
                key={link.to + link.label}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between px-5 py-3.5 text-[15px] font-medium transition-colors',
                    isActive ? 'text-[#FF702E] bg-[#FFF8F5]' : 'text-[#101114] hover:bg-[#F9F9FA]'
                  )
                }
              >
                <span>{link.label}</span>
                <ChevronLeft size={16} className="text-[#B8BABF]" />
              </NavLink>
            ))}
            <div className="my-3 border-t border-[#F0F0F1]" />
            <Link to={user ? '/account' : '/login'} className="flex items-center justify-between px-5 py-3.5 text-[15px] font-medium text-[#101114] hover:bg-[#F9F9FA]">
              <span className="flex items-center gap-3"><User size={18} className="text-[#858991]" />{user ? 'حساب کاربری' : 'ورود / ثبت‌نام'}</span>
              <ChevronLeft size={16} className="text-[#B8BABF]" />
            </Link>
            <Link to="/favorites" className="flex items-center justify-between px-5 py-3.5 text-[15px] font-medium text-[#101114] hover:bg-[#F9F9FA]">
              <span className="flex items-center gap-3"><Heart size={18} className="text-[#858991]" />علاقه‌مندی‌ها</span>
              {favCount > 0 && <span className="text-xs font-bold text-[#FF702E]">{favCount}</span>}
            </Link>
            <Link to="/cart" className="flex items-center justify-between px-5 py-3.5 text-[15px] font-medium text-[#101114] hover:bg-[#F9F9FA]">
              <span className="flex items-center gap-3"><ShoppingBag size={18} className="text-[#858991]" />سبد خرید</span>
              {cartCount > 0 && <span className="text-xs font-bold text-[#FF702E]">{cartCount}</span>}
            </Link>
            {isAdmin && (
              <Link to="/admin" className="flex items-center justify-between px-5 py-3.5 text-[15px] font-medium text-[#FF702E] hover:bg-[#FFF8F5]">
                <span>پنل مدیریت</span>
                <ChevronLeft size={16} className="text-[#FF702E]" />
              </Link>
            )}
          </nav>

          <div className="p-5 border-t border-[#ECECEE] bg-[#FAFAFA]">
            <a href={`tel:${BRAND.phoneRaw}`} className="flex items-center gap-3 text-sm text-[#101114] font-medium">
              <span className="w-9 h-9 rounded-full bg-[#FF702E]/10 text-[#FF702E] flex items-center justify-center">
                <Phone size={16} />
              </span>
              <span>
                <span className="block text-[11px] text-[#858991] mb-0.5">پشتیبانی تلفنی</span>
                <span dir="ltr" className="tracking-wide">{BRAND.phone}</span>
              </span>
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
