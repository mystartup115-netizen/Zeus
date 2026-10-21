import { collections, products } from '@/data/catalogue';
/** Single mock data boundary. Replace this adapter with your API client. */
export const catalogue = {
  list: ({ query = '', category = 'All', collection = '' } = {}) =>
    products.filter(
      (p) =>
        (category === 'All' || p.category === category) &&
        (!collection || p.collection === collection) &&
        `${p.name} ${p.category} ${p.color}`.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  get: (id: string) => products.find((p) => p.id === id),
  collections: () => collections,
};
