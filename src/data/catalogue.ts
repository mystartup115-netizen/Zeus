import type { Collection, Product } from '@/types';
const apparel = [
  { size: 'S', stock: 5 },
  { size: 'M', stock: 8 },
  { size: 'L', stock: 4 },
  { size: 'XL', stock: 2 },
  { size: 'XXL', stock: 0 },
];
const shoe = ['6', '7', '8', '9', '10', '11'].map((size) => ({
  size,
  stock: size === '11' ? 0 : 4,
}));
export const products: Product[] = [
  {
    id: 'legacy-jersey',
    name: 'Legacy Jersey',
    category: 'Jerseys',
    collection: 'legacy',
    color: 'Black / Cream',
    price: 8999,
    image: '/images/jersey.webp',
    images: ['/images/jersey.webp', '/images/hero.webp'],
    variants: apparel,
    rating: 4.8,
    reviews: 1240,
    description:
      'Made for the game. Worn beyond it. A relaxed basketball silhouette with breathable mesh and clean contrast piping.',
    material: 'Double-knit recycled polyester. Cold machine wash.',
  },
  {
    id: 'velocity-pro',
    name: 'Velocity Pro Sneaker',
    category: 'Footwear',
    collection: 'velocity',
    color: 'Chalk / Charcoal',
    price: 8499,
    image: '/images/sneaker.webp',
    images: ['/images/sneaker.webp'],
    variants: shoe,
    rating: 4.9,
    reviews: 860,
    description:
      'Everyday momentum. Sculpted cushioning meets tactile suede panels in a sneaker that moves between court and city.',
    material: 'Suede and mesh upper. Rubber outsole. Spot clean.',
  },
  {
    id: 'urban-jacket',
    name: 'Urban Jacket',
    category: 'Jackets',
    collection: 'urban',
    color: 'Black',
    price: 12999,
    image: '/images/jacket.webp',
    images: ['/images/jacket.webp', '/images/street.webp'],
    variants: apparel,
    rating: 4.7,
    reviews: 420,
    description:
      'Your city. Your uniform. A lightweight technical shell with a relaxed fit, adjustable hood and considered details.',
    material: 'Recycled nylon shell. Water repellent finish. Cold wash.',
  },
  {
    id: 'frame-01',
    name: 'Frame 01 Sunglasses',
    category: 'Accessories',
    collection: 'urban',
    color: 'Onyx',
    price: 4999,
    image: '/images/accessories.webp',
    images: ['/images/accessories.webp'],
    variants: [{ size: 'One size', stock: 6 }],
    rating: 4.8,
    reviews: 210,
    description:
      'A timeless angular frame, reworked for everyday life. Lightweight acetate with smoke-tinted lenses.',
    material: 'Acetate frame. UV400 lenses. Includes protective case.',
  },
  {
    id: 'classic-cap',
    name: 'Classic Cap',
    category: 'Accessories',
    collection: 'legacy',
    color: 'Black',
    price: 1999,
    image: '/images/cap.webp',
    images: ['/images/cap.webp'],
    variants: [{ size: 'One size', stock: 8 }],
    rating: 4.7,
    reviews: 180,
    description:
      'An everyday original. A soft six-panel crown, curved brim and adjustable fit. Quiet detail, lasting character.',
    material: '100% cotton twill. Adjustable rear strap. Hand wash cold.',
  },
  {
    id: 'noir-01',
    name: 'Noir 01 Eau de Parfum',
    category: 'Fragrance',
    collection: 'noir',
    color: '50 ml',
    price: 3999,
    image: '/images/fragrance.webp',
    images: ['/images/fragrance.webp'],
    variants: [{ size: '50 ml', stock: 3 }],
    rating: 4.8,
    reviews: 95,
    description:
      'A signature after dark. An understated blend of cedar, amber and soft spice, made to linger.',
    material:
      'Illustrative fragrance product. Composition and regulatory details require verification before real sale.',
  },
];
export const collections: Collection[] = [
  {
    id: 'legacy',
    name: 'The Legacy Series',
    segment: 'Sports',
    tagline: 'Inspired by greatness.',
    image: '/images/hero.webp',
  },
  {
    id: 'velocity',
    name: 'Velocity Series',
    segment: 'Lifestyle',
    tagline: 'Performance meets style.',
    image: '/images/sneaker.webp',
  },
  {
    id: 'urban',
    name: 'Urban Series',
    segment: 'Street',
    tagline: 'Built for the streets.',
    image: '/images/street.webp',
  },
];
export const categories = ['All', 'Jerseys', 'Footwear', 'Jackets', 'Accessories'];
export const drops = [
  {
    id: 'afterhours',
    name: 'After Hours',
    date: '2026-11-14T12:00:00+05:30',
    image: '/images/street.webp',
    description: 'Technical layers. A new uniform for the city after dark.',
    price: 'From ₹9,999',
  },
  {
    id: 'court',
    name: 'Court Culture Vol. 02',
    date: '2026-12-05T12:00:00+05:30',
    image: '/images/hero.webp',
    description: 'The next chapter of our basketball-inspired essentials.',
    price: 'From ₹7,999',
  },
];
