'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Bell, Check, ChevronRight, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { brand } from '@/config/brand';
import { drops } from '@/data/catalogue';
import { useCatalogue, useProductSearch, CatalogueStatus } from '@/store/catalogue';
import { useStore } from '@/store/store';
import { HomeHeader } from '@/components/layout/shell';
import { Empty, PageHeading, Photo, Pills, Wordmark } from '@/components/ui/primitives';
import { ProductGrid } from '@/components/product/product-card';
import { CollectionBanner } from '@/components/product/collection-banner';

export function Home() {
  const catalogue = useCatalogue();
  const categories = catalogue.categories;
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    try {
      if (!sessionStorage.getItem('zeus-welcomed')) setWelcome(true);
    } catch {
      /* Welcome remains available at /welcome. */
    }
  }, []);
  const dismiss = () => {
    try {
      sessionStorage.setItem('zeus-welcomed', '1');
    } catch {}
    setWelcome(false);
  };
  if (welcome) return <Welcome onContinue={dismiss} />;
  const products = catalogue.list();
  return (
    <div className="home-page page">
      <HomeHeader />
      <div className="home-editorial">
        <section className="hero">
          <Photo
            src={brand.hero.image}
            alt="Model wearing the Legacy basketball jersey on an outdoor court"
            priority
          />
          <div className="hero-shade" />
          <div className="hero-copy">
            <p className="eyebrow">{brand.hero.eyebrow}</p>
            <h1>{brand.hero.title}</h1>
            <p>{brand.hero.description}</p>
            <Link className="button light" href={`/shop?collection=${brand.hero.collection}`}>
              Shop Now <ArrowRight size={17} />
            </Link>
          </div>
          <span className="hero-edition">THE LEGACY SERIES / 001</span>
        </section>
        <aside className="desktop-editorial">
          <span className="eyebrow">THE EVERYDAY, REDEFINED</span>
          <h2>
            Made to move.
            <br />
            Built to belong.
          </h2>
          <p>From the court to the concrete. Discover a new generation of essentials.</p>
          <Link href="/originals" className="text-link">
            Meet the Originals <ArrowRight size={17} />
          </Link>
        </aside>
      </div>
      <div className="category-shortcuts">
        {categories.map((category) => (
          <Link href={`/shop${category === 'All' ? '' : `?category=${category}`}`} key={category}>
            <div>
              <Photo src={(category === 'All' ? products.find((p) => p.category === 'Jackets') : products.find((p) => p.category === category))?.image || '/images/fallback.svg'} alt="" />
            </div>
            <span>{category}</span>
          </Link>
        ))}
      </div>
      <section className="featured-section">
        <div className="section-heading">
          <h2>Featured</h2>
          <Link href="/shop?view=products">
            View All <ArrowRight size={14} />
          </Link>
        </div>
        <CatalogueStatus />
        <ProductGrid products={products.slice(0, 3)} compact />
      </section>
      <section className="home-collection">
        <div className="section-heading">
          <h2>Find your uniform</h2>
          <Link href="/collections">
            Collections <ArrowRight size={14} />
          </Link>
        </div>
        {catalogue.collections().find((c) => c.id === 'urban') && <CollectionBanner collection={catalogue.collections().find((c) => c.id === 'urban')!} />}
      </section>
      <p className="brand-footnote">{brand.subtitle}</p>
    </div>
  );
}
export function Welcome({ onContinue }: { onContinue?: () => void }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const proceed = () => {
    setLeaving(true);
    try {
      sessionStorage.setItem('zeus-welcomed', '1');
    } catch {}
    setTimeout(() => (onContinue ? onContinue() : router.replace('/')), 250);
  };
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem('zeus-welcomed', '1');
      } catch {}
      onContinue ? onContinue() : router.replace('/');
    }, 4500);
    return () => clearTimeout(timer);
  }, [onContinue, router]);
  return (
    <section
      className={`welcome ${leaving ? 'leaving' : ''}`}
      aria-label={`Welcome to ${brand.name}`}
    >
      <Photo
        src="/images/street.webp"
        alt="Streetwear campaign in a concrete city landscape"
        priority
      />
      <div className="welcome-shade" />
      <div className="welcome-brand">
        <Wordmark />
        <p>{brand.subtitle}</p>
      </div>
      <div className="welcome-bottom">
        <p>
          More than a brand.
          <br />
          It’s a movement.
        </p>
        <button onClick={proceed}>
          Enter {brand.name} <ArrowRight size={16} />
        </button>
        <div className="progress-track">
          <span />
        </div>
      </div>
    </section>
  );
}
const banners = [
  {
    name: 'Sportswear',
    description: 'Jerseys, training wear, team hits',
    image: '/images/hero.webp',
    category: 'Jerseys',
    dark: true,
  },
  {
    name: 'Streetwear',
    description: 'Hoodies, jackets, everyday layers',
    image: '/images/street.webp',
    category: 'Jackets',
    dark: true,
  },
  {
    name: 'Footwear',
    description: 'Sneakers & sports shoes',
    image: '/images/sneaker.webp',
    category: 'Footwear',
    dark: false,
  },
  {
    name: 'Accessories',
    description: 'The details make the difference',
    image: '/images/accessories.webp',
    category: 'Accessories',
    dark: false,
  },
  {
    name: 'Fragrance',
    description: 'Your everyday signature',
    image: '/images/fragrance.webp',
    category: 'Fragrance',
    dark: false,
  },
];
export function Shop({ search = false }: { search?: boolean }) {
  const catalogue = useCatalogue();
  const categories = catalogue.categories;
  const params = useSearchParams();
  const router = useRouter();
  const category = params.get('category') || 'All';
  const collection = params.get('collection') || '';
  const query = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.get('limit')) || 12));
  const [input, setInput] = useState(query);
  useEffect(() => setInput(query), [query]);
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    value ? next.set(key, value) : next.delete(key);
    if (key === 'category') next.delete('collection');
    if (key !== 'page') next.delete('page');
    router.replace(`${search ? '/search' : '/shop'}?${next}`, { scroll: false });
  };
  const showProducts =
    search || !!query || category !== 'All' || !!collection || params.get('view') === 'products';
  const results = useProductSearch({ query, category, collection, page, limit }, showProducts);
  const filtered = results.data?.items || [];
  const pagination = results.data?.pagination;
  const collectionInfo = catalogue.collections().find((c) => c.id === collection);
  return (
    <div className="page shop-page">
      <PageHeading
        title={collectionInfo?.name || (search ? 'Search' : 'Shop')}
        back={search || !!collection}
      />
      <form
        className="search-box"
        onSubmit={(e) => {
          e.preventDefault();
          change('q', input);
        }}
      >
        <Search size={18} />
        <input
          aria-label="Search catalogue"
          placeholder="Search for products, series, or more..."
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            change('q', e.target.value);
          }}
        />
        {input && (
          <button
            type="button"
            className="icon-button small"
            aria-label="Clear search"
            onClick={() => {
              setInput('');
              change('q', '');
            }}
          >
            <X size={15} />
          </button>
        )}
      </form>
      <Pills values={categories} value={category} onChange={(value) => change('category', value)} />
      {showProducts ? (
        <>
          <div className="results-heading">
            <p>
              {pagination?.total ?? 0} {pagination?.total === 1 ? 'piece' : 'pieces'}
              {query && <> for “{query}”</>}
            </p>
            <button className="text-button" onClick={() => router.push('/shop')}>
              Reset filters
            </button>
          </div>
          {results.loading ? <p role="status">Loading products…</p> : results.error ? <div role="alert"><p>{results.error}</p><button className="button outline" onClick={results.retry}>Try again</button></div> : filtered.length ? (
            <ProductGrid products={filtered} />
          ) : (
            <Empty
              title={
                category === 'Fragrance' ? 'A new signature is coming.' : 'No matches just yet.'
              }
              description={
                category === 'Fragrance'
                  ? 'Our fragrance collection is in development. Explore the upcoming drops in the meantime.'
                  : 'Try a different name or category to find your next essential.'
              }
              href={category === 'Fragrance' ? '/upcomings' : '/shop'}
              action={category === 'Fragrance' ? 'Explore upcoming drops' : 'Browse all categories'}
            />
          )}
          {!results.loading && pagination && pagination.totalPages > 1 && <nav className="section-heading" aria-label="Product pages">
            <button className="button outline" disabled={page <= 1} onClick={() => change('page', String(page - 1))}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button className="button outline" disabled={page >= pagination.totalPages} onClick={() => change('page', String(page + 1))}>Next</button>
          </nav>}
        </>
      ) : (
        <div className="category-banners">
          {banners.map((b) => (
            <Link
              href={`/shop?category=${b.category}`}
              key={b.name}
              className={`category-banner ${b.dark ? 'dark' : ''}`}
            >
              <Photo src={b.image} alt="" />
              <div className="category-banner-shade" />
              <div>
                <h2>{b.name}</h2>
                <p>{b.description}</p>
              </div>
              <ChevronRight size={21} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
export function Originals({ collectionsPage = false }: { collectionsPage?: boolean }) {
  const catalogue = useCatalogue();
  const [segment, setSegment] = useState('All');
  const collections = catalogue
    .collections()
    .filter((c) => segment === 'All' || c.segment === segment);
  return (
    <div className="page originals-page">
      <PageHeading title={collectionsPage ? 'Collections' : 'Originals'} back={collectionsPage}>
        <Link href="/search" className="icon-button" aria-label="Search collections">
          <Search size={21} />
        </Link>
      </PageHeading>
      {!collectionsPage && (
        <div className="originals-intro">
          <p className="eyebrow">DESIGNED HERE. WORN EVERYWHERE.</p>
          <p>Our perspective. Your expression.</p>
        </div>
      )}
      <Pills
        values={['All', 'Sports', 'Street', 'Lifestyle']}
        value={segment}
        onChange={setSegment}
      />
      <div className="collection-list">
        <CatalogueStatus />
        {collections.map((collection) => (
          <CollectionBanner key={collection.id} collection={collection} />
        ))}
      </div>
      {!collectionsPage && (
        <section className="originals-products">
          <div className="section-heading">
            <h2>The essentials</h2>
            <Link href="/shop?view=products">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <ProductGrid
            compact
            products={catalogue
              .list()
              .filter((p) => segment === 'All' || collections.some((c) => c.id === p.collection))
              .slice(0, 3)}
          />
        </section>
      )}
    </div>
  );
}
export function Upcomings() {
  const store = useStore();
  return (
    <div className="page">
      <PageHeading title="Upcomings" />
      <div className="upcoming-intro">
        <p className="eyebrow">WHAT’S NEXT</p>
        <h2>Stay one step ahead.</h2>
        <p>New ideas. Limited drops. Your next obsession.</p>
      </div>
      <div className="drop-grid">
        {drops.map((drop) => {
          const saved = store.reminders.includes(drop.id);
          return (
            <article className="drop-card" key={drop.id}>
              <div className="drop-image">
                <Photo src={drop.image} alt={drop.name} />
                <span className="drop-label">COMING SOON</span>
              </div>
              <div className="drop-info">
                <time dateTime={drop.date}>
                  {new Intl.DateTimeFormat('en-IN', {
                    dateStyle: 'long',
                    timeZone: 'Asia/Kolkata',
                  }).format(new Date(drop.date))}{' '}
                  · 12 PM IST
                </time>
                <h2>{drop.name}</h2>
                <p>{drop.description}</p>
                <div className="drop-bottom">
                  <span>{drop.price}</span>
                  <button
                    className={`button ${saved ? 'outline' : ''}`}
                    onClick={() => {
                      store.toggleReminder(drop.id);
                      store.notify(
                        saved
                          ? 'Reminder preference removed.'
                          : 'Saved on this device. No notification will be sent in this demo.',
                      );
                    }}
                  >
                    {saved ? <Check size={16} /> : <Bell size={16} />}
                    {saved ? 'Saved' : 'Remind me'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="small-note">
        Dates and previews are illustrative. Reminder preferences stay on this device; this demo
        does not send notifications.
      </p>
    </div>
  );
}
