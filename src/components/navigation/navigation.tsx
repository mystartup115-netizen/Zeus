'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, Crown, House, ShoppingBag, Star, UserRound } from 'lucide-react';
import { useAuth } from '@/store/auth';
export const destinations = [
  { href: '/', label: 'Home', icon: House },
  { href: '/coming-soon/originals', label: 'Originals', icon: Star },
  { href: '/coming-soon/upcomings', label: 'Upcomings', icon: CalendarDays },
  { href: '/coming-soon/prime', label: 'PRIME', icon: Crown },
  { href: '/account', label: 'My Account', icon: UserRound },
];
const mobileDestinations = [
  { href: '/', label: 'Home', icon: House },
  { href: '/coming-soon/originals', label: 'Originals', icon: Star },
  { href: '/coming-soon/upcomings', label: 'Upcomings', icon: CalendarDays },
  { href: '/coming-soon/prime', label: 'PRIME', icon: Crown },
  { href: '/account', label: 'My Account', icon: UserRound },
];
export function Navigation({ desktop = false }: { desktop?: boolean }) {
  const path = usePathname();
  const { customer, loading } = useAuth();
  return (
    <nav
      className={desktop ? 'desktop-nav' : 'bottom-nav'}
      aria-label={desktop ? 'Desktop primary navigation' : 'Primary navigation'}
    >
      {(desktop ? destinations : mobileDestinations).map(
          ({ href, label, icon: Icon }) => {
        const active =
            href === '/coming-soon/prime'
              ? path === href
              : href === '/account'
                ? path === '/account' ||
                  (path.startsWith('/account/') &&
                    path !== '/account/membership') ||
                  path === '/wishlist'
                : href === '/'
                  ? path === '/' || path === '/shop' || path === '/search'
                  : path === href || path.startsWith(`${href}/`) ||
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
                  active && ['Home', 'Originals', 'PRIME'].includes(label) ? 'currentColor' : 'none'
                }
              />
            </span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
