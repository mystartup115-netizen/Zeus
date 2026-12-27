'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, Crown, House, ShoppingBag, Star, UserRound } from 'lucide-react';
import { useStore } from '@/store/store';
import { useAuth } from '@/store/auth';
export const destinations = [
  { href: '/', label: 'Home', icon: House },
  { href: '/originals', label: 'Originals', icon: Star },
  { href: '/upcomings', label: 'Upcomings', icon: CalendarDays },
  { href: '/account/membership', label: 'Member', icon: Crown },
  { href: '/account', label: 'My Account', icon: UserRound },
];
const mobileDestinations = [
  { href: '/', label: 'Home', icon: House },
  { href: '/originals', label: 'Originals', icon: Star },
  { href: '/upcomings', label: 'Upcomings', icon: CalendarDays },
  { href: '/account/membership', label: 'Member', icon: Crown },
  { href: '/account', label: 'My Account', icon: UserRound },
];
export function Navigation({ desktop = false }: { desktop?: boolean }) {
  const path = usePathname();
  const { cart } = useStore();
  const { customer, loading } = useAuth();
  const count = cart.reduce((n, i) => n + i.quantity, 0);
  return (
    <nav
      className={desktop ? 'desktop-nav' : 'bottom-nav'}
      aria-label={desktop ? 'Desktop primary navigation' : 'Primary navigation'}
    >
      {(desktop ? destinations : mobileDestinations).map(
          ({ href, label, icon: Icon }) => {
        const active =
          href === '/account/membership'
              ? path === '/account/membership'
              : href === '/account'
                ? path === '/account' ||
                  (path.startsWith('/account/') &&
                    path !== '/account/membership') ||
                  path === '/wishlist'
                  : href === '/'
                    ? path === '/' || path === '/shop' || path === '/search'
                    : path.startsWith(href) ||
                      (href === '/originals' && path === '/collections');
        return (
          <Link
            key={href}
            href={href}
            className={active ? 'active' : ''}
            aria-current={active ? 'page' : undefined}
            aria-label={href === '/account' ? `My Account — ${loading ? 'checking session' : customer ? `signed in as ${customer.name}` : 'sign in'}` : undefined}
          >
            <span className="nav-icon">
              <Icon
                size={21}
                strokeWidth={active ? 2.4 : 1.6}
                fill={
                  active && ['Home', 'Originals', 'Cart'].includes(label) ? 'currentColor' : 'none'
                }
              />
              {href === '/cart' && count > 0 && (
                <span className="badge" aria-label={`${count} items`}>
                  {count}
                </span>
              )}
            </span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
