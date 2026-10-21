'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Heart, Share2, ShieldCheck, Star, Truck } from 'lucide-react';
import type { Product } from '@/types';
import { useStore } from '@/store/store';
import { Back, Photo, Price } from '@/components/ui/primitives';
export function ProductDetail({ product }: { product: Product }) {
  const store = useStore();
  const router = useRouter();
  const gallery = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(product.variants.length === 1 ? product.variants[0].size : '');
  const [slide, setSlide] = useState(0);
  const [error, setError] = useState('');
  const saved = store.wishlist.some((w) => w.productId === product.id);
  const { view } = store;
  useEffect(() => {
    if (store.ready) view(product.id);
  }, [product.id, view, store.ready]);
  const purchase = (buy = false) => {
    if (!size) {
      setError('Please choose your size.');
      return;
    }
    if (store.add(product.id, size)) {
      setError('');
      if (buy) router.push('/checkout');
    }
  };
  const share = async () => {
    try {
      if (navigator.share)
        await navigator.share({ title: product.name, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        store.notify('Product link copied.');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        store.notify('Sharing is unavailable. You can copy the URL from your browser.');
    }
  };
  return (
    <article className="product-detail">
      <div className="product-visual">
        <div className="product-controls">
          <Back fallback="/shop" />
          <div>
            <button
              className={`icon-button ${saved ? 'saved' : ''}`}
              onClick={() => store.toggleWish(product.id)}
              aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={saved}
            >
              <Heart size={23} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button className="icon-button" aria-label="Share product" onClick={share}>
              <Share2 size={22} />
            </button>
          </div>
        </div>
        <div
          className="product-gallery"
          ref={gallery}
          tabIndex={0}
          role="region"
          aria-label="Product image gallery"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              gallery.current?.scrollBy({
                left: gallery.current.clientWidth * (e.key === 'ArrowRight' ? 1 : -1),
                behavior: 'smooth',
              });
            }
          }}
          onScroll={(e) =>
            setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
        >
          {product.images.map((src, i) => (
            <div className="gallery-slide" key={src}>
              <Photo
                src={src}
                alt={`${product.name} — ${i === 0 ? 'product view' : 'campaign styling'}`}
                priority={i === 0}
              />
            </div>
          ))}
        </div>
        <div className="gallery-dots" aria-label="Product images">
          {product.images.map((_, i) => (
            <button
              key={i}
              onClick={() =>
                gallery.current?.scrollTo({
                  left: gallery.current.clientWidth * i,
                  behavior: 'smooth',
                })
              }
              aria-label={`Show image ${i + 1}`}
              aria-current={i === slide}
              className={i === slide ? 'active' : ''}
            />
          ))}
        </div>
      </div>
      <div className="product-information">
        <p className="eyebrow desktop-only">THE {product.collection.toUpperCase()} SERIES</p>
        <h1>{product.name}</h1>
        <p className="product-meta">
          {product.category} <span>/</span> {product.color}
        </p>
        <Price value={product.price} />
        <div className="rating">
          <Star size={15} fill="currentColor" />
          <strong>{product.rating}</strong>
          <span>({product.reviews.toLocaleString('en-IN')} demo reviews)</span>
        </div>
        <fieldset className="size-field">
          <legend>{product.category === 'Footwear' ? 'Size (UK)' : 'Size'}</legend>
          <div className="size-options">
            {product.variants.map((v) => (
              <button
                key={v.size}
                disabled={!v.stock}
                title={!v.stock ? 'Out of stock' : undefined}
                aria-pressed={size === v.size}
                className={size === v.size ? 'active' : ''}
                onClick={() => {
                  setSize(v.size);
                  setError('');
                }}
              >
                {v.size}
              </button>
            ))}
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </fieldset>
        <div className="purchase-buttons">
          <button className="button" onClick={() => purchase()}>
            Add to Cart
          </button>
          <button className="button outline" onClick={() => purchase(true)}>
            Buy Now
          </button>
        </div>
        <p className="tax-note">Inclusive of all taxes. Free shipping on orders ₹4,999+.</p>
        <div className="product-benefits">
          <span>
            <Truck size={18} /> Free shipping
          </span>
          <span>
            <ShieldCheck size={18} /> Considered quality
          </span>
        </div>
        <details open>
          <summary>The details</summary>
          <p>{product.description}</p>
        </details>
        <details>
          <summary>Materials & care</summary>
          <p>{product.material}</p>
        </details>
        <details>
          <summary>Delivery & returns</summary>
          <p>
            Demo policy: delivery in 4–7 working days; unworn items returnable within 14 days. No
            physical orders are fulfilled by this frontend.
          </p>
        </details>
        <Link className="text-link wishlist-link" href="/wishlist">
          View your wishlist <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}
