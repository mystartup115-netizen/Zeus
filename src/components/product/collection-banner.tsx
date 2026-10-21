import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Collection } from '@/types';
import { Photo } from '@/components/ui/primitives';
export function CollectionBanner({ collection }: { collection: Collection }) {
  return (
    <Link
      href={`/shop?collection=${collection.id}`}
      className={`collection-banner collection-${collection.id}`}
    >
      <Photo src={collection.image} alt={collection.name} />
      <div className="banner-shade" />
      <div className="collection-copy">
        <h2>{collection.name}</h2>
        <p>{collection.tagline}</p>
        <span>
          Shop Now <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
