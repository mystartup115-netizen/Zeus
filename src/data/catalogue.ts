import type { Collection, Product } from '@/types';

type Kit = 'home' | 'away' | 'third';
type Sleeve = 'half' | 'full';

const clubs: Record<string, string> = {
  realmadrid: 'Real Madrid',
  barcelona: 'Barcelona',
  mancity: 'Manchester City',
  bayern: 'Bayern Munich',
  acmilan: 'AC Milan',
  liverpool: 'Liverpool',
  manunited: 'Manchester United',
  psg: 'Paris Saint-Germain',
  intermilan: 'Inter Milan',
  alnassr: 'Al Nassr',
  intermiami: 'Inter Miami',
  arsenal: 'Arsenal',
  chelsea: 'Chelsea',
  juventus: 'Juventus',
  tottenham: 'Tottenham',
};

const countries: Record<string, string> = {
  argentina: 'Argentina',
  spain: 'Spain',
  norway: 'Norway',
  japan: 'Japan',
  france: 'France',
  brazil: 'Brazil',
  mexico: 'Mexico',
  germany: 'Germany',
  portugal: 'Portugal',
  italy: 'Italy',
  india: 'India',
  england: 'England',
};

const teams: Record<string, string> = { ...clubs, ...countries };
const kitLabel: Record<Kit, string> = { home: 'Home', away: 'Away', third: 'Third' };
const sleeveLabel: Record<Sleeve, string> = { half: 'Half Sleeve', full: 'Full Sleeve' };
const price: Record<Sleeve, number> = { half: 899, full: 1099 };

const sizes = () => [
  { size: 'M', stock: 5 },
  { size: 'L', stock: 5 },
  { size: 'XL', stock: 5 },
];

const jersey = (team: string, kit: Kit, sleeve: Sleeve): Product => {
  const file = `${team}26_27${kit}_${sleeve}`;
  const front = `/images/${file}_front.webp`;
  const back = `/images/${file}_back.webp`;
  return {
    id: `${team}-${kit}-${sleeve}`,
    name: `${teams[team]} ${kitLabel[kit]} 26/27 – ${sleeveLabel[sleeve]}`,
    category: 'Jerseys',
    collection: team,
    color: kitLabel[kit],
    price: price[sleeve],
    image: front,
    images: [front, back],
    variants: sizes(),
    rating: 0,
    reviews: 0,
    description: `Premium player-version ${teams[team]} ${kitLabel[kit].toLowerCase()} jersey for the 2026-27 season. ${sleeveLabel[sleeve]}.`,
    material: 'Player-version fit. Breathable performance fabric. Cold wash, do not iron over crest or numbers.',
  };
};

