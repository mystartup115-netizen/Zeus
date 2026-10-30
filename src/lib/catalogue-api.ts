import type { Collection, Product } from '@/types';
import { apiRequest } from './api-client';
export interface ProductPage { items: Product[]; pagination: { page: number; limit: number; total: number; totalPages: number } }
export interface ProductQuery { query?: string; category?: string; collection?: string; page?: number; limit?: number }
export const catalogueApi = {
  list: ({ query = '', category = 'All', collection = '', page = 1, limit = 12 }: ProductQuery = {}, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (query) params.set('q', query);
    if (category !== 'All') params.set('category', category);
    if (collection) params.set('collection', collection);
    return apiRequest<ProductPage>(`/products?${params}`, { signal });
  },
  get: (id: string, signal?: AbortSignal) => apiRequest<Product>(`/products/${encodeURIComponent(id)}`, { signal }),
  collections: async (signal?: AbortSignal) => (await apiRequest<{ items: Collection[] }>('/collections', { signal })).items,
  categories: async (signal?: AbortSignal) => (await apiRequest<{ items: { name: string; productCount: number }[] }>('/categories', { signal })).items,
};
