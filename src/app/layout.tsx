import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/store/store';
import { CatalogueProvider } from '@/store/catalogue';
import { AuthProvider } from '@/store/auth';
import { Shell } from '@/components/layout/shell';
import { brand } from '@/config/brand';
import './globals.css';
export const metadata: Metadata = {
  title: { default: `${brand.name} — ${brand.tagline}`, template: `%s | ${brand.name}` },
  description: `Sportswear, streetwear and lifestyle. Explore the first collection from ${brand.name}. Frontend demonstration.`,
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <CatalogueProvider><AuthProvider><StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider></AuthProvider></CatalogueProvider>
      </body>
    </html>
  );
}
