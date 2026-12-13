import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { CartItem, Product, ProductVariant } from '@/types';
import { getErrorMessage } from '@/lib/utils';
import { toast } from 'sonner';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  discountTotal: number;
  total: number;
  loading: boolean;
  addItem: (product: Product, variant: ProductVariant | null, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const GUEST_KEY = 'mobitel_guest_cart_v1';

interface GuestCartEntry {
  product_id: string;
  variant_id: string | null;
  quantity: number;
}

function readGuestCart(): GuestCartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x) => x && typeof x.product_id === 'string' && typeof x.quantity === 'number'
    );
  } catch {
    return [];
  }
}

function writeGuestCart(items: GuestCartEntry[]) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(items));
}

function clearGuestCart() {
  localStorage.removeItem(GUEST_KEY);
}

function effectivePrice(product: Product, variant: ProductVariant | null): number {
  if (variant) return Number(variant.sale_price ?? variant.price ?? 0);
  return Number(product.sale_price ?? product.base_price ?? 0);
}

function basePrice(product: Product, variant: ProductVariant | null): number {
  if (variant) return Number(variant.price ?? 0);
  return Number(product.base_price ?? 0);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const mergedForUser = useRef<string | null>(null);

  const fetchProductDetails = useCallback(async (productIds: string[]) => {
    if (productIds.length === 0) return { products: [] as Product[], variants: [] as ProductVariant[], images: [] as any[] };
    const [pRes, vRes, iRes] = await Promise.all([
      supabase.from('products').select('*, brand:brands(*)').in('id', productIds),
      supabase.from('product_variants').select('*').in('product_id', productIds).eq('is_active', true),
      supabase.from('product_images').select('*').in('product_id', productIds).order('sort_order'),
    ]);
    return {
      products: (pRes.data as Product[]) || [],
      variants: (vRes.data as ProductVariant[]) || [],
      images: (iRes.data as any[]) || [],
    };
  }, []);

  const hydrateGuestItems = useCallback(async (entries: GuestCartEntry[]): Promise<CartItem[]> => {
    if (entries.length === 0) return [];
    const ids = Array.from(new Set(entries.map((e) => e.product_id)));
    const { products, variants, images } = await fetchProductDetails(ids);
    return entries
      .map((e, idx) => {
        const product = products.find((p) => p.id === e.product_id);
        if (!product) return null;
        const variant = e.variant_id ? variants.find((v) => v.id === e.variant_id) || null : null;
        const pImages = images.filter((im) => im.product_id === product.id);
        return {
          id: `guest-${idx}-${e.product_id}-${e.variant_id ?? 'base'}`,
          cart_id: 'guest',
          product_id: e.product_id,
          variant_id: e.variant_id,
          quantity: e.quantity,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          product: { ...product, images: pImages, variants: variants.filter((v) => v.product_id === product.id) },
          variant,
        } as CartItem;
      })
      .filter(Boolean) as CartItem[];
  }, [fetchProductDetails]);

  const getOrCreateDbCartId = useCallback(async (userId: string): Promise<string> => {
    const { data: existing } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();
    if (existing?.id) return existing.id as string;
    const { data: created, error } = await supabase
      .from('carts')
      .insert({ user_id: userId })
      .select('id')
      .single();
    if (error) {
      // race: try read again
      const { data: again } = await supabase.from('carts').select('id').eq('user_id', userId).maybeSingle();
      if (again?.id) return again.id as string;
      throw error;
    }
    return created.id as string;
  }, []);

  const loadDbCart = useCallback(async (userId: string): Promise<CartItem[]> => {
    const cartId = await getOrCreateDbCartId(userId);
    const { data, error } = await supabase
      .from('cart_items')
      .select('*, product:products(*, brand:brands(*), images:product_images(*)), variant:product_variants(*)')
      .eq('cart_id', cartId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data as unknown as CartItem[]) || [];
  }, [getOrCreateDbCartId]);

  const mergeGuestCartIntoDb = useCallback(async (userId: string) => {
    const guest = readGuestCart();
    if (guest.length === 0) return;
    const cartId = await getOrCreateDbCartId(userId);

    // fetch existing
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, product_id, variant_id, quantity')
      .eq('cart_id', cartId);
    const existingRows = (existing || []) as { id: string; product_id: string; variant_id: string | null; quantity: number }[];

    for (const entry of guest) {
      const match = existingRows.find(
        (r) => r.product_id === entry.product_id && (r.variant_id ?? null) === (entry.variant_id ?? null)
      );
      if (match) {
        const newQty = Math.min(99, match.quantity + entry.quantity);
        await supabase.from('cart_items').update({ quantity: newQty }).eq('id', match.id);
      } else {
        await supabase.from('cart_items').insert({
          cart_id: cartId,
          product_id: entry.product_id,
          variant_id: entry.variant_id,
          quantity: Math.min(99, Math.max(1, entry.quantity)),
        });
      }
    }
    clearGuestCart();
  }, [getOrCreateDbCartId]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        if (mergedForUser.current !== user.id) {
          await mergeGuestCartIntoDb(user.id);
          mergedForUser.current = user.id;
        }
        const rows = await loadDbCart(user.id);
        setItems(rows);
      } else {
        const guest = readGuestCart();
        const hydrated = await hydrateGuestItems(guest);
        setItems(hydrated);
      }
    } catch (err) {
      console.error('Cart load error:', err);
      // fall back to empty rather than crash
      setItems((prev) => prev);
    } finally {
      setLoading(false);
    }
  }, [user, mergeGuestCartIntoDb, loadDbCart, hydrateGuestItems]);

  useEffect(() => {
    if (authLoading) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, authLoading]);

  const addItem = useCallback(async (product: Product, variant: ProductVariant | null, quantity = 1) => {
    const qty = Math.max(1, Math.min(99, quantity));
    try {
      if (user) {
        const cartId = await getOrCreateDbCartId(user.id);
        // check existing
        let query = supabase
          .from('cart_items')
          .select('id, quantity')
          .eq('cart_id', cartId)
          .eq('product_id', product.id);
        if (variant) query = query.eq('variant_id', variant.id);
        else query = query.is('variant_id', null);
        const { data: existing } = await query.maybeSingle();

        if (existing) {
          const newQty = Math.min(99, (existing.quantity as number) + qty);
          const { error } = await supabase.from('cart_items').update({ quantity: newQty }).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('cart_items').insert({
            cart_id: cartId,
            product_id: product.id,
            variant_id: variant?.id ?? null,
            quantity: qty,
          });
          if (error) throw error;
        }
        await refresh();
      } else {
        const guest = readGuestCart();
        const idx = guest.findIndex(
          (g) => g.product_id === product.id && (g.variant_id ?? null) === (variant?.id ?? null)
        );
        if (idx >= 0) {
          guest[idx].quantity = Math.min(99, guest[idx].quantity + qty);
        } else {
          guest.push({ product_id: product.id, variant_id: variant?.id ?? null, quantity: qty });
        }
        writeGuestCart(guest);
        await refresh();
      }
      toast.success('به سبد خرید اضافه شد.');
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err));
    }
  }, [user, getOrCreateDbCartId, refresh]);

  const updateQuantity = useCallback(async (itemId: string, quantity: number) => {
    const qty = Math.max(1, Math.min(99, quantity));
    try {
      if (user && !itemId.startsWith('guest-')) {
        const { error } = await supabase.from('cart_items').update({ quantity: qty }).eq('id', itemId);
        if (error) throw error;
        setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, quantity: qty } : it)));
      } else {
        const guest = readGuestCart();
        // guest item id encodes index/product/variant but easier to map by position
        const target = items.find((i) => i.id === itemId);
        if (!target) return;
        const idx = guest.findIndex(
          (g) => g.product_id === target.product_id && (g.variant_id ?? null) === (target.variant_id ?? null)
        );
        if (idx >= 0) {
          guest[idx].quantity = qty;
          writeGuestCart(guest);
          setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, quantity: qty } : it)));
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [user, items]);

  const removeItem = useCallback(async (itemId: string) => {
    try {
      if (user && !itemId.startsWith('guest-')) {
        const { error } = await supabase.from('cart_items').delete().eq('id', itemId);
        if (error) throw error;
        setItems((prev) => prev.filter((it) => it.id !== itemId));
      } else {
        const target = items.find((i) => i.id === itemId);
        if (!target) return;
        const guest = readGuestCart().filter(
          (g) => !(g.product_id === target.product_id && (g.variant_id ?? null) === (target.variant_id ?? null))
        );
        writeGuestCart(guest);
        setItems((prev) => prev.filter((it) => it.id !== itemId));
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [user, items]);

  const clearCart = useCallback(async () => {
    try {
      if (user) {
        const cartId = await getOrCreateDbCartId(user.id);
        await supabase.from('cart_items').delete().eq('cart_id', cartId);
      } else {
        clearGuestCart();
      }
      setItems([]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [user, getOrCreateDbCartId]);

  const { subtotal, discountTotal, total, count } = useMemo(() => {
    let subtotalAcc = 0;
    let totalAcc = 0;
    let countAcc = 0;
    for (const item of items) {
      const product = item.product;
      if (!product) continue;
      const variant = (item.variant as ProductVariant | null) ?? null;
      const base = basePrice(product, variant);
      const effective = effectivePrice(product, variant);
      subtotalAcc += base * item.quantity;
      totalAcc += effective * item.quantity;
      countAcc += item.quantity;
    }
    return {
      subtotal: subtotalAcc,
      total: totalAcc,
      discountTotal: Math.max(0, subtotalAcc - totalAcc),
      count: countAcc,
    };
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({ items, count, subtotal, discountTotal, total, loading, addItem, updateQuantity, removeItem, clearCart, refresh }),
    [items, count, subtotal, discountTotal, total, loading, addItem, updateQuantity, removeItem, clearCart, refresh]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
