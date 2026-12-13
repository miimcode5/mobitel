import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, ArrowUpLeft } from 'lucide-react';
import type { Product } from '@/types';
import { formatToman, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useCart } from '@/contexts/CartContext';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export function ProductCard({ product, className }: ProductCardProps) {
  const { isFavorite, toggle } = useFavorites();
  const { addItem } = useCart();

  const primaryImage =
    product.images?.find((i) => i.is_primary)?.url ||
    product.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&q=70&auto=format&fit=crop';

  const activeVariants = (product.variants || []).filter((v) => v.is_active);
  const defaultVariant = activeVariants.find((v) => v.stock > 0) || activeVariants[0] || null;
  const hasVariants = activeVariants.length > 0;

  const displayPrice = defaultVariant
    ? Number(defaultVariant.sale_price ?? defaultVariant.price)
    : Number(product.sale_price ?? product.base_price);
  const originalPrice = defaultVariant
    ? Number(defaultVariant.price)
    : Number(product.base_price);
  const hasDiscount = displayPrice < originalPrice;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100) : 0;

  const inStock = hasVariants
    ? activeVariants.some((v) => v.stock > 0)
    : true;

  const fav = isFavorite(product.id);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (hasVariants && !defaultVariant) return;
    if (hasVariants && defaultVariant && defaultVariant.stock <= 0) return;
    await addItem(product, defaultVariant, 1);
  };

  return (
    <article className={cn('group relative flex flex-col bg-white rounded-[22px] border border-[#EAEAEC] hover:border-[#D8DADF] hover:shadow-[0_24px_60px_rgba(16,17,20,0.10)] transition-all duration-500 overflow-hidden hover:-translate-y-1', className)}>
      <Link to={`/product/${product.slug}`} className="block relative aspect-[4/5] bg-[#F6F7F9] overflow-hidden product-card-media">
        <img
          src={primaryImage}
          alt={product.name_fa}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          loading="lazy"
        />

        {/* Badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-2 z-10">
          {hasDiscount && (
            <span className="inline-flex items-center justify-center h-7 px-3 rounded-full bg-[#FF702E] text-white text-[11px] font-extrabold shadow-[0_8px_20px_rgba(255,112,46,0.35)]">
              {discountPercent}٪
            </span>
          )}
          {product.is_new && !hasDiscount && (
            <span className="inline-flex items-center justify-center h-7 px-3 rounded-full bg-[#101114] text-white text-[11px] font-bold shadow-lg">
              جدید
            </span>
          )}
        </div>

        {!inStock && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center z-10">
            <span className="px-4 py-2 bg-[#101114] text-white text-xs font-bold rounded-lg">ناموجود</span>
          </div>
        )}

        {/* Top actions */}
        <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(product.id); }}
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm backdrop-blur',
              fav ? 'bg-[#FF702E] text-white scale-100' : 'bg-white/90 text-[#101114] hover:bg-[#FF702E] hover:text-white hover:scale-110'
            )}
            aria-label={fav ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
          >
            <Heart size={16} className={fav ? 'fill-current' : ''} />
          </button>
        </div>

        {/* Bottom hover action */}
        <div className="absolute bottom-4 left-4 right-4 z-10 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/95 backdrop-blur text-[#101114] text-[12px] font-bold shadow-lg">
              مشاهده محصول
              <ArrowUpLeft size={14} />
            </span>
          </div>
        </div>
      </Link>

      <div className="p-4 sm:p-5 flex flex-col gap-2 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-[#8A8D94] tracking-[0.08em] uppercase" style={{ fontFamily: 'var(--font-en)' }}>
            {product.brand?.name || '—'}
          </p>
          {product.is_bestseller && (
            <span className="text-[10px] font-bold text-[#C86A2A] bg-[#FFF6EF] px-2.5 py-1 rounded-full">پرفروش</span>
          )}
        </div>

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-[15px] sm:text-[16px] font-extrabold text-[#101114] leading-7 line-clamp-2 min-h-[52px] group-hover:text-[#FF702E] transition-colors duration-300">
            {product.name_fa}
          </h3>
        </Link>

        <div className="mt-auto pt-3 flex items-end justify-between gap-3">
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-[12px] text-[#A0A3A9] line-through decoration-[#D0D2D6] mb-0.5">
                {formatPrice(originalPrice)}
              </span>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="text-[19px] font-black text-[#101114] tabular-nums tracking-tight">{formatPrice(displayPrice)}</span>
              <span className="text-[11px] text-[#858991] font-medium">تومان</span>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={!inStock}
            className={cn(
              'w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0',
              inStock
                ? 'bg-[#F6F7F9] text-[#101114] hover:bg-[#FF702E] hover:text-white hover:shadow-[0_10px_24px_rgba(255,112,46,0.3)] hover:-translate-y-0.5'
                : 'bg-[#F3F3F3] text-[#C0C2C7] cursor-not-allowed'
            )}
            aria-label="افزودن به سبد خرید"
            title={inStock ? 'افزودن به سبد خرید' : 'ناموجود'}
          >
            <ShoppingBag size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
