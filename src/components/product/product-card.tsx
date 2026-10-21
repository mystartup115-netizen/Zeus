import Link from 'next/link';
import type { Product } from '@/types';
import { Photo, Price } from '@/components/ui/primitives';
export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/product/${product.id}`} className="product-card">
      <div className="product-card-image">
        <Photo src={product.image} alt={product.name} />
      </div>
      <h3>{product.name}</h3>
      <Price value={product.price} />
    </Link>
  );
}
export function ProductGrid({
  products,
  compact = false,
}: {
  products: Product[];
  compact?: boolean;
}) {
  return (
    <div className={`product-grid ${compact ? 'compact' : ''}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
