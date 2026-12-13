import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types';
import { ProductCard } from '@/components/product/ProductCard';

export function FavoritesPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user) { setProducts([]); setLoading(false); return; }
      setLoading(true);
      try {
        const { data: favs } = await supabase
          .from('favorites')
          .select('product_id, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        const ids = (favs || []).map((f: any) => f.product_id);
        if (ids.length === 0) { if (alive) setProducts([]); return; }
        const { data } = await supabase
          .from('products')
          .select('*, brand:brands(*), images:product_images(*), variants:product_variants(*)')
          .in('id', ids);
        if (!alive) return;
        // preserve order
        const map = new Map((data as Product[] || []).map(p => [p.id, p]));
        setProducts(ids.map((id: string) => map.get(id)).filter(Boolean) as Product[]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user?.id]);

  return (
    <div className="bg-white min-h-[60vh]">
      <div className="bg-[#F6F7F9] border-b border-[#ECECEE]">
        <div className="container-shell py-10 sm:py-14">
          <p className="text-xs text-[#858991] mb-3"><Link to="/" className="hover:text-[#101114]">خانه</Link> / <span className="text-[#101114]">علاقه‌مندی‌ها</span></p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101114] mb-2">علاقه‌مندی‌ها</h1>
          <p className="text-sm text-[#6B6E75]">محصولاتی که ذخیره کرده‌اید.</p>
        </div>
      </div>

      <div className="container-shell py-10">
        {!user ? (
          <div className="py-20 text-center border border-dashed border-[#DCDDDF] rounded-2xl bg-[#FAFAFA]">
            <div className="w-16 h-16 rounded-full bg-[#F0F1F3] flex items-center justify-center mx-auto mb-5 text-[#858991]">
              <Heart size={26} />
            </div>
            <h2 className="text-lg font-bold text-[#101114] mb-2">برای مشاهده علاقه‌مندی‌ها وارد شوید</h2>
            <p className="text-sm text-[#6B6E75] mb-6">با ورود به حساب، محصولات مورد علاقه خود را ذخیره کنید.</p>
            <Link to="/login?next=/favorites" className="btn btn-primary">ورود به حساب</Link>
          </div>
        ) : loading ? (
          <div className="product-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-[#EBECEF] overflow-hidden bg-white">
                <div className="aspect-[4/5] skeleton" />
                <div className="p-4 space-y-3"><div className="h-3 w-16 skeleton" /><div className="h-4 w-full skeleton" /><div className="h-6 w-28 skeleton mt-4" /></div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-[#DCDDDF] rounded-2xl bg-[#FAFAFA]">
            <div className="w-16 h-16 rounded-full bg-[#F0F1F3] flex items-center justify-center mx-auto mb-5 text-[#858991]">
              <Heart size={26} />
            </div>
            <h2 className="text-lg font-bold text-[#101114] mb-2">لیست علاقه‌مندی‌های شما خالی است</h2>
            <p className="text-sm text-[#6B6E75] mb-6">محصولات مورد علاقه خود را با کلیک روی آیکون قلب ذخیره کنید.</p>
            <Link to="/shop" className="btn btn-primary">مشاهده محصولات</Link>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
