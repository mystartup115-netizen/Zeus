'use client';
import { Minus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import type { CartItem } from '@/types';
import { useCatalogue } from '@/store/catalogue';
import { money, stockFor, totals } from '@/lib/commerce';
import { useStore } from '@/store/store';
import { Photo, Price } from '@/components/ui/primitives';
export function QuantityControl({ item }: { item: CartItem }) {
  const catalogue = useCatalogue();
  const store = useStore();
  return (
    <div className="quantity-control">
      <button
        aria-label={`Decrease ${catalogue.get(item.productId)?.name} quantity`}
        disabled={item.quantity <= 1}
        onClick={() => store.quantity(item.productId, item.size, item.quantity - 1)}
      >
        <Minus size={13} />
      </button>
      <span aria-live="polite">{item.quantity}</span>
      <button
        aria-label={`Increase ${catalogue.get(item.productId)?.name} quantity`}
        disabled={item.quantity >= stockFor(item.productId, item.size, catalogue.products)}
        onClick={() => store.quantity(item.productId, item.size, item.quantity + 1)}
      >
        <Plus size={13} />
      </button>
    </div>
  );
}
export function CartLine({ item, editable = true }: { item: CartItem; editable?: boolean }) {
  const catalogue = useCatalogue();
  const p = catalogue.get(item.productId);
  const store = useStore();
  if (!p) return <div className="cart-line"><p>{catalogue.loading ? 'Loading item…' : 'This item is currently unavailable.'}</p><button className="text-button" onClick={() => store.remove(item.productId, item.size)}>Remove unavailable item</button></div>;
  return (
    <article className="cart-line">
      <Link href={`/product/${p.id}`} className="list-thumbnail">
        <Photo src={p.image} alt={p.name} />
      </Link>
      <div className="cart-item-info">
        <Link href={`/product/${p.id}`}>
          <h2>{p.name}</h2>
        </Link>
        <p>
          {p.color} <span>/</span> {item.size}
          {p.category === 'Footwear' ? ' (UK)' : ''}
        </p>
        <Price value={p.price} />
        {editable ? <QuantityControl item={item} /> : <small>Quantity: {item.quantity}</small>}
      </div>
      {editable && (
        <button
          className="icon-button remove-item"
          aria-label={`Remove ${p.name}`}
          onClick={() => store.remove(item.productId, item.size)}
        >
          <Trash2 size={17} />
        </button>
      )}
    </article>
  );
}
export function OrderTotals() {
  const catalogue = useCatalogue();
  const store = useStore();
  const values = totals(store.cart, store.coupon, catalogue.products);
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{money(values.subtotal)}</dd>
      </div>
      {values.discount > 0 && (
        <div>
          <dt>Demo discount (ZEUS10)</dt>
          <dd>−{money(values.discount)}</dd>
        </div>
      )}
      <div>
        <dt>Shipping</dt>
        <dd>{values.shipping ? money(values.shipping) : 'Free'}</dd>
      </div>
      <div className="total">
        <dt>Total</dt>
        <dd>{money(values.total)}</dd>
      </div>
    </dl>
  );
}
