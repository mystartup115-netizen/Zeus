'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check, CreditCard, LockKeyhole, Smartphone } from 'lucide-react';
import { useStore } from '@/store/store';
import { stockFor } from '@/lib/commerce';
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { AddressManager } from './addresses';
import { CartLine, OrderTotals } from '@/components/cart/cart-components';
import { DemoNote, Empty, Modal, PageHeading } from '@/components/ui/primitives';
export function Checkout() {
  const catalogue = useCatalogue();
  const store = useStore();
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('upi');
  const [error, setError] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const selected = address || store.addresses[0]?.id || '';
  const review = () => {
    if (!store.addresses.some((a) => a.id === selected)) {
      setError('Add and select a shipping address to continue.');
      return;
    }
    if (catalogue.loading || catalogue.error || store.cart.some((i) => i.quantity > stockFor(i.productId, i.size, catalogue.products))) {
      setError('An item exceeds available stock. Please update your bag.');
      return;
    }
    setError('');
    setReviewed(true);
  };
  return (
    <div className="page checkout-page">
      <PageHeading title="Checkout" back />
      <CatalogueStatus />
      <DemoNote>
        No payment is collected and no order is placed. Use sample address details to explore the
        checkout experience.
      </DemoNote>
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
                <span>02</span> Demo payment method
              </h2>
              <div className="payment-options">
                {[
                  { id: 'upi', name: 'UPI preview', icon: Smartphone },
                  { id: 'card', name: 'Card preview', icon: CreditCard },
                ].map(({ id, name, icon: Icon }) => (
                  <label key={id} className={payment === id ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === id}
                      onChange={() => setPayment(id)}
                    />
                    <Icon size={21} />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
              <p className="small-note">
                {payment === 'upi'
                  ? 'UPI integration will be connected in a future release. No UPI ID is requested.'
                  : 'The payment gateway will securely collect card details in a future release. Do not enter card credentials here.'}
              </p>
            </section>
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
            <button className="button full" onClick={review}>
              <LockKeyhole size={16} />
              Review demo checkout
            </button>
          </aside>
        </div>
      ) : (
        <Empty
          title="Your bag is empty."
          description="Add a piece you love before exploring checkout."
        />
      )}
      {reviewed && (
        <Modal title="Demo checkout reviewed" onClose={() => setReviewed(false)}>
          <div className="review-check">
            <Check size={25} />
          </div>
          <p>
            Your address, bag and payment preference are ready for a future backend integration.
          </p>
          <p>
            <strong>No payment was collected. No order was placed.</strong> Your items are still in
            your bag.
          </p>
          <Link href="/" className="button full" onClick={() => setReviewed(false)}>
            Continue exploring
          </Link>
        </Modal>
      )}
    </div>
  );
}
