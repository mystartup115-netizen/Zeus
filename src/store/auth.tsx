'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError, apiRequest } from '@/lib/api-client';
import type { Customer } from '@/types';
type Credentials = { email: string; password: string };
interface Auth {
  customer: Customer | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  login: (input: Credentials) => Promise<void>;
  register: (input: Credentials & { name: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const version = useRef(0);
  const refreshing = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    if (refreshing.current) return refreshing.current;
    const current = version.current;
    refreshing.current = apiRequest<{ customer: Customer }>('/auth/me').then((data) => {
      if (current === version.current) { setCustomer(data.customer); setError(''); }
    }).catch((err: Error) => {
      if (current === version.current) { setCustomer(null); setError(err instanceof ApiError && err.status === 401 ? '' : err.message); }
    }).finally(() => { setLoading(false); refreshing.current = null; });
    return refreshing.current;
  }, []);
  useEffect(() => {
    void refresh();
    const expired = () => { version.current++; setCustomer(null); setLoading(false); };
    const visible = () => { if (document.visibilityState === 'visible') void refresh(); };
    window.addEventListener('zeus:session-expired', expired);
    window.addEventListener('focus', visible);
    document.addEventListener('visibilitychange', visible);
    const timer = setInterval(visible, 60_000);
    return () => { clearInterval(timer); window.removeEventListener('zeus:session-expired', expired); window.removeEventListener('focus', visible); document.removeEventListener('visibilitychange', visible); };
  }, [refresh]);
  const accept = (value: Customer | null) => { version.current++; setCustomer(value); setError(''); setLoading(false); };
  const authenticate = async (path: string, input: Credentials | (Credentials & { name: string })) => {
    const result = await apiRequest<{ customer: Customer }>(path, { method: 'POST', body: JSON.stringify(input) });
    accept(result.customer);
  };
  return <Context.Provider value={{ customer, loading, error, refresh,
    login: (input) => authenticate('/auth/login', input), register: (input) => authenticate('/auth/register', input),
    logout: async () => { await apiRequest('/auth/logout', { method: 'POST', body: '{}' }); accept(null); },
    updateName: async (name) => { const data = await apiRequest<{ customer: Customer }>('/auth/me', { method: 'PATCH', body: JSON.stringify({ name }) }); accept(data.customer); },
    changePassword: async (currentPassword, newPassword) => { await apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }); accept(null); },
  }}>{children}</Context.Provider>;
}
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw new Error('AuthProvider is required');
  return auth;
}
