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
import { useCatalogue, CatalogueStatus } from '@/store/catalogue';
import { useAuth } from '@/store/auth';
export function Account() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const store = useStore();
  const router = useRouter();
  const [logout, setLogout] = useState(false);
  const customer = auth.customer;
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
          <span>{auth.loading ? 'CHECKING SESSION' : customer ? 'CUSTOMER ACCOUNT' : 'NOT SIGNED IN'}</span>
        </div>
        <Link href="/account/settings" className="icon-button" aria-label="Account settings">
          <Settings size={20} />
        </Link>
      </header>
      <div className="account-panel">
        <CatalogueStatus />
        {(error || auth.error) && <p className="field-error" role="alert">{error || auth.error}<button className="text-button" onClick={() => void auth.refresh()}>Retry session check</button></p>}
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
              <span>Sign in</span>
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
        <Modal title="Log out of your account?" onClose={() => setLogout(false)}>
          <p>
            Your bag and wishlist remain in this browser. Your server session will be ended.
          </p>
          <div className="modal-actions">
            <button className="button outline" onClick={() => setLogout(false)}>
              Stay
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true); setError('');
                try { await auth.logout(); setLogout(false); router.push('/signin'); }
                catch (err) { setError((err as Error).message); setLogout(false); }
                finally { setBusy(false); }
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
  const [busy, setBusy] = useState(false);
  const auth = useAuth();
  const store = useStore();
  const router = useRouter();
  return (
    <div className="page narrow-page auth-page">
      <PageHeading title={register ? 'Join the movement.' : 'Welcome back.'} back />
      <Wordmark />
      <p className="small-note">{register ? `Create your ${brand.name} customer account.` : `Sign in securely to your ${brand.name} account.`}</p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const email = String(data.get('email') || '').trim();
        const password = String(data.get('password') || '');
        setBusy(true); setError('');
        try {
          if (register) await auth.register({ name: String(data.get('name') || '').trim(), email, password });
          else await auth.login({ email, password });
          form.reset(); store.notify(register ? 'Account created.' : 'Welcome back.'); router.replace('/account');
        } catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
      }}>
        {register && <label className="field">Your name<input name="name" required maxLength={80} autoComplete="name" placeholder="Your name" /></label>}
        <label className="field">Email address<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
        <label className="field">Password<input name="password" type="password" required minLength={register ? 10 : 1} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} /></label>
        {register && <p className="small-note">Use 10–128 characters. Password recovery is not available yet.</p>}
        {error && <p role="alert" className="field-error">{error}</p>}
        <button className="button full" type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
      </form>
      <button className="text-button" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
    </div>
  );
}
export function AccountSettings() {
  const store = useStore();
  const auth = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [busy, setBusy] = useState(false);
  if (auth.loading) return <div className="page narrow-page"><PageHeading title="Account settings" back /><p role="status">Checking your session…</p></div>;
  if (!auth.customer) return <div className="page narrow-page"><PageHeading title="Account settings" back />{auth.error && <p role="alert">{auth.error}</p>}<Empty title="Sign in to manage your account." description="Your session may have expired. Please sign in again." href="/signin" action="Sign in" /></div>;
  return (
    <div className="page narrow-page">
      <PageHeading title="Account settings" back />
      <form key={auth.customer.name} onSubmit={async (e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get('name') || '').trim();
        setBusy(true); setError('');
        try { await auth.updateName(name); store.notify('Profile updated.'); }
        catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
      }}>
        <label className="field">Display name<input name="name" defaultValue={auth.customer.name} maxLength={80} required autoComplete="name" /></label>
        <label className="field">Email address<input type="email" value={auth.customer.email} readOnly autoComplete="email" /></label>
        <p className="small-note">Email changes and verification are not available yet.</p>
        <label className="checkbox-field"><input type="checkbox" checked={store.newsletter} onChange={(e) => store.setNewsletter(e.target.checked)} /><span>Interested in collection updates<small>Browser-local preference only. No email is sent.</small></span></label>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button className="button full" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
      <section className="support-form">
        <h2>Change password</h2>
        <p className="small-note">Changing your password signs you out on every device.</p>
        <form onSubmit={async (e) => {
          e.preventDefault(); const form = e.currentTarget; const data = new FormData(form);
          const current = String(data.get('currentPassword') || ''); const next = String(data.get('newPassword') || '');
          if (next !== data.get('confirmPassword')) { setPasswordError('The new passwords do not match.'); return; }
          setBusy(true); setPasswordError('');
          try { await auth.changePassword(current, next); form.reset(); store.notify('Password changed. Please sign in again.'); router.replace('/signin'); }
          catch (err) { setPasswordError((err as Error).message); }
          finally { setBusy(false); }
        }}>
          <label className="field">Current password<input name="currentPassword" type="password" required maxLength={128} autoComplete="current-password" /></label>
          <label className="field">New password<input name="newPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label>
          <label className="field">Confirm new password<input name="confirmPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label>
          {passwordError && <p className="field-error" role="alert">{passwordError}</p>}
          <button className="button full" type="submit" disabled={busy}>Change password</button>
        </form>
      </section>
      <Link href="/welcome" className="text-link">Replay welcome experience <ArrowRight size={15} /></Link>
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
          a: 'Your account and secure sessions are stored on the server. Your cart, wishlist, addresses and reminder preferences stay in this browser.',
        },
        {
          q: 'How do I choose my size?',
          a: 'Select an available size on the product page. Footwear uses UK sizes. Greyed-out sizes are unavailable in the current catalogue.',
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
  const catalogue = useCatalogue();
  const product = catalogue.get('legacy-jersey');
  if (!product) return <div className="page"><PageHeading title="My Orders" back /><CatalogueStatus /><p className="small-note">Orders are not implemented yet.</p></div>;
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
