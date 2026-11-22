import type { CartItem, Product } from '@/types';
export const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
export const stockFor = (id: string, size: string, products: Product[]) =>
  Math.min(5, products.find((p) => p.id === id)?.variants.find((v) => v.size === size)?.stock ?? 0);
export function totals(cart: CartItem[], coupon = '', products: Product[]) {
  const subtotal = cart.reduce(
    (sum, item) => sum + (products.find((p) => p.id === item.productId)?.price ?? 0) * item.quantity,
    0,
  );
  const discount =
    coupon === 'ZEUS10' && subtotal >= 5000 ? Math.min(1500, Math.round(subtotal * 0.1)) : 0;
  // Prices already include all taxes and shipping.
  const shipping = 0;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}
export function validateCoupon(code: string, subtotal: number): string | null {
  if (code.trim().toUpperCase() !== 'ZEUS10') return 'That demo coupon is not valid. Try ZEUS10.';
  if (subtotal < 5000) return 'ZEUS10 requires a subtotal of at least ₹5,000.';
  return null;
}
export function sanitizeCart(value: unknown, products?: Product[]): CartItem[] {
  if (!Array.isArray(value)) return [];
  const result: CartItem[] = [];
  for (const item of value) {
    if (
      !item ||
      typeof item.productId !== 'string' ||
      typeof item.size !== 'string' ||
      !Number.isFinite(item.quantity) ||
      item.quantity < 1
    )
      continue;
    const max = products ? stockFor(item.productId, item.size, products) : 5;
    if (!max) continue;
    const existing = result.find((i) => i.productId === item.productId && i.size === item.size);
    if (existing) existing.quantity = Math.min(max, existing.quantity + Math.floor(item.quantity));
    else
      result.push({
        productId: item.productId,
        size: item.size,
        quantity: Math.min(max, Math.floor(item.quantity)),
      });
  }
  return result;
}