// One line = one product. Delete a line to remove that jersey from the file.
export const products: Product[] = [
  jersey('realmadrid', 'home', 'half'),
  jersey('realmadrid', 'home', 'full'),
  jersey('realmadrid', 'away', 'half'),
  jersey('realmadrid', 'away', 'full'),
  jersey('realmadrid', 'third', 'half'),
  jersey('realmadrid', 'third', 'full'),
  jersey('barcelona', 'home', 'half'),
  jersey('barcelona', 'home', 'full'),
  jersey('barcelona', 'away', 'half'),
  jersey('barcelona', 'away', 'full'),
  jersey('barcelona', 'third', 'half'),
  jersey('barcelona', 'third', 'full'),
  jersey('mancity', 'home', 'half'),
  jersey('mancity', 'home', 'full'),
  jersey('mancity', 'away', 'half'),
  jersey('mancity', 'away', 'full'),
  jersey('bayern', 'home', 'half'),
  jersey('bayern', 'home', 'full'),
  jersey('bayern', 'away', 'half'),
  jersey('bayern', 'away', 'full'),
  jersey('acmilan', 'home', 'half'),
  jersey('acmilan', 'home', 'full'),
  jersey('liverpool', 'home', 'half'),
  jersey('liverpool', 'home', 'full'),
  jersey('liverpool', 'away', 'half'),
  jersey('liverpool', 'away', 'full'),
  jersey('manunited', 'home', 'half'),
  jersey('manunited', 'home', 'full'),
  jersey('manunited', 'away', 'half'),
  jersey('manunited', 'away', 'full'),
  jersey('manunited', 'third', 'half'),
  jersey('manunited', 'third', 'full'),
  jersey('psg', 'home', 'half'),
  jersey('psg', 'home', 'full'),
  jersey('intermilan', 'home', 'half'),
  jersey('intermilan', 'home', 'full'),
  jersey('alnassr', 'home', 'half'),
  jersey('alnassr', 'home', 'full'),
  jersey('alnassr', 'away', 'half'),
  jersey('alnassr', 'away', 'full'),
  jersey('alnassr', 'third', 'half'),
  jersey('alnassr', 'third', 'full'),
  jersey('intermiami', 'home', 'half'),
  jersey('intermiami', 'home', 'full'),
  jersey('intermiami', 'away', 'half'),
  jersey('intermiami', 'away', 'full'),
  jersey('intermiami', 'third', 'half'),
  jersey('intermiami', 'third', 'full'),
  jersey('arsenal', 'home', 'half'),
  jersey('arsenal', 'home', 'full'),
  jersey('arsenal', 'away', 'half'),
  jersey('arsenal', 'away', 'full'),
  jersey('chelsea', 'home', 'half'),
  jersey('chelsea', 'home', 'full'),
  jersey('chelsea', 'away', 'half'),
  jersey('chelsea', 'away', 'full'),
  jersey('juventus', 'home', 'half'),
  jersey('juventus', 'home', 'full'),
  jersey('juventus', 'away', 'half'),
  jersey('juventus', 'away', 'full'),
  jersey('tottenham', 'home', 'half'),
  jersey('tottenham', 'home', 'full'),
  jersey('argentina', 'home', 'half'),
  jersey('argentina', 'home', 'full'),
  jersey('argentina', 'away', 'half'),
  jersey('argentina', 'away', 'full'),
  jersey('spain', 'home', 'half'),
  jersey('spain', 'home', 'full'),
  jersey('spain', 'away', 'half'),
  jersey('spain', 'away', 'full'),
  jersey('norway', 'home', 'half'),
  jersey('norway', 'home', 'full'),
  jersey('japan', 'home', 'half'),
  jersey('japan', 'home', 'full'),
  jersey('japan', 'away', 'half'),
  jersey('japan', 'away', 'full'),
  jersey('france', 'home', 'half'),
  jersey('france', 'home', 'full'),
  jersey('france', 'away', 'half'),
  jersey('france', 'away', 'full'),
  jersey('brazil', 'home', 'half'),
  jersey('brazil', 'home', 'full'),
  jersey('mexico', 'home', 'half'),
  jersey('mexico', 'home', 'full'),
  jersey('mexico', 'third', 'half'),
  jersey('mexico', 'third', 'full'),
  jersey('germany', 'home', 'half'),
  jersey('germany', 'home', 'full'),
  jersey('portugal', 'home', 'half'),
  jersey('portugal', 'home', 'full'),
  jersey('portugal', 'third', 'half'),
  jersey('portugal', 'third', 'full'),
  jersey('italy', 'home', 'half'),
  jersey('italy', 'home', 'full'),
  jersey('italy', 'away', 'half'),
  jersey('italy', 'away', 'full'),
  jersey('india', 'home', 'half'),
  jersey('india', 'home', 'full'),
  jersey('india', 'third', 'half'),
  jersey('india', 'third', 'full'),
  jersey('england', 'away', 'half'),
  jersey('england', 'away', 'full'),
];

// A team's collection only appears while at least one of its jerseys is in the list above.
const collectionFor = (id: string, segment: string): Collection | null => {
  const first = products.find((p) => p.collection === id);
  return first
    ? { id, name: teams[id], segment, tagline: 'Player version · 2026-27', image: first.image }
    : null;
};

export const collections: Collection[] = [
  ...Object.keys(clubs).map((id) => collectionFor(id, 'Clubs')),
  ...Object.keys(countries).map((id) => collectionFor(id, 'Countries')),
].filter((c): c is Collection => c !== null);

export const categories = ['All', 'Jerseys'];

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
