// Converts database rows into the exact shapes the Next.js frontend already uses
// (src/types/index.ts: Product, Variant, Collection).

export interface Variant {
  size: string;
  stock: number;
}

export interface ProductDTO {
  id: string;
  name: string;
  category: string;
  collection: string;
  color: string;
  price: number;
  image: string;
  images: string[];
  variants: Variant[];
  rating: number;
  reviews: number;
  description: string;
  material: string;
}

export interface CollectionDTO {
  id: string;
  name: string;
  segment: string;
  tagline: string;
  image: string;
}

export interface ProductRecord {
  id: string;
  name: string;
  category: string;
  collectionKey: string;
  color: string;
  price: number;
  image: string;
  images: string[];
  description: string;
  material: string;
  rating: { toString(): string } | number;
  reviews: number;
  variants: { size: string; stock: number }[];
}

export interface CollectionRecord {
  id: string;
  name: string;
  segment: string;
  tagline: string;
  image: string;
}

export function toProductDTO(p: ProductRecord): ProductDTO {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    collection: p.collectionKey,
    color: p.color,
    price: p.price,
    image: p.image,
    images: p.images,
    variants: p.variants.map((v) => ({ size: v.size, stock: v.stock })),
    rating: Number(p.rating.toString()),
    reviews: p.reviews,
    description: p.description,
    material: p.material,
  };
}

export function toCollectionDTO(c: CollectionRecord): CollectionDTO {
  return { id: c.id, name: c.name, segment: c.segment, tagline: c.tagline, image: c.image };
}
