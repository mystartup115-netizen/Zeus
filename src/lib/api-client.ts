export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
  }
}
const messages: Record<number, string> = {
  400: 'Please check the details you entered.',
  401: 'Please sign in to continue.',
  403: 'This request could not be authorized. Refresh the page and try again.',
  404: 'The requested item is unavailable.',
  409: 'An account with this email already exists.',
  429: 'Too many attempts. Please wait a few minutes before trying again.',
  500: 'Something went wrong. Please try again.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
      signal: options.signal ?? AbortSignal.timeout(60_000),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(503, 'Unable to connect. Check your connection and try again.');
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    const details = body?.error?.details?.fieldErrors;
    const validation = details && Object.values(details).flat().find((value) => typeof value === 'string');
    const message = response.status < 500 && typeof body?.error?.message === 'string'
      ? validation || body.error.message : messages[response.status] || messages[500];
    const error = new ApiError(response.status, String(message), body?.error?.code);
    if (response.status === 401 && body?.error?.code !== 'INVALID_CREDENTIALS' && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('zeus:session-expired'));
    }
    throw error;
  }
  return body.data as T;
}
