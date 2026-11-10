'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check, LockKeyhole, Smartphone } from 'lucide-react';
import { useStore } from '@/store/store';
import { money, stockFor } from '@/lib/commerce';
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { AddressManager } from './addresses';
import { CartLine, OrderTotals } from '@/components/cart/cart-components';
import { Empty, PageHeading } from '@/components/ui/primitives';

interface PlacedOrder {
  orderNo: string;
  amount: number;
  upiUrl: string | null;
  upiId: string | null;
  phone: string;
}

export function Checkout() {
  const catalogue = useCatalogue();
  const store = useStore();
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [trap, setTrap] = useState('');
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const selected = address || store.addresses[0]?.id || '';
  const emailValue = email ?? store.customer?.email ?? '';

  const placeOrder = async () => {
    if (submitting) return;
    const addr = store.addresses.find((a) => a.id === selected);
    if (!addr) {
      setError('Add and select a shipping address to continue.');
      return;
    }
    if (
      catalogue.loading ||
      catalogue.error ||
      store.cart.some((i) => i.quantity > stockFor(i.productId, i.size, catalogue.products))
    ) {
      setError('An item exceeds available stock. Please update your bag.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(emailValue.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: store.cart.map(({ productId, size, quantity }) => ({ productId, size, quantity })),
          coupon: store.coupon,
          email: emailValue.trim(),
          address: {
            name: addr.name,
            phone: addr.phone,
            line: addr.line,
            city: addr.city,
            state: addr.state,
            pin: addr.pin,
          },
          website: trap,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'We could not place your order. Please try again.');
        return;
      }
      setPlaced({
        orderNo: data.orderNo,
        amount: data.amount,
        upiUrl: data.upiUrl ?? null,
        upiId: data.upiId ?? null,
        phone: addr.phone,
      });
      store.clear();
    } catch {
      setError('Network problem. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (placed) {
    return (
      <div className="page checkout-page">
        <PageHeading title="Order placed" />
        <div className="review-check">
          <Check size={25} />
        </div>
        <p>
          <strong>Order {placed.orderNo}</strong>
        </p>
        <p>Amount to pay: <strong>{money(placed.amount)}</strong></p>
        {placed.upiUrl ? (
          <>
            <a className="button full" href={placed.upiUrl}>
              <Smartphone size={16} />
              Pay now with UPI
            </a>
            <p className="small-note">
              On a phone this opens your UPI app (GPay, PhonePe, Paytm) with the amount and order
              number filled in. On a computer, pay from your phone using the details below.
            </p>
          </>
        ) : (
          <p className="small-note">
            We will contact you on {placed.phone} with payment details for this order.
          </p>
        )}
        {placed.upiId && (
          <p>
            UPI ID: <strong>{placed.upiId}</strong>
            <br />
            Amount: <strong>{money(placed.amount)}</strong>
            <br />
            Note: <strong>{placed.orderNo}</strong>
          </p>
        )}
        <p className="small-note">
          Your order is confirmed once we receive your payment. We will message you on{' '}
          {placed.phone} when it is confirmed and shipped. Keep your order number handy.
        </p>
        <Link href="/" className="button outline full">
          Continue exploring
        </Link>
      </div>
    );
  }

  return (
    <div className="page checkout-page">
      <PageHeading title="Checkout" back />
      <CatalogueStatus />
      {store.cart.length ? (
        <div className="checkout-layout">
          <div>
            <section className="checkout-section">
              <h2>
                <span>01</span> Shipping address
              </h2>
              <AddressManager selected={selected} select={setAddress} />
            </section>
            <section className="checkout-section">
              <h2>
                <span>02</span> Contact email
              </h2>
              <label className="field">
                Email address
                <input
                  type="email"
                  value={emailValue}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>
            </section>
            <section className="checkout-section">
              <h2>
                <span>03</span> Payment
              </h2>
              <p className="small-note">
                Pay by UPI after placing your order. You will get a Pay now button with the amount
                and order number already filled in.
              </p>
            </section>
            <input
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
              style={{ position: 'absolute', left: '-9999px', width: 0, height: 0, opacity: 0 }}
            />
          </div>
          <aside className="checkout-summary">
            <h2>Your bag</h2>
            {store.cart.map((i) => (
              <CartLine key={`${i.productId}-${i.size}`} item={i} editable={false} />
            ))}
            <OrderTotals />
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button className="button full" onClick={placeOrder} disabled={submitting}>
              <LockKeyhole size={16} />
              {submitting ? 'Placing order…' : 'Place order'}
            </button>
          </aside>
        </div>
      ) : (
        <Empty
          title="Your bag is empty."
          description="Add a piece you love before checking out."
        />
      )}
    </div>
  );
}
