import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="container-shell py-24 text-center">
      <p className="text-[120px] leading-none font-black text-[#F0F1F3] mb-2" style={{ fontFamily: 'var(--font-en)' }}>404</p>
      <h1 className="text-3xl font-extrabold text-[#101114] mb-3">صفحه پیدا نشد</h1>
      <p className="text-[#6B6E75] mb-8">صفحه‌ای که دنبال آن هستید وجود ندارد یا منتقل شده است.</p>
      <div className="flex items-center justify-center gap-3">
        <Link to="/" className="btn btn-primary">صفحه اصلی</Link>
        <Link to="/shop" className="btn btn-outline">فروشگاه</Link>
      </div>
    </div>
  );
}
