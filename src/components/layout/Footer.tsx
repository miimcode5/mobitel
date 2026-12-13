import { Link } from 'react-router-dom';
import { Instagram, Send, Phone, Mail, MapPin, ChevronLeft, ShieldCheck, Truck, Headphones, RotateCcw } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { BRAND } from '@/lib/constants';

const shopLinks = [
  { label: 'همه محصولات', to: '/shop' },
  { label: 'گوشی موبایل', to: '/shop?category=smartphones' },
  { label: 'لوازم جانبی', to: '/shop?category=accessories' },
  { label: 'جدیدترین‌ها', to: '/shop?sort=newest' },
  { label: 'پرفروش‌ترین‌ها', to: '/shop?sort=bestseller' },
];

const supportLinks = [
  { label: 'درباره موبی‌تل', to: '/about' },
  { label: 'تماس با ما', to: '/contact' },
  { label: 'سؤالات متداول', to: '/faq' },
  { label: 'شرایط گارانتی', to: '/warranty' },
  { label: 'رویه ارسال', to: '/shipping' },
];

const trustItems = [
  { icon: ShieldCheck, title: 'ضمانت اصالت کالا', desc: '۱۰۰٪ اورجینال' },
  { icon: Truck, title: 'ارسال سریع', desc: 'به سراسر ایران' },
  { icon: Headphones, title: 'پشتیبانی واقعی', desc: '۷ روز هفته' },
  { icon: RotateCcw, title: '۷ روز بازگشت', desc: 'بدون دغدغه' },
];

export function Footer() {
  return (
    <footer className="bg-[#101114] text-white mt-auto">
      {/* Trust bar */}
      <div className="border-b border-white/10">
        <div className="container-shell py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {trustItems.map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/5 text-[#FF702E] flex items-center justify-center shrink-0">
                <item.icon size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-white mb-1">{item.title}</p>
                <p className="text-xs text-white/55">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="container-shell py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
        {/* Brand */}
        <div className="lg:col-span-4">
          <Logo variant="light" size="lg" />
          <p className="mt-6 text-sm leading-8 text-white/65 max-w-[340px]">
            موبی‌تل فروشگاه تخصصی گوشی موبایل و لوازم دیجیتال. ما با تمرکز بر اصالت کالا، قیمت شفاف و تجربه خرید حرفه‌ای، همراه مطمئن شما در دنیای تکنولوژی هستیم.
          </p>
          <p className="mt-5 text-sm font-medium text-[#FF702E]">«{BRAND.slogan}»</p>
          <div className="flex items-center gap-3 mt-7">
            <a href={BRAND.instagram} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-lg bg-white/5 hover:bg-[#FF702E] text-white/80 hover:text-white flex items-center justify-center transition-colors" aria-label="اینستاگرام">
              <Instagram size={18} />
            </a>
            <a href={BRAND.telegram} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-lg bg-white/5 hover:bg-[#FF702E] text-white/80 hover:text-white flex items-center justify-center transition-colors" aria-label="تلگرام">
              <Send size={18} />
            </a>
          </div>
        </div>

        {/* Shop links */}
        <div className="lg:col-span-2">
          <h4 className="text-sm font-bold text-white mb-5">فروشگاه</h4>
          <ul className="space-y-3">
            {shopLinks.map((l) => (
              <li key={l.to + l.label}>
                <Link to={l.to} className="text-sm text-white/60 hover:text-white transition-colors inline-flex items-center gap-2 group">
                  <ChevronLeft size={13} className="text-[#FF702E] opacity-0 -mr-4 group-hover:opacity-100 group-hover:mr-0 transition-all" />
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Support links */}
        <div className="lg:col-span-2">
          <h4 className="text-sm font-bold text-white mb-5">موبی‌تل</h4>
          <ul className="space-y-3">
            {supportLinks.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-sm text-white/60 hover:text-white transition-colors inline-flex items-center gap-2 group">
                  <ChevronLeft size={13} className="text-[#FF702E] opacity-0 -mr-4 group-hover:opacity-100 group-hover:mr-0 transition-all" />
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div className="lg:col-span-4">
          <h4 className="text-sm font-bold text-white mb-5">ارتباط با ما</h4>
          <ul className="space-y-4">
            <li className="flex items-start gap-3 text-sm text-white/65">
              <MapPin size={17} className="text-[#FF702E] mt-0.5 shrink-0" />
              <span className="leading-7">{BRAND.address}</span>
            </li>
            <li>
              <a href={`tel:${BRAND.phoneRaw}`} className="flex items-center gap-3 text-sm text-white/65 hover:text-white transition-colors">
                <Phone size={17} className="text-[#FF702E] shrink-0" />
                <span dir="ltr" className="tracking-wide">{BRAND.phone}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${BRAND.email}`} className="flex items-center gap-3 text-sm text-white/65 hover:text-white transition-colors">
                <Mail size={17} className="text-[#FF702E] shrink-0" />
                <span style={{ fontFamily: 'var(--font-en)' }}>{BRAND.email}</span>
              </a>
            </li>
          </ul>
          <div className="mt-7 p-4 rounded-xl bg-white/[0.04] border border-white/10">
            <p className="text-xs text-white/50 leading-6">
              ساعات پاسخگویی: شنبه تا پنجشنبه، ۱۰ صبح تا ۸ شب
            </p>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t border-white/10">
        <div className="container-shell py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <p>© {new Date().getFullYear()} موبی‌تل — تمامی حقوق محفوظ است.</p>
          <p className="flex items-center gap-2">
            <span>ساخته شده با</span>
            <span className="text-[#FF702E]">●</span>
            <span>برای تجربه‌ای بهتر از خرید موبایل</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
