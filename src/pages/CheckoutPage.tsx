import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Truck, CreditCard, MapPin, ShieldCheck, ChevronLeft } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatToman, toFaDigits } from '@/lib/format';
import { SHIPPING_METHODS, PROVINCES } from '@/lib/constants';
import { getErrorMessage } from '@/lib/utils';
import type { Address } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Step = 1 | 2 | 3;

export function CheckoutPage() {
  const { items, total, subtotal, discountTotal, refresh } = useCart();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  const [shippingMethod, setShippingMethod] = useState<string>(SHIPPING_METHODS[1].id);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_amount: number } | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (profile) {
      setRecipientName((v) => v || profile.full_name || '');
      setPhone((v) => v || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });
      const list = (data as Address[]) || [];
      setAddresses(list);
      const def = list.find(a => a.is_default) || list[0];
      if (def) {
        setSelectedAddressId(def.id);
        applyAddress(def);
      }
    })();
  }, [user]);

  const applyAddress = (a: Address) => {
    setRecipientName(a.recipient_name);
    setPhone(a.phone);
    setProvince(a.province);
    setCity(a.city);
    setAddressLine(a.address_line);
    setPostalCode(a.postal_code || '');
  };

  const selectedShipping = SHIPPING_METHODS.find(m => m.id === shippingMethod) || SHIPPING_METHODS[1];
  const shippingCost = selectedShipping.price;
  const couponDiscount = appliedCoupon?.discount_amount || 0;
  const grandTotal = Math.max(0, total - couponDiscount + shippingCost);

  const canGoStep2 = recipientName.trim() && phone.trim() && province.trim() && city.trim() && addressLine.trim().length >= 10;
  const canGoStep3 = !!shippingMethod && !!paymentMethod;

  const validateCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponChecking(true);
    setCouponError(null);
    try {
      const { data, error } = await supabase.rpc('validate_coupon', {
        p_code: couponCode.trim(),
        p_subtotal: total,
      });
      if (error) throw error;
      const result = data as any;
      if (result?.valid) {
        setAppliedCoupon({ code: result.code, discount_amount: Number(result.discount_amount || 0) });
        toast.success('کد تخفیف با موفقیت اعمال شد.');
      } else {
        setAppliedCoupon(null);
        setCouponError(result?.reason || 'کد تخفیف معتبر نیست.');
      }
    } catch (err) {
      setCouponError(getErrorMessage(err));
    } finally {
      setCouponChecking(false);
    }
  };

  const saveAddress = async () => {
    if (!user) return;
    if (!canGoStep2) {
      toast.error('لطفاً اطلاعات آدرس را کامل وارد کنید.');
      return;
    }
    setSavingAddress(true);
    try {
      const payload = {
        user_id: user.id,
        title: 'آدرس من',
        recipient_name: recipientName.trim(),
        phone: phone.trim(),
        province: province.trim(),
        city: city.trim(),
        address_line: addressLine.trim(),
        postal_code: postalCode.trim() || null,
        is_default: addresses.length === 0,
      };
      const { data, error } = await supabase.from('addresses').insert(payload).select('*').single();
      if (error) throw error;
      const a = data as Address;
      setAddresses((prev) => [a, ...prev]);
      setSelectedAddressId(a.id);
      toast.success('آدرس ذخیره شد.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingAddress(false);
    }
  };

  const placeOrder = async () => {
    if (!user) {
      toast.error('لطفاً وارد حساب کاربری شوید.');
      return;
    }
    if (items.length === 0) {
      toast.error('سبد خرید شما خالی است.');
      return;
    }
    if (!canGoStep2) {
      setStep(1);
      toast.error('اطلاعات ارسال را کامل کنید.');
      return;
    }
    setPlacing(true);
    try {
      const { data, error } = await supabase.rpc('place_order', {
        p_payload: {
          recipient_name: recipientName.trim(),
          phone: phone.trim(),
          province: province.trim(),
          city: city.trim(),
          address_line: addressLine.trim(),
          postal_code: postalCode.trim() || null,
          notes: notes.trim() || null,
          shipping_method: shippingMethod,
          payment_method: paymentMethod,
          coupon_code: appliedCoupon?.code || null,
        },
      });
      if (error) throw error;
      const result = data as any;
      await refresh();
      toast.success('سفارش شما با موفقیت ثبت شد.');
      navigate(`/order-confirmation/${result.order_number}`, { replace: true });
    } catch (err: any) {
      const msg = getErrorMessage(err);
      if (msg.includes('CART_EMPTY')) toast.error('سبد خرید شما خالی است.');
      else if (msg.includes('INSUFFICIENT_STOCK')) toast.error('موجودی برخی کالاها کافی نیست. سبد خرید را بررسی کنید.');
      else if (msg.includes('VARIANT_UNAVAILABLE') || msg.includes('PRODUCT_UNAVAILABLE')) toast.error('برخی محصولات انتخاب‌شده در دسترس نیستند.');
      else if (msg.includes('INVALID_COUPON')) toast.error(msg.split(':').slice(1).join(':') || 'کد تخفیف معتبر نیست.');
      else if (msg.includes('AUTH_REQUIRED')) toast.error('لطفاً دوباره وارد حساب کاربری شوید.');
      else toast.error(msg);
      refresh();
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-shell py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[#101114] mb-3">سبد خرید شما خالی است</h1>
        <p className="text-[#6B6E75] mb-8">برای ثبت سفارش ابتدا محصولی به سبد خرید اضافه کنید.</p>
        <Link to="/shop" className="btn btn-primary">مشاهده محصولات</Link>
      </div>
    );
  }

  const steps = [
    { n: 1, label: 'اطلاعات ارسال' },
    { n: 2, label: 'ارسال و پرداخت' },
    { n: 3, label: 'بررسی و ثبت' },
  ];

  return (
    <div className="bg-[#FAFAF8] min-h-[60vh]">
      <div className="bg-white border-b border-[#ECECEE]">
        <div className="container-shell py-10">
          <p className="text-xs text-[#858991] mb-3"><Link to="/" className="hover:text-[#101114]">خانه</Link> / <span className="text-[#101114]">تسویه حساب</span></p>
          <h1 className="text-3xl font-extrabold text-[#101114]">تسویه حساب</h1>
        </div>
      </div>

      <div className="container-shell py-10">
        {/* Steps */}
        <div className="flex items-center gap-3 mb-10 overflow-x-auto pb-2">
          {steps.map((s, i) => (
            <div key={s.n} className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => { if (s.n < step) setStep(s.n as Step); }}
                className={cn('flex items-center gap-3', s.n < step ? 'cursor-pointer' : 'cursor-default')}
              >
                <span className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border transition-colors',
                  step === s.n ? 'bg-[#FF702E] text-white border-[#FF702E]' :
                  step > s.n ? 'bg-[#101114] text-white border-[#101114]' :
                  'bg-white text-[#858991] border-[#D9DADF]'
                )}>
                  {step > s.n ? <Check size={16} /> : toFaDigits(s.n)}
                </span>
                <span className={cn('text-sm font-semibold whitespace-nowrap', step === s.n ? 'text-[#101114]' : 'text-[#858991]')}>{s.label}</span>
              </button>
              {i < steps.length - 1 && <span className="w-10 sm:w-20 h-px bg-[#DCDDDF] shrink-0" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            {step === 1 && (
              <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sm:p-8">
                <h2 className="text-xl font-extrabold text-[#101114] mb-6 flex items-center gap-3">
                  <MapPin size={20} className="text-[#FF702E]" />
                  اطلاعات گیرنده و آدرس
                </h2>

                {addresses.length > 0 && (
                  <div className="mb-8">
                    <p className="text-sm font-semibold text-[#101114] mb-3">آدرس‌های ذخیره‌شده</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addresses.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => { setSelectedAddressId(a.id); applyAddress(a); }}
                          className={cn(
                            'text-right p-4 rounded-xl border transition-all',
                            selectedAddressId === a.id ? 'border-[#FF702E] bg-[#FFF8F5]' : 'border-[#E2E3E6] hover:border-[#BFC1C6]'
                          )}
                        >
                          <p className="text-sm font-bold text-[#101114] mb-1">{a.title}</p>
                          <p className="text-xs text-[#6B6E75] leading-6">{a.province}، {a.city}، {a.address_line}</p>
                          <p className="text-xs text-[#858991] mt-2" dir="ltr" style={{ textAlign: 'right' }}>{a.phone}</p>
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-[#ECECEE] mt-6 pt-6" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="field-label">نام و نام خانوادگی گیرنده *</label>
                    <input className="field-input" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="مثال: علی محمدی" />
                  </div>
                  <div>
                    <label className="field-label">شماره موبایل *</label>
                    <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="۰۹۱۲۳۴۵۶۷۸۹" dir="ltr" style={{ textAlign: 'right' }} />
                  </div>
                  <div>
                    <label className="field-label">استان *</label>
                    <select className="field-input" value={province} onChange={(e) => setProvince(e.target.value)}>
                      <option value="">انتخاب استان</option>
                      {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">شهر *</label>
                    <input className="field-input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="نام شهر" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label">آدرس دقیق *</label>
                    <textarea className="field-input" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="خیابان، کوچه، پلاک، واحد..." />
                  </div>
                  <div>
                    <label className="field-label">کد پستی (اختیاری)</label>
                    <input className="field-input" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="۱۰ رقمی" dir="ltr" style={{ textAlign: 'right' }} />
                  </div>
                  <div>
                    <label className="field-label">یادداشت سفارش (اختیاری)</label>
                    <input className="field-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="توضیحی برای ارسال..." />
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      if (!canGoStep2) { toast.error('لطفاً فیلدهای ضروری را کامل کنید.'); return; }
                      setStep(2);
                    }}
                    className="btn btn-primary"
                  >
                    ادامه
                    <ArrowLeft size={16} />
                  </button>
                  <button onClick={saveAddress} disabled={savingAddress} className="btn btn-outline">
                    {savingAddress ? 'در حال ذخیره...' : 'ذخیره این آدرس'}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold text-[#101114] mb-6 flex items-center gap-3">
                    <Truck size={20} className="text-[#FF702E]" />
                    روش ارسال
                  </h2>
                  <div className="space-y-3">
                    {SHIPPING_METHODS.map((m) => (
                      <label
                        key={m.id}
                        className={cn(
                          'flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all',
                          shippingMethod === m.id ? 'border-[#FF702E] bg-[#FFF8F5]' : 'border-[#E2E3E6] hover:border-[#BFC1C6]'
                        )}
                      >
                        <input type="radio" name="shipping" checked={shippingMethod === m.id} onChange={() => setShippingMethod(m.id)} className="mt-1 accent-[#FF702E]" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <p className="text-sm font-bold text-[#101114]">{m.name}</p>
                            <p className="text-sm font-bold text-[#101114]">{m.price === 0 ? 'رایگان' : formatToman(m.price)}</p>
                          </div>
                          <p className="text-xs text-[#6B6E75] mt-1">{m.description} — {m.eta}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold text-[#101114] mb-6 flex items-center gap-3">
                    <CreditCard size={20} className="text-[#FF702E]" />
                    روش پرداخت
                  </h2>
                  <div className="space-y-3">
                    <label className={cn('flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all', paymentMethod === 'online' ? 'border-[#FF702E] bg-[#FFF8F5]' : 'border-[#E2E3E6] hover:border-[#BFC1C6]')}>
                      <input type="radio" name="payment" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} className="mt-1 accent-[#FF702E]" />
                      <div>
                        <p className="text-sm font-bold text-[#101114]">پرداخت آنلاین (درگاه بانکی)</p>
                        <p className="text-xs text-[#6B6E75] mt-1">اتصال به درگاه پرداخت امن. پس از پیکربندی درگاه، پرداخت آنلاین فعال می‌شود.</p>
                      </div>
                    </label>
                    <label className={cn('flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all', paymentMethod === 'cod' ? 'border-[#FF702E] bg-[#FFF8F5]' : 'border-[#E2E3E6] hover:border-[#BFC1C6]')}>
                      <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="mt-1 accent-[#FF702E]" />
                      <div>
                        <p className="text-sm font-bold text-[#101114]">پرداخت در محل (تهران)</p>
                        <p className="text-xs text-[#6B6E75] mt-1">برای سفارش‌های ارسال اکسپرس تهران امکان‌پذیر است.</p>
                      </div>
                    </label>
                  </div>
                  {paymentMethod === 'online' && (
                    <div className="mt-5 p-4 rounded-xl bg-[#F6F7F9] text-xs text-[#5F626A] leading-7">
                      <span className="font-bold text-[#101114]">نکته:</span> در این نسخه، ثبت سفارش انجام می‌شود و وضعیت پرداخت «در انتظار پرداخت» ثبت خواهد شد. اتصال به درگاه زرین‌پال/زیبال از طریق تنظیمات محیطی قابل فعال‌سازی است.
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button onClick={() => setStep(1)} className="btn btn-outline">بازگشت</button>
                  <button onClick={() => setStep(3)} className="btn btn-primary">
                    ادامه به بررسی نهایی
                    <ArrowLeft size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sm:p-8">
                <h2 className="text-xl font-extrabold text-[#101114] mb-6">بررسی نهایی سفارش</h2>

                <div className="space-y-6">
                  <div className="p-5 bg-[#FAFAFA] rounded-xl border border-[#EFEFF1]">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-bold text-[#101114]">آدرس ارسال</p>
                      <button onClick={() => setStep(1)} className="text-xs text-[#FF702E] font-semibold">ویرایش</button>
                    </div>
                    <p className="text-sm text-[#3E4045]">{recipientName} — <span dir="ltr">{phone}</span></p>
                    <p className="text-sm text-[#6B6E75] mt-1 leading-7">{province}، {city}، {addressLine}</p>
                    {postalCode && <p className="text-xs text-[#858991] mt-1">کد پستی: {postalCode}</p>}
                  </div>

                  <div className="p-5 bg-[#FAFAFA] rounded-xl border border-[#EFEFF1]">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-bold text-[#101114]">روش ارسال و پرداخت</p>
                      <button onClick={() => setStep(2)} className="text-xs text-[#FF702E] font-semibold">ویرایش</button>
                    </div>
                    <p className="text-sm text-[#3E4045]">{selectedShipping.name} — {selectedShipping.price === 0 ? 'رایگان' : formatToman(selectedShipping.price)}</p>
                    <p className="text-sm text-[#6B6E75] mt-1">{paymentMethod === 'online' ? 'پرداخت آنلاین' : 'پرداخت در محل'}</p>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#101114] mb-3">اقلام سفارش</p>
                    <div className="divide-y divide-[#ECECEE] border border-[#ECECEE] rounded-xl overflow-hidden">
                      {items.map((item) => {
                        const p = item.product!;
                        const v = item.variant as any;
                        const unit = Number(v?.sale_price ?? v?.price ?? p.sale_price ?? p.base_price);
                        const label = [v?.color, v?.ram, v?.storage].filter(Boolean).join(' / ');
                        return (
                          <div key={item.id} className="flex items-center gap-4 p-4 bg-white">
                            <img src={p.images?.find((i: any) => i.is_primary)?.url || p.images?.[0]?.url} alt="" className="w-16 h-16 rounded-lg object-cover bg-[#F6F7F9]" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-[#101114] truncate">{p.name_fa}</p>
                              {label && <p className="text-[11px] text-[#858991] mt-0.5">{label}</p>}
                              <p className="text-xs text-[#6B6E75] mt-1">{toFaDigits(item.quantity)} عدد</p>
                            </div>
                            <p className="text-sm font-bold text-[#101114] whitespace-nowrap">{formatToman(unit * item.quantity)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-3">
                  <button onClick={() => setStep(2)} className="btn btn-outline">بازگشت</button>
                  <button onClick={placeOrder} disabled={placing} className="btn btn-primary min-w-[200px]">
                    {placing ? 'در حال ثبت سفارش...' : 'ثبت نهایی سفارش'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4">
            <div className="bg-white border border-[#ECECEE] rounded-2xl p-6 sticky top-[100px]">
              <h2 className="text-lg font-extrabold text-[#101114] mb-6">خلاصه پرداخت</h2>

              <div className="space-y-4 text-sm mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-[#6B6E75]">جمع کالاها ({toFaDigits(items.length)} قلم)</span>
                  <span className="font-semibold text-[#101114]">{formatToman(subtotal)}</span>
                </div>
                {discountTotal > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6E75]">تخفیف محصولات</span>
                    <span className="font-semibold text-[#1A7F52]">− {formatToman(discountTotal)}</span>
                  </div>
                )}
                {appliedCoupon && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6E75]">کد تخفیف ({appliedCoupon.code})</span>
                    <span className="font-semibold text-[#1A7F52]">− {formatToman(appliedCoupon.discount_amount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#6B6E75]">هزینه ارسال</span>
                  <span className="font-semibold text-[#101114]">{shippingCost === 0 ? 'رایگان' : formatToman(shippingCost)}</span>
                </div>
                <div className="border-t border-[#ECECEE] pt-4 flex items-center justify-between">
                  <span className="font-bold text-[#101114]">مبلغ نهایی</span>
                  <span className="text-xl font-black text-[#101114]">{formatToman(grandTotal)}</span>
                </div>
              </div>

              {/* Coupon */}
              <div className="border-t border-[#ECECEE] pt-5">
                <label className="text-sm font-semibold text-[#101114] block mb-2">کد تخفیف</label>
                <div className="flex gap-2">
                  <input
                    value={couponCode}
                    onChange={(e) => { setCouponCode(e.target.value); setCouponError(null); }}
                    className="field-input flex-1"
                    placeholder="مثال: MOBITEL10"
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                  />
                  <button onClick={validateCoupon} disabled={couponChecking} className="btn btn-dark !px-4 shrink-0">
                    {couponChecking ? '...' : 'اعمال'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-[#D13A3A] mt-2">{couponError}</p>}
                {appliedCoupon && <p className="text-xs text-[#1A7F52] mt-2 flex items-center gap-1"><Check size={13} /> کد تخفیف اعمال شد.</p>}
              </div>

              <div className="mt-6 pt-5 border-t border-[#ECECEE] space-y-3">
                <div className="flex items-center gap-3 text-xs text-[#6B6E75]">
                  <ShieldCheck size={16} className="text-[#FF702E] shrink-0" />
                  <span>پرداخت امن و اطلاعات محفوظ</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#6B6E75]">
                  <Truck size={16} className="text-[#FF702E] shrink-0" />
                  <span>ارسال سریع با بسته‌بندی ایمن</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
