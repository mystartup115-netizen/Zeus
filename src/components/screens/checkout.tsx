'use client';
import { useEffect, useState } from 'react';
import { toDataURL } from 'qrcode';
import { Check, Copy, LockKeyhole } from 'lucide-react';
import { useStore } from '@/store/store';
import { money, stockFor } from '@/lib/commerce';
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { AddressManager } from './addresses';
import { CartLine, OrderTotals } from '@/components/cart/cart-components';
import { Empty, Modal, PageHeading } from '@/components/ui/primitives';

interface PlacedOrder {
  orderNo: string;
  amount: number;
  upiId: string | null;
  upiUrl: string | null;
  phone: string;
}

// Launch addresses that open each app's home screen. Edit here if one does not open.
const APPS = [
  { id: 'gpay', name: 'Google Pay', url: 'gpay://' },
  { id: 'phonepe', name: 'PhonePe', url: 'phonepe://' },
  { id: 'paytm', name: 'Paytm', url: 'paytmmp://' },
  { id: 'bhim', name: 'BHIM', url: 'bhim://' },
];

const css = `
.cs-wrap{max-width:560px;margin:0 auto}
.cs-card{border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:22px;padding:28px;background:color-mix(in srgb,currentColor 4%,transparent);display:grid;gap:20px;align-content:start}
.cs-eyebrow{font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;opacity:.65;margin:0 0 6px}
.cs-amount{font-size:clamp(2.6rem,7vw,3.6rem);font-weight:700;line-height:1;letter-spacing:-.025em;margin:0}
.cs-actions{display:grid;gap:10px}
.cs-apps{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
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
.cs-warn{font-size:.85rem;line-height:1.45;margin:0}
.cs-qr-box{display:grid;justify-items:center;gap:14px;text-align:center}
.cs-qr{background:#fff;border-radius:18px;padding:14px;line-height:0}
.cs-qr img{display:block;width:240px;height:240px}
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
  const [qrOpen, setQrOpen] = useState(false);
  const [showApps, setShowApps] = useState(false);
  const [launchMsg, setLaunchMsg] = useState('');
  const [onPhone, setOnPhone] = useState(false);
  const selected = address || store.addresses[0]?.id || '';
  const emailValue = email ?? store.customer?.email ?? '';

  useEffect(() => {
    setOnPhone(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (placed?.upiUrl) {
      toDataURL(placed.upiUrl, { width: 480, margin: 1 })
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
  }, [placed]);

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

  const launch = (app: (typeof APPS)[number]) => {
    setLaunchMsg('');
    let left = false;
    const onHide = () => {
      left = true;
    };
    document.addEventListener('visibilitychange', onHide, { once: true });
    window.location.href = app.url;
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onHide);
      if (!left && document.visibilityState === 'visible') {
        setLaunchMsg(`${app.name} did not open. Please check it is installed.`);
      }
    }, 2000);
  };

  if (placed) {
    return (
      <div className="page checkout-page">
        <style>{css}</style>
        <div className="cs-wrap">
          <section className="cs-card">
            <div>
              <p className="cs-eyebrow">Amount to pay</p>
              <p className="cs-amount">{money(placed.amount)}</p>
            </div>

            {placed.upiUrl && (
              <div className="cs-actions">
                {onPhone && (
                  <button className="button full" onClick={() => setShowApps((v) => !v)}>
                    Pay now
                  </button>
                )}
                {onPhone && showApps && (
                  <>
                    <div className="cs-apps">
                      {APPS.map((app) => (
                        <button key={app.id} className="button outline" onClick={() => launch(app)}>
                          {app.name}
                        </button>
                      ))}
                    </div>
                    {launchMsg && (
                      <p className="cs-warn" role="alert">
                        {launchMsg}
                      </p>
                    )}
                  </>
                )}
                <button
                  className={onPhone ? 'button outline full' : 'button full'}
                  onClick={() => setQrOpen(true)}
                >
                  Pay using QR
                </button>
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
                {onPhone
                  ? 'Tap Pay now and open your UPI app.'
                  : 'Click Pay using QR and scan the code with any UPI app on your phone.'}
              </li>
              <li>
                Pay {money(placed.amount)} to the UPI ID above, paste your order number in the note,
                then confirm with your UPI PIN.
              </li>
              <li>
                We will send our confirmation message on your email ID as soon as your payment arrives.
              </li>
            </ol>

            {!placed.upiUrl && (
              <p className="cs-note">
                We will contact you on {placed.phone} with payment details for this order.
              </p>
            )}
          </section>
        </div>

        {qrOpen && (
          <Modal title="Pay using QR" onClose={() => setQrOpen(false)}>
            <div className="cs-qr-box">
              <div className="cs-qr">
                {qr ? <img src={qr} alt="UPI QR code to pay" /> : <div style={{ width: 240, height: 240 }} />}
              </div>
              <p className="cs-note">Scan with any UPI app, then enter the amount and your order number.</p>
            </div>
          </Modal>
        )}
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
