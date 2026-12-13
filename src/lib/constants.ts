export const BRAND = {
  name: 'MOBITEL',
  nameFa: 'موبی‌تل',
  slogan: 'تجربه‌ای متفاوت از دنیای تکنولوژی',
  phone: '۰۲۱-۹۱۰۰۱۲۳۴',
  phoneRaw: '+982191001234',
  email: 'support@mobitel.ir',
  address: 'تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۱۲۳',
  instagram: 'https://instagram.com/mobitel',
  telegram: 'https://t.me/mobitel',
  whatsapp: 'https://wa.me/982191001234',
} as const;

export const ORDER_STATUSES = [
  { value: 'pending', label: 'در انتظار بررسی', tone: 'warning' },
  { value: 'confirmed', label: 'تأیید شده', tone: 'info' },
  { value: 'processing', label: 'در حال آماده‌سازی', tone: 'info' },
  { value: 'shipped', label: 'ارسال شده', tone: 'info' },
  { value: 'delivered', label: 'تحویل شده', tone: 'success' },
  { value: 'cancelled', label: 'لغو شده', tone: 'danger' },
  { value: 'returned', label: 'مرجوع شده', tone: 'danger' },
] as const;

export const PAYMENT_STATUSES = [
  { value: 'pending', label: 'در انتظار پرداخت', tone: 'warning' },
  { value: 'paid', label: 'پرداخت شده', tone: 'success' },
  { value: 'failed', label: 'ناموفق', tone: 'danger' },
  { value: 'refunded', label: 'بازگشت وجه', tone: 'info' },
] as const;

export const SHIPPING_METHODS = [
  { id: 'express_tehran', name: 'ارسال اکسپرس تهران', description: 'تحویل ۳ تا ۵ ساعته در تهران', price: 99000, eta: '۳ تا ۵ ساعت' },
  { id: 'post', name: 'پست پیشتاز', description: 'ارسال به سراسر کشور', price: 79000, eta: '۲ تا ۴ روز کاری' },
  { id: 'tipax', name: 'تیپاکس', description: 'ارسال سریع به شهرستان‌ها', price: 129000, eta: '۱ تا ۳ روز کاری' },
  { id: 'pickup', name: 'تحویل حضوری', description: 'دریافت از فروشگاه موبی‌تل', price: 0, eta: 'هماهنگی تلفنی' },
] as const;

export const PROVINCES = [
  'تهران','البرز','اصفهان','فارس','خراسان رضوی','آذربایجان شرقی','آذربایجان غربی','گیلان','مازندران','کرمان','خوزستان','قم','یزد','کرمانشاه','سیستان و بلوچستان','هرمزگان','گلستان','همدان','مرکزی','قزوین','زنجان','اردبیل','کردستان','لرستان','بوشهر','چهارمحال و بختیاری','کهگیلویه و بویراحمد','ایلام','سمنان','خراسان شمالی','خراسان جنوبی'
] as const;
