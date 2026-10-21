'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, ShoppingBag } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigation } from '@/components/navigation/navigation';
import { Wordmark } from '@/components/ui/primitives';
import { useStore } from '@/store/store';
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { notice, storageError } = useStore();
  const focused =
    path.startsWith('/product/') ||
    path === '/checkout' ||
    path === '/welcome' ||
    path === '/signin';
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {path !== '/welcome' && (
        <div className="desktop-header">
          <Link href="/" aria-label="Home">
            <Wordmark />
          </Link>
          <Navigation desktop />
          <Link href="/search" className="icon-button" aria-label="Search">
            <Search size={21} />
          </Link>
        </div>
      )}
      <main id="main" className={`app-main ${focused ? 'focused' : ''}`}>
        {storageError && (
          <p className="storage-warning" role="status">
            Browser storage is unavailable or was reset. Your changes may not survive a reload.
          </p>
        )}
        {children}
      </main>
      {!focused && <Navigation />}
      <div className={`toast ${notice ? 'visible' : ''}`} role="status" aria-live="polite">
        {notice}
      </div>
    </>
  );
}
export function HomeHeader() {
  return (
    <header className="home-header">
      <Link href="/" aria-label="Home">
        <Wordmark />
      </Link>
      <div>
        <Link href="/search" className="icon-button" aria-label="Search products">
          <Search size={22} />
        </Link>
        <Link href="/cart" className="icon-button" aria-label="Open bag">
          <ShoppingBag size={22} />
        </Link>
      </div>
    </header>
  );
}
