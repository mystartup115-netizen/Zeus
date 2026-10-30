import { cache } from 'react';
import type { Product } from '@/types';
export const getServerProduct = cache(async (id: string): Promise<Product | null> => {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return null;
  if (!process.env.BACKEND_URL) throw new Error('Catalogue service is not configured.');
  const response = await fetch(new URL(`/api/v1/products/${encodeURIComponent(id)}`, process.env.BACKEND_URL), { cache: 'no-store', signal: AbortSignal.timeout(60_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Catalogue temporarily unavailable. Please try again.');
  const body = await response.json();
  if (!body.success || !body.data) throw new Error('Catalogue temporarily unavailable.');
  return body.data;
});
