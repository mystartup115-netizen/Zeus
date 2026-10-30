import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const failure = (status: number, message: string) => Response.json(
  { success: false, error: { code: status === 403 ? 'ORIGIN_NOT_ALLOWED' : 'SERVICE_UNAVAILABLE', message } },
  { status, headers: { 'Cache-Control': 'no-store' } },
);

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const upstream = process.env.BACKEND_URL;
  if (!upstream) return failure(503, 'The API is not configured. Please try again later.');
  const origin = process.env.FRONTEND_ORIGIN || (process.env.NODE_ENV !== 'production' ? request.nextUrl.origin : '');
  if (!origin) return failure(503, 'The frontend origin is not configured.');
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  const suppliedOrigin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  let refererOrigin: string | undefined;
  try { refererOrigin = referer ? new URL(referer).origin : undefined; } catch { return failure(403, 'Request origin is not allowed'); }
  // Never turn an attacker's origin into a trusted one. Keep the backend's check intact too.
  if (mutating && (suppliedOrigin ?? refererOrigin) !== origin) return failure(403, 'Request origin is not allowed');
  const { path } = await context.params;
  const route = path.join('/');
  if (!/^(health|categories|products(?:\/[A-Za-z0-9_-]+)?|collections(?:\/[A-Za-z0-9_-]+)?|auth\/(register|login|logout|me|change-password))$/.test(route)) {
    return Response.json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint not found' } }, { status: 404 });
  }
  const headers = new Headers({ Accept: 'application/json' });
  for (const key of ['content-type', 'origin', 'referer']) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  // Forward only this application's session, never unrelated frontend cookies.
  const sessionCookies = (request.headers.get('cookie') || '').split(';')
    .filter((part) => /^\s*(?:__Host-zeus_session|zeus_session)=/.test(part)).join(';');
  if (sessionCookies) headers.set('cookie', sessionCookies);
  try {
    const body = mutating ? await request.text() : undefined;
    if (body && new TextEncoder().encode(body).length > 100_000) return failure(413, 'Request is too large.');
    const target = new URL(`/api/v1/${route}`, upstream);
    target.search = request.nextUrl.search;
    const response = await fetch(target, { method: request.method, headers, body, cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(60_000) });
    const outgoing = new Headers({ 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
    for (const cookie of response.headers.getSetCookie()) outgoing.append('Set-Cookie', cookie);
    for (const key of ['retry-after', 'ratelimit', 'ratelimit-policy']) {
      const value = response.headers.get(key);
      if (value) outgoing.set(key, value);
    }
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch { return failure(503, 'The service is temporarily unavailable. Please try again shortly.'); }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as OPTIONS, proxy as HEAD };
