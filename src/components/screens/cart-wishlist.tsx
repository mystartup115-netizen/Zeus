'use client';
import Link from 'next/link';
import { useState } from 'react';
import { BadgePercent, ChevronRight, Heart, MoreVertical, ArrowRight } from 'lucide-react';
import { useStore } from '@/store/store';
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { totals, validateCoupon } from '@/lib/commerce';
import { Empty, Modal, PageHeading, Photo, Price } from '@/components/ui/primitives';
import { CartLine, OrderTotals } from '@/components/cart/cart-components';
export function Cart() {
  const catalogue = useCatalogue();
  const store = useStore();
  const [clear, setClear] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  if (!store.ready)
    return (
      <div className="page">
        <PageHeading title="Cart" />
        <p role="status">Loading your bag…</p>
      </div>
    );
  return (
    <div className="page cart-page">
      <PageHeading title="Cart" />
      <CatalogueStatus />
      {store.cart.length ? (
        <>
          <div className="cart-subheading">
            <p>{store.cart.reduce((n, i) => n + i.quantity, 0)} items</p>
            <button onClick={() => setClear(true)}>Clear All</button>
          </div>
          <div className="cart-layout">
            <div className="cart-items">
              {store.cart.map((item) => (
                <CartLine key={`${item.productId}-${item.size}`} item={item} />
              ))}
            </div>
            <aside className="cart-summary">
              <button className="coupon-row" onClick={() => setCouponOpen(true)}>
                <BadgePercent size={18} />
                <span>{store.coupon ? 'ZEUS10 applied — manage coupon' : 'Apply Coupon'}</span>
                <ChevronRight size={17} />
              </button>
              <OrderTotals />
              <Link href="/checkout" className="button full">
                Proceed to Checkout <ArrowRight size={16} />
              </Link>
              <p className="small-note">Bag saved in this browser only. No real payment or order.</p>
            </aside>
          </div>
        </>
      ) : (
        <Empty
          title="Your next favourite is waiting."
          description="Your bag is empty. Find something that moves you."
        />
      )}
      {clear && (
        <Modal title="Clear your bag?" onClose={() => setClear(false)}>
          <p>All items will be removed from this device’s cart.</p>
          <div className="modal-actions">
            <button className="button outline" onClick={() => setClear(false)}>
              Keep items
            </button>
            <button
              className="button"
              onClick={() => {
                store.clear();
                setClear(false);
              }}
            >
              Clear bag
            </button>
          </div>
        </Modal>
      )}
      {couponOpen && (
        <Modal title="Apply a demo coupon" onClose={() => setCouponOpen(false)}>
          <p className="muted">
            Use <strong>ZEUS10</strong> for 10% off a subtotal of ₹5,000+, capped at ₹1,500. This is
            a mock discount.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const message = validateCoupon(code, totals(store.cart, '', catalogue.products).subtotal);
              setError(message || '');
              if (!message) {
                store.setCoupon('ZEUS10');
                setCouponOpen(false);
                store.notify('Demo coupon applied.');
              }
            }}
          >
            <label className="field">
              Coupon code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ZEUS10"
                required
              />
            </label>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button className="button full" type="submit">
              Apply coupon
            </button>
          </form>
          {store.coupon && (
            <button
              className="text-button"
              onClick={() => {
                store.setCoupon('');
                setCouponOpen(false);
              }}
            >
              Remove coupon
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}
export function Wishlist() {
  const catalogue = useCatalogue();
  const store = useStore();
  const [tab, setTab] = useState('Saved Items');
  const [menu, setMenu] = useState<string | null>(null);
  const items = (tab === 'Saved Items' ? store.wishlist.map((w) => w.productId) : store.recent)
    .map((id) => catalogue.get(id))
    .filter((p) => !!p);
  return (
    <div className="page wishlist-page">
      <PageHeading title="Wishlist" back />
      <p className="small-note">Saved in this browser only; not synced to your account.</p>
      <CatalogueStatus />
      <div className="segmented">
        {['Saved Items', 'Recently Viewed'].map((value) => (
          <button
            key={value}
            aria-pressed={tab === value}
            className={tab === value ? 'active' : ''}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </div>
      {items.length ? (
        <div className="wishlist-items">
          {items.map((p) => {
            const saved = store.wishlist.some((w) => w.productId === p.id);
            return (
              <article className="wishlist-line" key={p.id}>
                <Link className="list-thumbnail" href={`/product/${p.id}`}>
                  <Photo src={p.image} alt={p.name} />
                </Link>
                <Link className="wishlist-info" href={`/product/${p.id}`}>
                  <h2>{p.name}</h2>
                  <p>{p.color}</p>
                  <Price value={p.price} />
                </Link>
                <div className="wishlist-actions">
                  <button
                    className={`icon-button ${saved ? 'saved' : ''}`}
                    aria-label={`${saved ? 'Unsave' : 'Save'} ${p.name}`}
                    aria-pressed={saved}
                    onClick={() => store.toggleWish(p.id)}
                  >
                    <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`More options for ${p.name}`}
                    onClick={() => setMenu(p.id)}
                  >
                    <MoreVertical size={19} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          icon={<Heart size={30} strokeWidth={1.3} />}
          title={tab === 'Saved Items' ? 'Keep your favourites close.' : 'A little inspiration?'}
          description={
            tab === 'Saved Items'
              ? 'Tap the heart on a product to save it here.'
              : 'Products you explore will appear here.'
          }
        />
      )}
      {menu && (
        <Modal title={catalogue.get(menu)!.name} onClose={() => setMenu(null)}>
          <Link className="button full" href={`/product/${menu}`} onClick={() => setMenu(null)}>
            Choose size & shop
          </Link>
          <button
            className="button outline full"
            onClick={() => {
              store.toggleWish(menu);
              setMenu(null);
            }}
          >
            {store.wishlist.some((w) => w.productId === menu)
              ? 'Remove from wishlist'
              : 'Save to wishlist'}
          </button>
        </Modal>
      )}
    </div>
  );
}
