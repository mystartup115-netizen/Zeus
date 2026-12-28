
import Link from 'next/link';
import { ArrowRight, CalendarDays, Crown, Star } from 'lucide-react';

const pages = {
  originals: {
    icon: Star,
    label: 'THE CLUBSIDE COLLECTION',
    title: 'Originals are in the making.',
    description:
      'Exclusive collections, signature designs and essentials with their own identity. Something special is coming.',
  },
  upcomings: {
    icon: CalendarDays,
    label: 'STAY AHEAD',
    title: 'The next drop is getting ready.',
    description:
      'Fresh launches, limited releases and new surprises. Keep an eye out for what comes next.',
  },
  prime: {
    icon: Crown,
    label: 'THE INNER CIRCLE',
    title: 'Something premium is coming.',
    description:
      'PRIME is being prepared. A new way to experience CLUBSIDE is on its way.',
  },
};

type ComingSoonKind = keyof typeof pages;

export function ComingSoonPage({ kind }: { kind: ComingSoonKind }) {
  const page = pages[kind];
  const Icon = page.icon;

  return (
    <div className="page coming-soon-page">
      <section className="coming-soon-card">
        <div className="coming-soon-icon">
          <Icon size={30} strokeWidth={1.7} />
        </div>

        <span className="coming-soon-label">{page.label}</span>

        <span className="coming-soon-status">COMING SOON</span>

        <h1>{page.title}</h1>

        <p>{page.description}</p>

        <Link href="/shop" className="button coming-soon-button">
          Explore the Shop <ArrowRight size={17} />
        </Link>

        <span className="coming-soon-footer">
          CLUBSIDE / BUILT FOR WHAT'S NEXT
        </span>
      </section>
    </div>
  );
}
