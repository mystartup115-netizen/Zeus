import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, ApiError } from '../../src/lib/api-client';
import { catalogueApi } from '../../src/lib/catalogue-api';
import { POST, GET } from '../../src/app/api/v1/[...path]/route';
import { sanitizeCart, stockFor, totals } from '../../src/lib/commerce';
import { products } from '../../src/data/catalogue';
import type { NextRequest } from 'next/server';

test('catalogue lists unwrap the backend items envelope', async () => {
  const original = globalThis.fetch;
  try {
    const collection = { id: 'legacy', name: 'Legacy' };
    const category = { name: 'Jerseys', productCount: 1 };
    globalThis.fetch = async (url) => Response.json({ success: true, data: { items: String(url).endsWith('/categories') ? [category] : [collection] } });
    assert.deepEqual(await catalogueApi.collections(), [collection]);
    assert.deepEqual(await catalogueApi.categories(), [category]);
  } finally { globalThis.fetch = original; }
});

test('browser-local totals and stock use supplied API data rather than demo prices', () => {
  const changed = [{ ...products[0], price: 123, variants: [{ size: 'M', stock: 2 }] }];
  assert.equal(totals([{ productId: changed[0].id, size: 'M', quantity: 2 }], '', changed).subtotal, 246);
  assert.equal(stockFor(changed[0].id, 'M', changed), 2);
  assert.equal(sanitizeCart([{ productId: changed[0].id, size: 'M', quantity: 4 }], changed)[0].quantity, 2);
  assert.equal(sanitizeCart([{ productId: changed[0].id, size: 'M', quantity: 4 }])[0].quantity, 4);
});
test('API client preserves status codes and safely handles errors and malformed responses', async () => {
  const original = globalThis.fetch;
  try {
    for (const status of [400, 401, 403, 404, 409, 429, 500, 503]) {
      globalThis.fetch = async () => Response.json({ success: false, error: { code: 'ERROR', message: 'backend detail' } }, { status });
      await assert.rejects(apiRequest('/products'), (error: unknown) => error instanceof ApiError && error.status === status && (status < 500 || !error.message.includes('backend detail')));
    }
    globalThis.fetch = async () => new Response('<html>unavailable</html>', { status: 503 });
    await assert.rejects(apiRequest('/products'), ApiError);
    globalThis.fetch = async () => { throw new Error('network internal detail'); };
    await assert.rejects(apiRequest('/products'), /Unable to connect/);
    globalThis.fetch = async (_url, init) => {
      assert.equal(init?.credentials, 'same-origin'); assert.equal(init?.cache, 'no-store');
      return Response.json({ success: true, data: { id: 'one' } });
    };
    assert.deepEqual(await apiRequest('/products/one'), { id: 'one' });
  } finally { globalThis.fetch = original; }
});
function req(method: string, origin?: string, cookie?: string) {
  const request = new Request('https://shop.example/api/v1/auth/login', { method, headers: { ...(origin ? { Origin: origin } : {}), ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json' }, ...(method === 'POST' ? { body: '{}' } : {}) });
  return Object.assign(request, { nextUrl: new URL(request.url) }) as NextRequest;
}
test('proxy rejects foreign and absent mutation origins before reaching the API', async () => {
  process.env.BACKEND_URL = 'https://api.example'; process.env.FRONTEND_ORIGIN = 'https://shop.example';
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw Error('should not reach upstream'); };
  try {
    for (const origin of ['https://evil.example', 'null', undefined]) {
      const response = await POST(req('POST', origin), { params: Promise.resolve({ path: ['auth', 'login'] }) });
      assert.equal(response.status, 403);
    }
  } finally { globalThis.fetch = original; }
});
test('proxy forwards session attributes unchanged, filters other cookies and disables caching', async () => {
  const original = globalThis.fetch;
  const cookie = '__Host-zeus_session=test-token; Path=/; HttpOnly; Secure; SameSite=Lax';
  globalThis.fetch = async (_url, init) => {
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('origin'), 'https://shop.example');
    assert.equal(headers.get('cookie'), '__Host-zeus_session=test-token');
    return Response.json({ success: true, data: {} }, { headers: { 'Set-Cookie': cookie } });
  };
  try {
    const response = await POST(req('POST', 'https://shop.example', '__Host-zeus_session=test-token; unrelated=private'), { params: Promise.resolve({ path: ['auth', 'login'] }) });
    assert.equal(response.status, 200); assert.equal(response.headers.get('set-cookie'), cookie); assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await GET(req('GET'), { params: Promise.resolve({ path: ['admin'] }) })).status, 404);
  } finally { globalThis.fetch = original; }
});
