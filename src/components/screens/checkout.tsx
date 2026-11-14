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

interface PlacedOrder {
  orderNo: string;
  amount: number;
  upiId: string | null;
  upiUrl: string | null;
  phone: string;
}
type Device = 'android' | 'ios' | 'desktop';
type AppChoice = 'gpay' | 'phonepe' | 'paytm';

const css = `
.cs-wrap{max-width:1020px;margin:0 auto;display:grid;gap:22px}
.cs-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.cs-brand{font-size:.82rem;letter-spacing:.34em;font-weight:700;text-transform:uppercase}
.cs-status{display:inline-flex;align-items:center;gap:8px;font-size:.82rem;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid color-mix(in srgb,currentColor 18%,transparent)}
.cs-grid{display:grid;gap:20px}
@media(min-width:900px){.cs-grid{grid-template-columns:1.1fr .9fr;align-items:stretch}}
.cs-card{border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:22px;padding:28px;background:color-mix(in srgb,currentColor 4%,transparent);display:grid;gap:22px;align-content:start}
.cs-eyebrow{font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;opacity:.65;margin-bottom:6px}
.cs-amount{font-size:clamp(2.6rem,7vw,3.6rem);font-weight:700;line-height:1;letter-spacing:-.025em}
.cs-fields{display:grid;gap:10px}
.cs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:14px;padding:11px 14px}
.cs-label{display:block;font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;opacity:.6;margin-bottom:3px}
.cs-value{font-weight:600;word-break:break-all;font-size:.98rem}
.cs-copy{display:inline-grid;place-items:center;width:36px;height:36px;flex:none;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);background:transparent;color:inherit;cursor:pointer;transition:background .15s}
.cs-copy:hover{background:color-mix(in srgb,currentColor 10%,transparent)}
.cs-steps{list-style:none;margin:0;padding:0;display:grid;gap:12px;counter-reset:cs}
.cs-steps li{display:flex;gap:12px;align-items:flex-start;line-height:1.45;font-size:.95rem}
.cs-steps li::before{counter-increment:cs;content:counter(cs);flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-weight:700;border:1px solid color-mix(in srgb,currentColor 30%,transparent)}
.cs-note{font-size:.82rem;opacity:.7;line-height:1.5;margin:0}
.cs-actions{display:grid;gap:10px}
.cs-qr-card{justify-items:center;text-align:center;align-content:center}
.cs-qr{background:#fff;border-radius:18px;padding:14px;line-height:0}
.cs-qr img{display:block;width:220px;height:220px}
.cs-qr-title{font-size:1.05rem;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.cs-link{font-size:.85rem;opacity:.75;text-decoration:underline;justify-self:start}
`;

function CopyIcon({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="cs-copy"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? <Check size={16} /> : <Copy size={16} />}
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
      toDataURL(placed.upiUrl, { width: 440, margin: 1 })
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
    const onDesktop = device === 'desktop';
    return (
      <div className="page checkout-page">
        <style>{css}</style>
        <div className="cs-wrap">
          <div className="cs-top">
            <span className="cs-brand">Clubside</span>
            <span className="cs-status">
              <Check size={14} /> Order placed
            </span>
          </div>

          <div className="cs-grid">
            <section className="cs-card">
              <div>
                <p className="cs-eyebrow">Amount to pay</p>
                <p className="cs-amount">{money(placed.amount)}</p>
              </div>

              {!onDesktop && placed.upiUrl && (
                <div className="cs-actions">
                  {device === 'ios' ? (
                    <>
                      <button className="button full" onClick={() => openApp('gpay')}>
                        Pay with Google Pay
                      </button>
                      <button className="button outline full" onClick={() => openApp('phonepe')}>
                        Pay with PhonePe
                      </button>
                      <button className="button outline full" onClick={() => openApp('paytm')}>
                        Pay with Paytm
                      </button>
                    </>
                  ) : (
                    <button className="button full" onClick={() => openApp()}>
                      Pay now
                    </button>
                  )}
                </div>
              )}

              <div className="cs-fields">
                <div className="cs-row">
                  <div>
                    <span className="cs-label">Order number</span>
                    <span className="cs-value">{placed.orderNo}</span>
                  </div>
                  <CopyIcon text={placed.orderNo} label="Copy order number" />
                </div>
                {placed.upiId && (
                  <div className="cs-row">
                    <div>
                      <span className="cs-label">UPI ID</span>
                      <span className="cs-value">{placed.upiId}</span>
                    </div>
                    <CopyIcon text={placed.upiId} label="Copy UPI ID" />
                  </div>
                )}
              </div>

              <ol className="cs-steps">
                <li>
                  {onDesktop
                    ? 'Open any UPI app on your phone and scan the QR code.'
                    : 'Tap Pay now and choose your UPI app.'}
                </li>
                <li>
                  Enter the amount {money(placed.amount)}, paste your order number in the note, then
                  pay with your UPI PIN.
                </li>
                <li>
                  We will message you on {placed.phone} as soon as your payment arrives.
                </li>
              </ol>

              <p className="cs-note">
                App showing an error? Copy the UPI ID above and pay to it manually.
              </p>
              {!placed.upiUrl && (
                <p className="cs-note">
                  We will contact you on {placed.phone} with payment details for this order.
                </p>
              )}
              <Link href="/" className="cs-link">
                Continue exploring
              </Link>
            </section>

            {onDesktop && placed.upiUrl && (
              <aside className="cs-card cs-qr-card">
                <span className="cs-qr-title">Clubside</span>
                <div className="cs-qr">
                  {qr ? <img src={qr} alt="UPI QR code to pay" /> : <div style={{ width: 220, height: 220 }} />}
                </div>
                <p className="cs-note">Scan with any UPI app</p>
              </aside>
            )}
          </div>
        </div>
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
                Pay by UPI. You will see the amount and payment options on the next screen.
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
