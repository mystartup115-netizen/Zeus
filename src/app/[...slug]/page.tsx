import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import {
  Shop,
  Originals,
  Upcomings,
  Welcome,
} from '@/components/screens/storefront';

import { ComingSoonPage } from '@/components/screens/coming-soon';
import { ProductDetail } from '@/components/screens/product-detail';
import { Cart, Wishlist } from '@/components/screens/cart-wishlist';
import {
  Account,
  SignIn,
  AccountSettings,
  Payments,
  Membership,
  Help,
  About,
  Orders,
} from '@/components/screens/account';
import { Checkout } from '@/components/screens/checkout';
import { Addresses } from '@/components/screens/addresses';
import { getServerProduct } from '@/lib/server-catalogue';
export const dynamic = 'force-dynamic';
const routes: Record<string, React.ReactNode> = {
  shop: <Shop />,
  search: <Shop search />,
  'coming-soon/originals': <ComingSoonPage kind="originals" />,
  'coming-soon/upcomings': <ComingSoonPage kind="upcomings" />,
  'coming-soon/prime': <ComingSoonPage kind="prime" />,
  originals: <Originals />,
  collections: <Originals collectionsPage />,
  upcomings: <Upcomings />,
  cart: <Cart />,
  wishlist: <Wishlist />,
  account: <Account />,
  checkout: <Checkout />,
  welcome: <Welcome />,
  signin: <SignIn />,
  'account/settings': <AccountSettings />,
  'account/addresses': <Addresses />,
  'account/payments': <Payments />,
  'account/membership': <Membership />,
  'account/help': <Help />,
  'account/about': <About />,
  'account/orders': <Orders />,
  'account/orders/demo-001': <Orders detail />,
};
export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const product = slug[0] === 'product' && slug.length === 2 ? await getServerProduct(slug[1]) : undefined;
  return {
    title:
      product?.name ||
      slug[slug.length - 1].replace(/-/g, ' ').replace(/\b\w/g, (s) => s.toUpperCase()),
  };
}
export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join('/');
  if (slug[0] === 'product' && slug.length === 2) {
    const product = await getServerProduct(slug[1]);
    if (!product) notFound();
    return <ProductDetail product={product} />;
  }
  if (!routes[path]) notFound();
  return (
    <Suspense
      fallback={
        <div className="page loading" role="status">
          Loading your next favourite…
        </div>
      }
    >
      {routes[path]}
    </Suspense>
  );
}
