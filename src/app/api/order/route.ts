import { NextResponse } from 'next/server';
import { stockFor, totals } from '@/lib/commerce';
import type { CartItem, Product } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max) : '';

const safeCell = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

async function fetchProducts(): Promise<Product[]> {
  const base = process.env.BACKEND_URL;
  if (!base) throw new Error('BACKEND_URL is not set');
  const all: Product[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const res = await fetch(`${base}/api/v1/products?page=${page}&limit=6`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) throw new Error('Catalogue unavailable');
    const json = await res.json();
    const items = json?.data?.items;
    if (!Array.isArray(items)) throw new Error('Unexpected catalogue response');
    all.push(...(items as Product[]));
    totalPages = Number(json?.data?.pagination?.totalPages) || 1;
    page += 1;
  } while (page <= totalPages && page <= 20);
  return all;
}

export async function POST(req: Request) {
  try {
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) return fail('Request not allowed.', 403);
      } catch {
        return fail('Request not allowed.', 403);
      }
    }

    const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
    if (limited(ip)) return fail('Too many orders. Please wait a few minutes and try again.', 429);

    const sheetUrl = process.env.ORDERS_SHEET_URL;
    const sheetSecret = process.env.ORDERS_SHEET_SECRET;
    if (!sheetUrl || !sheetSecret) return fail('Ordering is not set up yet. Please try again later.', 503);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return fail('Invalid request.');
    }
    if (!body || typeof body !== 'object') return fail('Invalid request.');

    // Honeypot: real customers never fill this hidden field.
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return fail('Request not allowed.');
    }

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
    const cart: CartItem[] = [];
    for (const it of rawItems) {
      const productId = clean(it?.productId, 100);
      const size = clean(it?.size, 30);
      const quantity = Number(it?.quantity);
      if (!productId || !size || !Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
        return fail('Your bag has an invalid item. Please review it and try again.');
      }
      cart.push({ productId, size, quantity });
    }
    if (!cart.length) return fail('Your bag is empty.');

    const a = (body.address ?? {}) as Record<string, unknown>;
    const name = clean(a.name, 80);
    const line = clean(a.line, 200);
    const city = clean(a.city, 80);
    const state = clean(a.state, 80);
    const pin = clean(a.pin, 10);
    let phone = clean(a.phone, 20).replace(/\D/g, '');
    if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
    if (phone.length === 11 && phone.startsWith('0')) phone = phone.slice(1);
    const email = clean(body.email, 120);

    if (!name || !line || !city || !state) return fail('Please complete your shipping address.');
    if (!/^\d{6}$/.test(pin)) return fail('Please use a valid 6-digit PIN code.');
    if (!/^[6-9]\d{9}$/.test(phone)) return fail('Please use a valid 10-digit mobile number.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Please enter a valid email address.');

    let products: Product[];
    try {
      products = await fetchProducts();
    } catch {
      return fail('We could not check stock right now. Please try again in a minute.', 503);
    }

    const billLines: { label: string; amount: number }[] = [];
    const itemText: string[] = [];
    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return fail('An item in your bag is no longer available.');
      if (item.quantity > stockFor(item.productId, item.size, products)) {
        return fail(`Not enough stock for ${product.name} (${item.size}). Please update your bag.`);
      }
      billLines.push({
        label: `${product.name} (${item.size}) × ${item.quantity}`,
        amount: product.price * item.quantity,
      });
      itemText.push(`${product.name} (${item.size}) x${item.quantity}`);
    }

    const coupon = body.coupon === 'ZEUS10' ? 'ZEUS10' : '';
    const sums = totals(cart, coupon, products);
    if (sums.subtotal <= 0) return fail('Your bag is empty.');
    if (coupon && sums.discount > 0) itemText.push(`Coupon ZEUS10 applied (-${sums.discount})`);

    // Order number prefix: CLUBSIDE-DDMMYY-HHMM in Indian time.
    // The sheet script adds the running counter (-0001, -0002, ...).
    const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const p2 = (n: number) => String(n).padStart(2, '0');
    const orderPrefix = `CLUBSIDE-${p2(ist.getUTCDate())}${p2(ist.getUTCMonth() + 1)}${String(
      ist.getUTCFullYear(),
    ).slice(2)}-${p2(ist.getUTCHours())}${p2(ist.getUTCMinutes())}`;

    const sheetRes = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        secret: sheetSecret,
        orderNo: orderPrefix,
        name: safeCell(name),
        phone,
        email: safeCell(email),
        address: safeCell(`${line}, ${city}, ${state} - ${pin}`),
        items: safeCell(itemText.join('; ')),
        amount: sums.total,
      }),
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
    });

    const sheetText = await sheetRes.text().catch(() => '');
    let sheetJson: { ok?: boolean; error?: string; orderNo?: string } | null = null;
    try {
      sheetJson = JSON.parse(sheetText);
    } catch {
      sheetJson = null;
    }
    if (!sheetRes.ok || !sheetJson?.ok) {
      console.error('Order sheet error', {
        status: sheetRes.status,
        body: sheetText.slice(0, 300),
      });
      return fail('We could not save your order. Please try again.', 502);
    }

    const orderNo =
      typeof sheetJson.orderNo === 'string' && sheetJson.orderNo ? sheetJson.orderNo : orderPrefix;

    const upiId = (process.env.UPI_ID || '').trim();
    const validUpi = /^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upiId);
    const payee = (process.env.UPI_PAYEE_NAME || 'CLUBSIDE').trim();
    const upiUrl = validUpi
      ? `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payee)}&am=${sums.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(orderNo)}`
      : null;

    return NextResponse.json({
      ok: true,
      orderNo,
      amount: sums.total,
      bill: {
        lines: billLines,
        discount: sums.discount,
        shipping: sums.shipping,
        total: sums.total,
      },
      upiId: validUpi ? upiId : null,
      upiUrl,
    });
  } catch {
    return fail('Something went wrong. Please try again.', 500);
  }
}
