import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Headphones, BadgeCheck, ArrowLeft } from 'lucide-react';
import { BRAND } from '@/lib/constants';

export function AboutPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#101114] text-white py-20 sm:py-28 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img src="https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=1600&q=70&auto=format&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="container-shell relative z-10">
          <p className="text-[#FF702E] text-xs font-bold tracking-[0.2em] uppercase mb-4" style={{ fontFamily: 'var(--font-en)' }}>About MOBITEL</p>
          <h1 className="text-4xl sm:text-5xl font-black leading-[1.2] mb-6">درباره موبی‌تل</h1>
          <p className="text-white/70 text-lg leading-9 max-w-2xl">
            موبی‌تل با یک هدف ساده شروع شد: خرید گوشی موبایل باید مطمئن، شفاف و لذت‌بخش باشد.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div>
            <span className="section-label">Our Story</span>
            <h2 className="section-heading mb-6">تجربه‌ای متفاوت از دنیای تکنولوژی</h2>
            <div className="space-y-5 text-[15px] leading-9 text-[#5F626A]">
              <p>
                موبی‌تل فروشگاه تخصصی گوشی موبایل و لوازم دیجیتال است. ما باور داریم خرید یک گوشی فقط یک معامله نیست؛ انتخاب ابزاری است که هر روز با شماست.
              </p>
              <p>
                به همین دلیل، در موبی‌تل روی سه اصل تمرکز می‌کنیم: <strong className="text-[#101114]">اصالت کالا</strong>، <strong className="text-[#101114]">قیمت شفاف</strong> و <strong className="text-[#101114]">تجربه خرید حرفه‌ای</strong>.
              </p>
              <p>
                از انتخاب محصول تا تحویل، کنار شما هستیم تا با خیال راحت بهترین تصمیم را بگیرید.
              </p>
            </div>
            <Link to="/shop" className="btn btn-primary mt-8">
              مشاهده محصولات
              <ArrowLeft size={16} />
            </Link>
          </div>
          <div className="rounded-[28px] overflow-hidden aspect-[4/5] bg-[#F3F3F3]">
            <img src="https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=1200&q=80&auto=format&fit=crop" alt="فروشگاه موبی‌تل" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#FAFAF8]">
        <div className="container-shell">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="section-label justify-center before:hidden">Why Us</span>
            <h2 className="section-heading">چرا موبی‌تل را انتخاب می‌کنند؟</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: BadgeCheck, title: 'اصالت تضمین‌شده', desc: 'تمام محصولات اورجینال با ضمانت اصالت عرضه می‌شوند.' },
              { icon: ShieldCheck, title: 'خرید امن', desc: 'فرآیند خرید شفاف و امن با اطلاعات کامل محصول.' },
              { icon: Truck, title: 'ارسال سریع', desc: 'ارسال به سراسر ایران با بسته‌بندی ایمن و حرفه‌ای.' },
              { icon: Headphones, title: 'پشتیبانی واقعی', desc: 'پاسخ‌گویی قبل و بعد از خرید توسط تیم متخصص.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white border border-[#ECECEE] rounded-2xl p-7">
                  <div className="w-12 h-12 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center mb-5">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-base font-bold text-[#101114] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#6B6E75] leading-7">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container-shell text-center">
          <h2 className="section-heading mb-4">آماده خرید گوشی بعدی‌تان هستید؟</h2>
          <p className="text-[#6B6E75] mb-8">بهترین مدل‌ها را با ضمانت موبی‌تل انتخاب کنید.</p>
          <Link to="/shop" className="btn btn-primary">ورود به فروشگاه</Link>
        </div>
      </section>
    </div>
  );
}
