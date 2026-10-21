export interface Variant {
  size: string;
  stock: number;
}
export interface Product {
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
export interface CartItem {
  productId: string;
  size: string;
  quantity: number;
}
export interface WishlistItem {
  productId: string;
}
export interface Collection {
  id: string;
  name: string;
  segment: string;
  tagline: string;
  image: string;
}
export interface Address {
  id: string;
  name: string;
  phone: string;
  line: string;
  city: string;
  state: string;
  pin: string;
}
export interface Customer {
  name: string;
  email: string;
}
export interface StoreState {
  cart: CartItem[];
  wishlist: WishlistItem[];
  recent: string[];
  customer: Customer | null;
  addresses: Address[];
  reminders: string[];
  coupon: string;
  newsletter: boolean;
}
