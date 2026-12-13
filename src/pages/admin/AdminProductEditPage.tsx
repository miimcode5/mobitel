import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowRight, Plus, Trash2, Save, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Brand, Category, Product, ProductImage, ProductVariant, ProductSpecification } from '@/types';
import { slugify } from '@/lib/format';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

type VRow = Partial<ProductVariant> & { _key: string };
type SRow = Partial<ProductSpecification> & { _key: string };
type IRow = Partial<ProductImage> & { _key: string; file?: File | null };

function key() { return Math.random().toString(36).slice(2, 10); }

export function AdminProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [nameFa, setNameFa] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState<number | ''>('');
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [sku, setSku] = useState('');
  const [warranty, setWarranty] = useState('۱۸ ماه گارانتی شرکتی');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewFlag, setIsNewFlag] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);

  const [images, setImages] = useState<IRow[]>([]);
  const [variants, setVariants] = useState<VRow[]>([]);
  const [specs, setSpecs] = useState<SRow[]>([]);

  useEffect(() => {
    (async () => {
      const [b, c] = await Promise.all([
        supabase.from('brands').select('*').order('sort_order'),
        supabase.from('categories').select('*').order('sort_order'),
      ]);
      setBrands((b.data as Brand[]) || []);
      setCategories((c.data as Category[]) || []);
    })();
  }, []);

  useEffect(() => {
    if (isNew || !id) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*, images:product_images(*), variants:product_variants(*), specifications:product_specifications(*)')
        .eq('id', id)
        .maybeSingle();
      if (error || !data) {
        toast.error('محصول پیدا نشد.');
        navigate('/admin/products');
        return;
      }
      const p = data as Product;
      setNameFa(p.name_fa); setName(p.name); setSlug(p.slug);
      setBrandId(p.brand_id || ''); setCategoryId(p.category_id || '');
      setShortDescription(p.short_description || ''); setDescription(p.description || '');
      setBasePrice(p.base_price); setSalePrice(p.sale_price ?? '');
      setSku(p.sku || ''); setWarranty(p.warranty || '');
      setIsActive(p.is_active); setIsFeatured(p.is_featured); setIsNewFlag(p.is_new); setIsBestseller(p.is_bestseller);
      setImages((p.images || []).map(i => ({ ...i, _key: key() })));
      setVariants((p.variants || []).map(v => ({ ...v, _key: key() })));
      setSpecs((p.specifications || []).map(s => ({ ...s, _key: key() })));
      setLoading(false);
    })();
  }, [id, isNew, navigate]);

  const addVariant = () => setVariants(v => [...v, { _key: key(), color: '', color_hex: '#000000', ram: '', storage: '', price: Number(basePrice || 0), sale_price: null, stock: 0, sku: '', is_active: true }]);
  const addSpec = () => setSpecs(s => [...s, { _key: key(), label: '', value: '', sort_order: s.length }]);
  const addImageByUrl = () => setImages(imgs => [...imgs, { _key: key(), url: '', alt: nameFa, sort_order: imgs.length, is_primary: imgs.length === 0 }]);

  const uploadImage = async (file: File, productId: string): Promise<string> => {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  };

  const save = async () => {
    if (!nameFa.trim() || !name.trim() || !basePrice) { toast.error('نام، نام انگلیسی و قیمت پایه الزامی است.'); return; }
    const finalSlug = slug.trim() || slugify(name);
    if (!finalSlug) { toast.error('اسلاگ معتبر نیست.'); return; }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        name_fa: nameFa.trim(),
        slug: finalSlug,
        brand_id: brandId || null,
        category_id: categoryId || null,
        description: description.trim() || null,
        short_description: shortDescription.trim() || null,
        base_price: Number(basePrice),
        sale_price: salePrice === '' ? null : Number(salePrice),
        sku: sku.trim() || null,
        warranty: warranty.trim() || null,
        is_active: isActive,
        is_featured: isFeatured,
        is_new: isNewFlag,
        is_bestseller: isBestseller,
      };

      let productId = id as string;
      if (isNew) {
        const { data, error } = await supabase.from('products').insert(payload).select('id').single();
        if (error) throw error;
        productId = (data as any).id;
      } else {
        const { error } = await supabase.from('products').update(payload).eq('id', productId);
        if (error) throw error;
      }

      // Images: simplest approach - delete and reinsert
      const uploaded: { url: string; alt: string | null; sort_order: number; is_primary: boolean }[] = [];
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        let url = img.url?.trim() || '';
        if (img.file) {
          url = await uploadImage(img.file, productId);
        }
        if (!url) continue;
        uploaded.push({ url, alt: img.alt || nameFa, sort_order: i, is_primary: !!img.is_primary });
      }
      if (uploaded.length > 0 && !uploaded.some(u => u.is_primary)) uploaded[0].is_primary = true;
      await supabase.from('product_images').delete().eq('product_id', productId);
      if (uploaded.length > 0) {
        const { error } = await supabase.from('product_images').insert(uploaded.map(u => ({ ...u, product_id: productId })));
        if (error) throw error;
      }

      // Variants
      await supabase.from('product_variants').delete().eq('product_id', productId);
      const variantRows = variants
        .filter(v => (v.price !== undefined && v.price !== null && String(v.price) !== '') || v.sku)
        .map(v => ({
          product_id: productId,
          color: v.color?.trim() || null,
          color_hex: v.color_hex || null,
          ram: v.ram?.trim() || null,
          storage: v.storage?.trim() || null,
          price: Number(v.price || basePrice || 0),
          sale_price: v.sale_price === null || v.sale_price === undefined ? null : Number(v.sale_price),
          stock: Number(v.stock || 0),
          sku: v.sku?.trim() || null,
          is_active: v.is_active !== false,
        }));
      if (variantRows.length > 0) {
        const { error } = await supabase.from('product_variants').insert(variantRows);
        if (error) throw error;
      }

      // Specs
      await supabase.from('product_specifications').delete().eq('product_id', productId);
      const specRows = specs.filter(s => s.label?.trim() && s.value?.trim()).map((s, i) => ({
        product_id: productId,
        label: s.label!.trim(),
        value: s.value!.trim(),
        sort_order: i,
      }));
      if (specRows.length > 0) {
        const { error } = await supabase.from('product_specifications').insert(specRows);
        if (error) throw error;
      }

      toast.success(isNew ? 'محصول ایجاد شد.' : 'محصول به‌روزرسانی شد.');
      navigate('/admin/products');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-[#858991]">در حال بارگذاری...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <button onClick={() => navigate('/admin/products')} className="inline-flex items-center gap-2 text-sm text-[#6B6E75] hover:text-[#101114] mb-3">
            <ArrowRight size={16} /> بازگشت به محصولات
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101114]">{isNew ? 'افزودن محصول جدید' : 'ویرایش محصول'}</h1>
        </div>
        <button onClick={save} disabled={saving} className="btn btn-primary">
          <Save size={16} /> {saving ? 'در حال ذخیره...' : 'ذخیره محصول'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
            <h2 className="font-bold text-[#101114]">اطلاعات اصلی</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="field-label">نام فارسی *</label>
                <input className="field-input" value={nameFa} onChange={(e) => { setNameFa(e.target.value); if (isNew && !slug) setSlug(slugify(name || e.target.value)); }} />
              </div>
              <div>
                <label className="field-label">نام انگلیسی *</label>
                <input className="field-input" value={name} onChange={(e) => { setName(e.target.value); if (isNew) setSlug(slugify(e.target.value)); }} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="field-label">اسلاگ (URL)</label>
                <input className="field-input" value={slug} onChange={(e) => setSlug(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="field-label">SKU</label>
                <input className="field-input" value={sku} onChange={(e) => setSku(e.target.value)} dir="ltr" style={{ textAlign: 'right' }} />
              </div>
            </div>
            <div>
              <label className="field-label">توضیح کوتاه</label>
              <input className="field-input" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
            </div>
            <div>
              <label className="field-label">توضیحات کامل</label>
              <textarea className="field-input min-h-[160px]" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-bold text-[#101114]">تصاویر محصول</h2>
              <div className="flex gap-2">
                <label className="btn btn-outline btn-sm cursor-pointer">
                  <Upload size={15} /> آپلود
                  <input type="file" accept="image/*" className="hidden" multiple onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    setImages(prev => [...prev, ...files.map((f, i) => ({ _key: key(), url: '', alt: nameFa, sort_order: prev.length + i, is_primary: prev.length === 0 && i === 0, file: f }))]);
                    e.target.value = '';
                  }} />
                </label>
                <button onClick={addImageByUrl} className="btn btn-dark btn-sm"><Plus size={15} /> افزودن URL</button>
              </div>
            </div>
            <div className="space-y-4">
              {images.length === 0 && <p className="text-sm text-[#858991]">تصویری اضافه نشده است.</p>}
              {images.map((img, idx) => (
                <div key={img._key} className="flex gap-4 items-start p-4 border border-[#ECECEE] rounded-xl">
                  <div className="w-20 h-20 bg-[#F6F7F9] rounded-lg overflow-hidden shrink-0 flex items-center justify-center text-xs text-[#9A9DA3]">
                    {img.file ? <span className="p-2 text-center break-all">{img.file.name.slice(0, 20)}</span> : img.url ? <img src={img.url} alt="" className="w-full h-full object-cover" /> : 'پیش‌نمایش'}
                  </div>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs text-[#6B6E75] mb-1 block">URL تصویر (یا فایل آپلود کنید)</label>
                      <input className="field-input !h-10" value={img.url || ''} onChange={(e) => setImages(prev => prev.map(x => x._key === img._key ? { ...x, url: e.target.value, file: null } : x))} dir="ltr" style={{ textAlign: 'right' }} placeholder="https://..." />
                    </div>
                    <div>
                      <label className="text-xs text-[#6B6E75] mb-1 block">متن جایگزین</label>
                      <input className="field-input !h-10" value={img.alt || ''} onChange={(e) => setImages(prev => prev.map(x => x._key === img._key ? { ...x, alt: e.target.value } : x))} />
                    </div>
                    <div className="flex items-end gap-3">
                      <label className="inline-flex items-center gap-2 text-sm text-[#3E4045] pb-2">
                        <input type="radio" name="primaryImage" checked={!!img.is_primary} onChange={() => setImages(prev => prev.map(x => ({ ...x, is_primary: x._key === img._key })))} className="accent-[#FF702E]" />
                        تصویر اصلی
                      </label>
                      <button onClick={() => setImages(prev => prev.filter(x => x._key !== img._key))} className="mr-auto w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#858991] hover:text-[#D13A3A]"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-bold text-[#101114]">تنوع محصول (Variants)</h2>
                <p className="text-xs text-[#858991] mt-1">رنگ، رم، حافظه، قیمت و موجودی هر ترکیب.</p>
              </div>
              <button onClick={addVariant} className="btn btn-dark btn-sm"><Plus size={15} /> افزودن</button>
            </div>
            <div className="space-y-4">
              {variants.length === 0 && <p className="text-sm text-[#858991]">تنوعی ثبت نشده. برای محصولات بدون تنوع، موجودی را از طریق محصول ساده مدیریت کنید.</p>}
              {variants.map((v) => (
                <div key={v._key} className="p-4 border border-[#ECECEE] rounded-xl">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">رنگ</label><input className="field-input !h-10" value={v.color || ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, color: e.target.value } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">کد رنگ</label><input className="field-input !h-10" value={v.color_hex || ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, color_hex: e.target.value } : x))} dir="ltr" /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">رم</label><input className="field-input !h-10" value={v.ram || ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, ram: e.target.value } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">حافظه</label><input className="field-input !h-10" value={v.storage || ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, storage: e.target.value } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">قیمت (تومان)</label><input type="number" className="field-input !h-10" value={v.price as any} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, price: e.target.value === '' ? '' as any : Number(e.target.value) } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">قیمت ویژه</label><input type="number" className="field-input !h-10" value={v.sale_price as any ?? ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, sale_price: e.target.value === '' ? null : Number(e.target.value) } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">موجودی</label><input type="number" className="field-input !h-10" value={v.stock as any} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, stock: Number(e.target.value || 0) } : x))} /></div>
                    <div><label className="text-xs text-[#6B6E75] mb-1 block">SKU</label><input className="field-input !h-10" value={v.sku || ''} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, sku: e.target.value } : x))} dir="ltr" /></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-sm text-[#3E4045]">
                      <input type="checkbox" checked={v.is_active !== false} onChange={(e) => setVariants(prev => prev.map(x => x._key === v._key ? { ...x, is_active: e.target.checked } : x))} className="accent-[#FF702E]" />
                      فعال
                    </label>
                    <button onClick={() => setVariants(prev => prev.filter(x => x._key !== v._key))} className="text-sm text-[#D13A3A] hover:underline">حذف</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-bold text-[#101114]">مشخصات فنی</h2>
              <button onClick={addSpec} className="btn btn-dark btn-sm"><Plus size={15} /> افزودن</button>
            </div>
            <div className="space-y-3">
              {specs.length === 0 && <p className="text-sm text-[#858991]">مشخصاتی ثبت نشده.</p>}
              {specs.map((s) => (
                <div key={s._key} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="text-xs text-[#6B6E75] mb-1 block">عنوان</label>
                    <input className="field-input !h-10" value={s.label || ''} onChange={(e) => setSpecs(prev => prev.map(x => x._key === s._key ? { ...x, label: e.target.value } : x))} placeholder="مثلاً صفحه‌نمایش" />
                  </div>
                  <div className="sm:col-span-7">
                    <label className="text-xs text-[#6B6E75] mb-1 block">مقدار</label>
                    <input className="field-input !h-10" value={s.value || ''} onChange={(e) => setSpecs(prev => prev.map(x => x._key === s._key ? { ...x, value: e.target.value } : x))} placeholder="مثلاً 6.7 اینچ AMOLED" />
                  </div>
                  <div className="sm:col-span-1">
                    <button onClick={() => setSpecs(prev => prev.filter(x => x._key !== s._key))} className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-[#FDECEC] text-[#858991] hover:text-[#D13A3A]"><Trash2 size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
            <h2 className="font-bold text-[#101114]">سازمان‌دهی</h2>
            <div>
              <label className="field-label">برند</label>
              <select className="field-input" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                <option value="">انتخاب برند</option>
                {brands.map(b => <option key={b.id} value={b.id}>{b.name_fa || b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">دسته‌بندی</label>
              <select className="field-input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">انتخاب دسته‌بندی</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name_fa}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">گارانتی</label>
              <input className="field-input" value={warranty} onChange={(e) => setWarranty(e.target.value)} />
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-5">
            <h2 className="font-bold text-[#101114]">قیمت‌گذاری</h2>
            <div>
              <label className="field-label">قیمت پایه (تومان) *</label>
              <input type="number" className="field-input" value={basePrice} onChange={(e) => setBasePrice(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
            <div>
              <label className="field-label">قیمت ویژه (تومان)</label>
              <input type="number" className="field-input" value={salePrice} onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))} />
              <p className="field-hint">خالی بگذارید اگر تخفیف ندارد.</p>
            </div>
          </div>

          <div className="bg-white border border-[#E7E8EC] rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-[#101114]">وضعیت نمایش</h2>
            {[
              { label: 'فعال (نمایش در فروشگاه)', value: isActive, set: setIsActive },
              { label: 'محصول ویژه', value: isFeatured, set: setIsFeatured },
              { label: 'جدید', value: isNewFlag, set: setIsNewFlag },
              { label: 'پرفروش', value: isBestseller, set: setIsBestseller },
            ].map((f) => (
              <label key={f.label} className="flex items-center gap-3 text-sm text-[#3E4045] cursor-pointer">
                <input type="checkbox" checked={f.value} onChange={(e) => f.set(e.target.checked)} className="accent-[#FF702E] w-4 h-4" />
                {f.label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
