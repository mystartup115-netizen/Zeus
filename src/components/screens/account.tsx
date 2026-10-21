'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowRight,
  BadgeHelp,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Heart,
  Info,
  LogOut,
  MapPin,
  Settings,
  Target,
} from 'lucide-react';
import { brand } from '@/config/brand';
import { useStore } from '@/store/store';
import {
  DemoNote,
  Empty,
  Modal,
  PageHeading,
  Photo,
  Price,
  Wordmark,
} from '@/components/ui/primitives';
import { catalogue } from '@/lib/catalogue-service';
export function Account() {
  const store = useStore();
  const router = useRouter();
  const [logout, setLogout] = useState(false);
  const customer = store.customer;
  const links = [
    { label: 'My Orders', href: '/account/orders', icon: ClipboardList },
    { label: 'Wishlist', href: '/wishlist', icon: Heart },
    { label: 'Addresses', href: '/account/addresses', icon: MapPin },
    { label: 'Payment Methods', href: '/account/payments', icon: CreditCard },
    { label: `${brand.name} Membership`, href: '/account/membership', icon: Target, badge: true },
    { label: 'Help & Support', href: '/account/help', icon: BadgeHelp },
    { label: `About ${brand.name}`, href: '/account/about', icon: Info },
  ];
  return (
    <div className="account-page">
      <header className="profile-header">
        <div className="avatar">
          {customer
            ? customer.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()
            : brand.name.charAt(0)}
        </div>
        <div>
          <h1>{customer?.name || `Welcome to ${brand.name}`}</h1>
          <p>{customer?.email || 'Your next chapter starts here.'}</p>
          <span>LOCAL DEMO PROFILE</span>
        </div>
        <Link href="/account/settings" className="icon-button" aria-label="Account settings">
          <Settings size={20} />
        </Link>
      </header>
      <div className="account-panel">
        <nav aria-label="Account options">
          {links.map(({ label, href, icon: Icon, badge }) => (
            <Link className="account-row" key={href} href={href}>
              <Icon size={21} strokeWidth={1.6} />
              <span>{label}</span>
              {badge ? <small>New</small> : <ChevronRight size={17} />}
            </Link>
          ))}
          {customer ? (
            <button className="account-row logout-row" onClick={() => setLogout(true)}>
              <LogOut size={21} />
              <span>Log Out</span>
            </button>
          ) : (
            <Link className="account-row logout-row" href="/signin">
              <LogOut size={21} />
              <span>Demo sign-in</span>
              <ChevronRight size={17} />
            </Link>
          )}
        </nav>
        <div className="account-footer">
          <div className="mountains" />
          <Wordmark />
          <p>{brand.tagline}</p>
        </div>
      </div>
      {logout && (
        <Modal title="Leave this demo profile?" onClose={() => setLogout(false)}>
          <p>
            Your bag and wishlist remain on this device. You can create a new demo profile any time.
          </p>
          <div className="modal-actions">
            <button className="button outline" onClick={() => setLogout(false)}>
              Stay
            </button>
            <button
              className="button"
              onClick={() => {
                store.setCustomer(null);
                setLogout(false);
                router.push('/signin');
              }}
            >
              Log out
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function SignIn() {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const store = useStore();
  const router = useRouter();
  return (
    <div className="page narrow-page auth-page">
      <PageHeading title={register ? 'Join the movement.' : 'Welcome back.'} back />
      <Wordmark />
      <DemoNote>
        This creates a local demo profile, without a password or server authentication. Use sample
        details.
      </DemoNote>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get('name') || '').trim();
          const email = String(data.get('email') || '').trim();
          if (name.length < 2) {
            setError('Please enter a name with at least two characters.');
            return;
          }
          store.setCustomer({ name, email });
          store.notify('Local demo profile saved.');
          router.push('/account');
        }}
      >
        <label className="field">
          Your name
          <input
            name="name"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            placeholder="Alex Morgan"
          />
        </label>
        <label className="field">
          Email address
          <input
            name="email"
            type="email"
            required
            maxLength={120}
            autoComplete="email"
            placeholder="alex@example.com"
          />
        </label>
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <button className="button full" type="submit">
          {register ? 'Create demo profile' : 'Continue with demo profile'}
          <ArrowRight size={17} />
        </button>
      </form>
      <button className="text-button" onClick={() => setRegister(!register)}>
        {register ? 'Already exploring? Sign in' : 'New here? Create a demo profile'}
      </button>
    </div>
  );
}
export function AccountSettings() {
  const store = useStore();
  const [error, setError] = useState('');
  return (
    <div className="page narrow-page">
      <PageHeading title="Account settings" back />
      <DemoNote />
      <form
        key={store.ready ? 'loaded' : 'loading'}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get('name') || '').trim();
          if (name.length < 2) {
            setError('Please enter at least two characters for your name.');
            return;
          }
          store.setCustomer({ name, email: String(data.get('email') || '').trim() });
          setError('');
          store.notify('Profile saved on this device.');
        }}
      >
        <label className="field">
          Display name
          <input
            name="name"
            defaultValue={store.customer?.name}
            minLength={2}
            maxLength={80}
            required
            autoComplete="name"
          />
        </label>
        <label className="field">
          Email address
          <input
            name="email"
            type="email"
            defaultValue={store.customer?.email}
            maxLength={120}
            required
            autoComplete="email"
          />
        </label>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={store.newsletter}
            onChange={(e) => store.setNewsletter(e.target.checked)}
          />
          <span>
            Interested in collection updates
            <small>Local preference only. This demo sends no email.</small>
          </span>
        </label>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button className="button full" type="submit">
          Save preferences
        </button>
      </form>
      <Link href="/welcome" className="text-link">
        Replay welcome experience <ArrowRight size={15} />
      </Link>
    </div>
  );
}
export function Payments() {
  return (
    <div className="page narrow-page">
      <PageHeading title="Payment Methods" back />
      <DemoNote />
      <div className="payment-placeholder">
        <CreditCard size={35} strokeWidth={1.2} />
        <h2>Payment, thoughtfully connected.</h2>
        <p>
          UPI and cards will be available when our payment partner is connected. This version
          doesn’t collect or store payment credentials.
        </p>
        <Link href="/checkout" className="button">
          Explore demo checkout
        </Link>
      </div>
    </div>
  );
}
export function Membership() {
  return (
    <div className="page narrow-page">
      <PageHeading title={`${brand.name} Membership`} back />
      <div className="membership-card">
        <Target size={30} />
        <p className="eyebrow">THE INNER CIRCLE</p>
        <h2>
          For the ones
          <br />
          who move differently.
        </h2>
        <p>Early access. Considered perks. A shared point of view.</p>
        <span>COMING SOON</span>
      </div>
      <DemoNote>
        Membership is a preview. No paid membership or subscription is available in Version 1.
      </DemoNote>
      <Link className="button outline full" href="/upcomings">
        Explore upcoming drops
      </Link>
    </div>
  );
}
export function Help() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <div className="page narrow-page">
      <PageHeading title="Help & Support" back />
      <h2 className="support-title">Let’s make it simple.</h2>
      {[
        {
          q: 'How does this demo work?',
          a: 'Browse the collection, save favourites, add to your bag and preview checkout. Changes are stored in this browser. Nothing is purchased.',
        },
        {
          q: 'What about shipping and returns?',
          a: 'The sample policy is free shipping from ₹4,999, ₹199 below that, and 14-day returns for unworn items. No orders are physically fulfilled in this demo.',
        },
        {
          q: 'Where is my data saved?',
          a: 'Your cart, profile, addresses and preferences are saved in localStorage on this device. Clearing browser data resets them.',
        },
        {
          q: 'How do I choose my size?',
          a: 'Select an available size on the product page. Footwear uses UK sizes. Greyed-out sizes are unavailable in the mock inventory.',
        },
      ].map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
      <section className="support-form">
        <h2>Still have a question?</h2>
        <p className="small-note">
          Demo form only. Your message is validated here and is not sent or saved.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <label className="field">
            Email address
            <input type="email" required placeholder="you@example.com" autoComplete="email" />
          </label>
          <label className="field">
            Your message
            <textarea
              required
              minLength={10}
              maxLength={1000}
              rows={4}
              placeholder="How can we help?"
            />
          </label>
          <button className="button full" type="submit">
            Preview support request
          </button>
          {submitted && (
            <p className="success-note" role="status">
              Your request is ready. Nothing was sent; support delivery will be connected with the
              backend.
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
export function About() {
  return (
    <div className="page about-page">
      <PageHeading title={`About ${brand.name}`} back />
      <div className="about-image">
        <Photo src="/images/street.webp" alt="Our urban sportswear point of view" />
        <Wordmark />
      </div>
      <div className="about-copy">
        <p className="eyebrow">MORE THAN A BRAND</p>
        <h2>It’s a movement.</h2>
        <p>
          Born from the energy of the court and the rhythm of the city. {brand.name} brings
          sportswear, streetwear and everyday life together through thoughtful essentials.
        </p>
        <p>
          We believe great design belongs in motion. Pieces that feel like you, wherever the day
          takes you.
        </p>
        <p className="small-note">
          {brand.name} is a configurable working brand for this frontend demo. All products,
          reviews, policies and campaign images are illustrative.
        </p>
        <Link href="/originals" className="text-link">
          Discover our Originals <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
export function Orders({ detail = false }: { detail?: boolean }) {
  const product = catalogue.get('legacy-jersey')!;
  return (
    <div className="page narrow-page">
      <PageHeading title={detail ? 'Order details' : 'My Orders'} back />
      <DemoNote>
        This is a sample order for interface preview. It was not placed or paid for by you.
      </DemoNote>
      {detail ? (
        <>
          <div className="order-status">
            <span className="eyebrow">SAMPLE ORDER #Z-DEMO-001</span>
            <h2>Delivered — example</h2>
            <p>12 October 2026</p>
          </div>
          <div className="order-product">
            <Photo src={product.image} alt={product.name} />
            <div>
              <h2>{product.name}</h2>
              <p>Black / Cream · M · Qty 1</p>
              <Price value={product.price} />
            </div>
          </div>
          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>
                <Price value={product.price} />
              </dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>Free</dd>
            </div>
            <div className="total">
              <dt>Sample total</dt>
              <dd>
                <Price value={product.price} />
              </dd>
            </div>
          </dl>
          <div className="sample-address">
            <h3>Example delivery address</h3>
            <p>
              Demo Customer
              <br />
              12 Sample Street, Bengaluru
              <br />
              Karnataka 560001
            </p>
          </div>
          <Link href="/account/help" className="button outline full">
            Help with an order
          </Link>
        </>
      ) : (
        <Link href="/account/orders/demo-001" className="order-card">
          <div className="section-heading">
            <span>#Z-DEMO-001</span>
            <span className="order-tag">Sample</span>
          </div>
          <div className="order-product">
            <Photo src={product.image} alt={product.name} />
            <div>
              <h2>{product.name}</h2>
              <p>12 October 2026 · 1 item</p>
              <Price value={product.price} />
            </div>
            <ChevronRight size={19} />
          </div>
          <p>
            View sample order details <ArrowRight size={14} />
          </p>
        </Link>
      )}
    </div>
  );
}
export function NotFoundView() {
  return (
    <div className="page">
      <Empty
        title="A little off the beaten path."
        description="This page or product doesn’t exist. Let’s get you back to the collection."
        href="/"
        action="Back to Home"
      />
    </div>
  );
}
