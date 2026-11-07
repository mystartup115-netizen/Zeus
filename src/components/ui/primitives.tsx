'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { money } from '@/lib/commerce';
export function Wordmark({ className = '' }: { className?: string }) {
  return brand.logo ? (
    <img src={brand.logo} alt={brand.name} className={`logo-image ${className}`} />
  ) : (
    <span className={`wordmark ${className}`} role="img" aria-label={brand.name}>
      {brand.name === 'CLUBSIDE' ? (
        <>
          <span className="wordmark-solid" aria-hidden="true">CLUB</span>
          <span className="wordmark-outline" aria-hidden="true">SIDE</span>
        </>
      ) : brand.name}
    </span>
  );
}
export function Photo({
  src,
  alt,
  className = '',
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <img
      src={failed ? '/images/fallback.svg' : src}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}
export function Price({ value }: { value: number }) {
  return <span className="price">{money(value)}</span>;
}
export function Back({ fallback = '/' }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      className="icon-button"
      aria-label="Go back"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
    >
      <ArrowLeft size={21} />
    </button>
  );
}
export function PageHeading({
  title,
  back = false,
  children,
}: {
  title: string;
  back?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      {back && <Back />}
      <h1>{title}</h1>
      <div className="heading-actions">{children}</div>
    </header>
  );
}
export function Pills({
  values,
  value,
  onChange,
}: {
  values: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="pills" aria-label="Filter">
      {values.map((v) => (
        <button
          key={v}
          aria-pressed={v === value}
          className={v === value ? 'active' : ''}
          onClick={() => onChange(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
export function Empty({
  title,
  description,
  href = '/shop',
  action = 'Explore the collection',
  icon,
}: {
  title: string;
  description: string;
  href?: string;
  action?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon ?? <ShoppingBag size={30} strokeWidth={1.3} />}</div>
      <h2>{title}</h2>
      <p>{description}</p>
      <Link href={href} className="button">
        {action}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function DemoNote({ children }: { children?: ReactNode }) {
  return (
    <div className="demo-note">
      <span className="eyebrow">FRONTEND DEMO</span>
      <p>
        {children ??
          'This feature is a preview. Its data stays in this browser; no real order or payment is created.'}
      </p>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    const previous = document.activeElement as HTMLElement;
    el?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el?.close();
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      aria-labelledby="modal-title"
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return;
        const controls = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]',
          ),
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content">
        <div className="section-heading">
          <h2 id="modal-title">{title}</h2>
          <button onClick={onClose} className="icon-button" aria-label="Close dialog">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
