import { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send } from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { toast } from 'sonner';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`پیام از سایت موبی‌تل - ${name}`);
    const body = encodeURIComponent(`نام: ${name}\nایمیل: ${email}\nتلفن: ${phone}\n\nپیام:\n${message}`);
    window.location.href = `mailto:${BRAND.email}?subject=${subject}&body=${body}`;
    toast.success('برنامه ایمیل شما باز شد.');
  };

  return (
    <div className="bg-white">
      <div className="bg-[#F6F7F9] border-b border-[#ECECEE]">
        <div className="container-shell py-14">
          <p className="text-xs text-[#858991] mb-3">خانه / تماس با ما</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101114] mb-3">تماس با موبی‌تل</h1>
          <p className="text-[#6B6E75] max-w-xl leading-8">سؤال دارید یا برای خرید نیاز به راهنمایی دارید؟ تیم موبی‌تل آماده پاسخگویی است.</p>
        </div>
      </div>

      <div className="container-shell py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            {[
              { icon: Phone, title: 'تلفن پشتیبانی', value: BRAND.phone, href: `tel:${BRAND.phoneRaw}`, dir: 'ltr' as const },
              { icon: Mail, title: 'ایمیل', value: BRAND.email, href: `mailto:${BRAND.email}`, dir: 'ltr' as const },
              { icon: MapPin, title: 'آدرس فروشگاه', value: BRAND.address, href: undefined, dir: undefined },
              { icon: Clock, title: 'ساعات پاسخگویی', value: 'شنبه تا پنجشنبه، ۱۰ صبح تا ۸ شب', href: undefined, dir: undefined },
            ].map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="flex items-start gap-4 p-5 bg-[#FAFAFA] border border-[#ECECEE] rounded-2xl">
                  <div className="w-11 h-11 rounded-xl bg-[#FFF1EB] text-[#FF702E] flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#101114] mb-1">{item.title}</p>
                    <p className="text-sm text-[#6B6E75] leading-7" dir={item.dir} style={item.dir === 'ltr' ? { textAlign: 'right' } : undefined}>{item.value}</p>
                  </div>
                </div>
              );
              return item.href ? <a key={item.title} href={item.href} className="block hover:opacity-90">{inner}</a> : <div key={item.title}>{inner}</div>;
            })}
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#101114] mb-2">ارسال پیام</h2>
              <p className="text-sm text-[#6B6E75] mb-6">فرم زیر را پر کنید؛ پیام شما از طریق ایمیل برای تیم موبی‌تل ارسال می‌شود.</p>
              <form onSubmit={submit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="field-label">نام و نام خانوادگی</label>
                    <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="field-label">شماره تماس</label>
                    <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} />
                  </div>
                </div>
                <div>
                  <label className="field-label">ایمیل</label>
                  <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} required />
                </div>
                <div>
                  <label className="field-label">پیام شما</label>
                  <textarea className="field-input" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="چطور می‌توانیم کمک کنیم؟" required />
                </div>
                <button type="submit" className="btn btn-primary">
                  <Send size={16} />
                  ارسال پیام
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
