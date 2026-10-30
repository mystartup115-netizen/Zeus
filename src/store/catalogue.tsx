'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Collection, Product } from '@/types';
import { catalogueApi, type ProductPage, type ProductQuery } from '@/lib/catalogue-service';
type CatalogueState = { products: Product[]; collectionItems: Collection[]; categories: string[]; loading: boolean; error: string };
const empty: CatalogueState = { products: [], collectionItems: [], categories: ['All'], loading: true, error: '' };
const Context = createContext<(CatalogueState & { retry: () => void }) | null>(null);
export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(empty);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState((old) => ({ ...old, loading: true, error: '' }));
    async function load() {
      const [first, collectionItems, categories] = await Promise.all([
        catalogueApi.list({ limit: 50 }, controller.signal), catalogueApi.collections(controller.signal), catalogueApi.categories(controller.signal),
      ]);
      const products = [...first.items];
      for (let page = 2; page <= first.pagination.totalPages; page++) {
        products.push(...(await catalogueApi.list({ page, limit: 50 }, controller.signal)).items);
      }
      const names = new Set(categories.map((c) => c.name));
      // Keep the established navigation order; append new database categories afterwards.
      const ordered = ['Jerseys', 'Footwear', 'Jackets', 'Accessories'].filter((name) => names.delete(name));
      if (!controller.signal.aborted) setState({ products, collectionItems, categories: ['All', ...ordered, ...names], loading: false, error: '' });
    }
    void load().catch((error: Error) => {
      if (!controller.signal.aborted) setState((old) => ({ ...old, loading: false, error: error.message }));
    });
    return () => controller.abort();
  }, [attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return <Context.Provider value={{ ...state, retry }}>{children}</Context.Provider>;
}
export function useCatalogue() {
  const state = useContext(Context);
  if (!state) throw new Error('CatalogueProvider is required');
  return useMemo(() => ({
    ...state,
    list: () => state.products,
    get: (id: string) => state.products.find((p) => p.id === id),
    collections: () => state.collectionItems,
  }), [state]);
}
export function useProductSearch(query: ProductQuery, enabled: boolean) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<{ data: ProductPage | null; loading: boolean; error: string; key: string }>({ data: null, loading: true, error: '', key: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '', key });
    const timer = setTimeout(() => {
      void catalogueApi.list(JSON.parse(key), controller.signal).then((data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: '', key });
      }).catch((error: Error) => {
        if (!controller.signal.aborted) setState({ data: null, loading: false, error: error.message, key });
      });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, enabled, attempt]);
  return { ...state, loading: enabled && (state.loading || state.key !== key), retry: () => setAttempt((n) => n + 1) };
}
export function CatalogueStatus() {
  const { loading, error, retry, products } = useCatalogue();
  if (loading) return <p className="small-note" role="status">Loading the collection…</p>;
  if (error) return <div className="small-note" role="alert"><p>{error}</p><button className="button outline" onClick={retry}>Try again</button></div>;
  if (!products.length) return <p className="small-note">The collection is currently empty. Please check back soon.</p>;
  return null;
}
