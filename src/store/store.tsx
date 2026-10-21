'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Address, CartItem, Customer, StoreState } from '@/types';
import { catalogue } from '@/lib/catalogue-service';
import { sanitizeCart, stockFor } from '@/lib/commerce';
const KEY = 'zeus-store-v1';
const initial: StoreState = {
  cart: [],
  wishlist: [],
  recent: [],
  customer: { name: 'Alex Morgan', email: 'alex@example.com' },
  addresses: [],
  reminders: [],
  coupon: '',
  newsletter: false,
};
interface Store extends StoreState {
  ready: boolean;
  notice: string;
  storageError: boolean;
  notify: (message: string) => void;
  add: (id: string, size: string) => boolean;
  quantity: (id: string, size: string, quantity: number) => void;
  remove: (id: string, size: string) => void;
  clear: () => void;
  toggleWish: (id: string) => void;
  view: (id: string) => void;
  setCustomer: (customer: Customer | null) => void;
  saveAddress: (address: Address) => void;
  deleteAddress: (id: string) => void;
  toggleReminder: (id: string) => void;
  setCoupon: (code: string) => void;
  setNewsletter: (enabled: boolean) => void;
}
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(initial);
  const ref = useRef(state);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [notice, setNotice] = useState('');
  const update = useCallback((fn: (s: StoreState) => StoreState) => {
    ref.current = fn(ref.current);
    setState(ref.current);
  }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && typeof data === 'object') {
          const validIds = (v: unknown): string[] =>
            Array.isArray(v)
              ? [
                  ...new Set(
                    v.filter((id): id is string => typeof id === 'string' && !!catalogue.get(id)),
                  ),
                ].slice(0, 20)
              : [];
          const loaded: StoreState = {
            ...initial,
            cart: sanitizeCart(data.cart),
            wishlist: validIds(
              Array.isArray(data.wishlist)
                ? data.wishlist.map((w: { productId?: string } | null) => w?.productId)
                : [],
            ).map((productId) => ({ productId })),
            recent: validIds(data.recent),
            customer:
              data.customer === null
                ? null
                : data.customer &&
                    typeof data.customer.name === 'string' &&
                    typeof data.customer.email === 'string'
                  ? {
                      name: data.customer.name.slice(0, 80),
                      email: data.customer.email.slice(0, 120),
                    }
                  : initial.customer,
            addresses: Array.isArray(data.addresses)
              ? data.addresses
                  .filter(
                    (a: Address) =>
                      a &&
                      ['id', 'name', 'phone', 'line', 'city', 'state', 'pin'].every(
                        (key) => typeof a[key as keyof Address] === 'string',
                      ),
                  )
                  .slice(0, 10)
              : [],
            reminders: Array.isArray(data.reminders)
              ? data.reminders.filter((id: unknown) => typeof id === 'string').slice(0, 10)
              : [],
            coupon: data.coupon === 'ZEUS10' ? 'ZEUS10' : '',
            newsletter: data.newsletter === true,
          };
          ref.current = loaded;
          setState(loaded);
        }
      }
    } catch {
      setStorageError(true);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        setStorageError(true);
      }
    }
  }, [state, ready]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 4200);
    return () => clearTimeout(id);
  }, [notice]);
  const notify = useCallback((message: string) => setNotice(message), []);
  const view = useCallback(
    (id: string) => {
      if (catalogue.get(id))
        update((s) => ({ ...s, recent: [id, ...s.recent.filter((v) => v !== id)].slice(0, 20) }));
    },
    [update],
  );
  const add = (id: string, size: string) => {
    if (!ready) {
      notify('Your saved bag is still loading. Please try again.');
      return false;
    }
    const max = stockFor(id, size);
    if (!max) {
      notify('Choose an available size first.');
      return false;
    }
    const item = ref.current.cart.find((i) => i.productId === id && i.size === size);
    if (item && item.quantity >= max) {
      notify(`Only ${max} available for this size (maximum 5 per item).`);
      return false;
    }
    update((s) => ({
      ...s,
      cart: item
        ? s.cart.map((i) =>
            i.productId === id && i.size === size ? { ...i, quantity: i.quantity + 1 } : i,
          )
        : [...s.cart, { productId: id, size, quantity: 1 }],
    }));
    notify('Added to your bag.');
    return true;
  };
  const value: Store = {
    ...state,
    ready,
    notice,
    storageError,
    notify,
    add,
    view,
    quantity: (id, size, quantity) => {
      if (quantity < 1 || quantity > stockFor(id, size)) return;
      update((s) => ({
        ...s,
        cart: s.cart.map((i) => (i.productId === id && i.size === size ? { ...i, quantity } : i)),
      }));
    },
    remove: (id, size) =>
      update((s) => ({ ...s, cart: s.cart.filter((i) => i.productId !== id || i.size !== size) })),
    clear: () => update((s) => ({ ...s, cart: [], coupon: '' })),
    toggleWish: (id) => {
      if (catalogue.get(id))
        update((s) => ({
          ...s,
          wishlist: s.wishlist.some((w) => w.productId === id)
            ? s.wishlist.filter((w) => w.productId !== id)
            : [...s.wishlist, { productId: id }],
        }));
    },
    setCustomer: (customer) => update((s) => ({ ...s, customer })),
    saveAddress: (address) =>
      update((s) => ({
        ...s,
        addresses: [...s.addresses.filter((a) => a.id !== address.id), address],
      })),
    deleteAddress: (id) =>
      update((s) => ({ ...s, addresses: s.addresses.filter((a) => a.id !== id) })),
    toggleReminder: (id) =>
      update((s) => ({
        ...s,
        reminders: s.reminders.includes(id)
          ? s.reminders.filter((v) => v !== id)
          : [...s.reminders, id],
      })),
    setCoupon: (coupon) => update((s) => ({ ...s, coupon })),
    setNewsletter: (newsletter) => update((s) => ({ ...s, newsletter })),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error('StoreProvider is required');
  return value;
}
