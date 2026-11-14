'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toDataURL } from 'qrcode';
import { Check, Copy, LockKeyhole } from 'lucide-react';
import { useStore } from '@/store/store';
import { money, stockFor } from '@/lib/commerce';
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { AddressManager } from './addresses';
import { CartLine, OrderTotals } from '@/components/cart/cart-components';
import { Empty, PageHeading } from '@/components/ui/primitives';

interface BillLine {
  label: string;
  amount: number;
}
interface PlacedOrder {
  orderNo: string;
  amount: number;
  bill: { lines: BillLine[]; discount: number; shipping: number; total: number };
  upiId: string | null;
  upiUrl: string | null;
  phone: string;
}
type Device = 'android' | 'ios' | 'desktop';
type AppChoice = 'gpay' | 'phonepe' | 'paytm';

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="button outline"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? <Check size={15} /> : <Copy size={15} />}
      {done ? 'Copied' : 'Copy'}
    </button>
  );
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
  const [qr, setQr] = useState('');
  const [device, setDevice] = useState<Device>('desktop');
  const selected = address || store.addresses[0]?.id || '';
  const emailValue = email ?? store.customer?.email ?? '';

  useEffect(() => {
    const ua = navigator.userAgent;
    setDevice(/iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop');
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (placed?.upiUrl && device === 'desktop') {
      toDataURL(placed.upiUrl, { width: 240, margin: 1 })
        .then((url) => {
          if (!cancelled) setQr(url);
        })
        .catch(() => {
          if (!cancelled) setQr('');
        });
    }
    return () => {
      cancelled = true;
    };
  }, [placed, device]);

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
        bill: data.bill,
        upiId: data.upiId ?? null,
        upiUrl: data.upiUrl ?? null,
        phone: addr.phone,
      });
      store.clear();
    } catch {
      setError('Network problem. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const openApp = (choice?: AppChoice) => {
    if (!placed?.upiUrl || device === 'desktop') return;
    const params = placed.upiUrl.slice('upi://pay?'.length);
    const target =
      choice === 'gpay'
        ? `gpay://upi/pay?${params}`
        : choice === 'phonepe'
          ? `phonepe://pay?${params}`
          : choice === 'paytm'
            ? `paytmmp://pay?${params}`
            : placed.upiUrl;
    window.location.href = target;
  };

  if (placed) {
    return (
      <div className="page checkout-page">
        <PageHeading title="Your bill" />

        <section className="checkout-section">
          <dl className="totals">
            {placed.bill.lines.map((l) => (
              <div key={l.label}>
                <dt>{l.label}</dt>
                <dd>{money(l.amount)}</dd>
              </div>
            ))}
            {placed.bill.discount > 0 && (
              <div>
                <dt>Discount (ZEUS10)</dt>
                <dd>−{money(placed.bill.discount)}</dd>
              </div>
            )}
            <div>
              <dt>Shipping</dt>
              <dd>{placed.bill.shipping ? money(placed.bill.shipping) : 'Free'}</dd>
            </div>
            <div className="total">
              <dt>Total to pay</dt>
              <dd>{money(placed.bill.total)}</dd>
            </div>
          </dl>
          <CopyButton text={String(placed.amount)} label="Copy amount" />
          <p>
            Order number: <strong>{placed.orderNo}</strong>
          </p>
          <CopyButton text={placed.orderNo} label="Copy order number" />
          {placed.upiId && (
            <>
              <p>
                UPI ID: <strong>{placed.upiId}</strong>
              </p>
              <CopyButton text={placed.upiId} label="Copy UPI ID" />
            </>
          )}
        </section>

        <section className="checkout-section">
          <h2>How to pay</h2>
          <ol style={{ paddingLeft: '1.2rem', display: 'grid', gap: '0.4rem' }}>
            <li>
              {device === 'desktop'
                ? 'Scan the QR code below with any UPI app on your phone.'
                : 'Tap Pay now and choose your UPI app (GPay, PhonePe, Paytm and others).'}
            </li>
            <li>Check the amount on your UPI screen, then pay with your UPI PIN.</li>
            <li>
              We will message you on {placed.phone} once your payment arrives. Keep your order number.
            </li>
          </ol>
          <p className="small-note">
            If your UPI app shows an error, copy the UPI ID above and pay to it manually.
          </p>
        </section>

        {placed.upiUrl ? (
          device === 'desktop' ? (
            qr && (
              <section className="checkout-section">
                <img src={qr} alt="UPI QR code to pay" width={240} height={240} />
              </section>
            )
          ) : device === 'ios' ? (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <button className="button full" onClick={() => openApp('gpay')}>
                Pay with Google Pay
              </button>
              <button className="button outline full" onClick={() => openApp('phonepe')}>
                Pay with PhonePe
              </button>
              <button className="button outline full" onClick={() => openApp('paytm')}>
                Pay with Paytm
              </button>
            </div>
          ) : (
            <button className="button full" onClick={() => openApp()}>
              Pay now
            </button>
          )
        ) : (
          <p className="small-note">
            We will contact you on {placed.phone} with payment details for this order.
          </p>
        )}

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
                Pay by UPI. You will see your bill on the next screen and pay with one tap.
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
