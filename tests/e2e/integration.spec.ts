import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('zeus-welcomed', '1'));
});
test('database catalogue, filters, pagination, product routes, images and browser-local bag', async ({ page, request }, info) => {
  const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.featured-section .product-card')).toHaveCount(3);
  const response = await request.get('/api/v1/products?limit=50'); expect(response.status()).toBe(200);
  const { data } = await response.json(); expect(data.items).toHaveLength(6);
  expect((await (await request.get('/api/v1/collections')).json()).data.items).toHaveLength(3);
  const noir = data.items.find((p: { id: string }) => p.id === 'noir-01'); expect(noir.collection).toBe('noir');
  for (const product of data.items) {
    expect((await request.get(product.image)).status()).toBe(200);
    const detail = await request.get(`/api/v1/products/${product.id}`); expect((await detail.json()).data).toEqual(product);
  }
  await page.goto('/shop?view=products&limit=2'); await expect(page.locator('.product-card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Next', exact: true }).click(); await expect(page.getByText('Page 2 of 3')).toBeVisible();
  await page.goto('/search'); await page.getByRole('textbox', { name: 'Search catalogue' }).fill('Velocity');
  await expect(page.locator('.product-card')).toHaveCount(1); await expect(page.locator('.product-card')).toContainText('Velocity');
  await page.goto('/shop?category=Fragrance'); await expect(page.locator('.product-card')).toHaveCount(1); await expect(page.locator('.product-card')).toContainText('Noir');
  await page.goto('/shop?collection=legacy'); await expect(page.locator('.product-card')).toHaveCount(2);
  await page.locator('.product-card').filter({ hasText: 'Legacy Jersey' }).click(); await expect(page.getByRole('heading', { name: 'Legacy Jersey', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'M', exact: true }).click(); await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Added to your bag' })).toBeVisible();
  await page.goto('/cart'); await expect(page.locator('.cart-line')).toContainText('Legacy Jersey');
  await page.reload(); await expect(page.locator('.cart-line')).toContainText('Legacy Jersey');
  await page.goto('/checkout'); await expect(page.getByText('No payment is collected and no order is placed.', { exact: false })).toBeVisible();
  for (const route of ['/originals', '/upcomings', '/account', '/wishlist']) {
    await page.goto(route); await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect((await request.get('/product/does-not-exist')).status()).toBe(404);
  await page.goto('/'); await expect(page.locator('.featured-section .product-card')).toHaveCount(3);
  await expect.poll(() => page.locator('img').evaluateAll((images) => images.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await page.screenshot({ path: `test-results/${info.project.name}-home.png`, fullPage: true });
  expect(errors).toEqual([]);
});
test('real cookie authentication, refresh, profile, password revocation and logout', async ({ page, context, browser, baseURL }) => {
  const email = `zeus-${randomUUID()}@e2e.zeus.example`; const password = `Test-${randomUUID()}`; const nextPassword = `New-${randomUUID()}`;
  await page.goto('/signin'); await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Your name').fill('ZEUS Test Customer'); await page.getByLabel('Email address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click(); await expect(page.getByRole('heading', { name: 'ZEUS Test Customer' })).toBeVisible();
  const cookie = (await context.cookies()).find((c) => c.name.endsWith('zeus_session')); expect(cookie?.httpOnly).toBe(true); expect(cookie?.sameSite).toBe('Lax');
  if (baseURL?.startsWith('https:')) { expect(cookie?.name).toBe('__Host-zeus_session'); expect(cookie?.secure).toBe(true); }
  expect(await page.evaluate(() => document.cookie.includes('zeus_session'))).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('zeus-store-v1'))).not.toContain(email);
  await page.reload(); await expect(page.getByRole('heading', { name: 'ZEUS Test Customer' })).toBeVisible();
  await page.goto('/account/settings'); await page.getByLabel('Display name').fill('ZEUS Updated Customer'); await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Profile updated' })).toBeVisible();
  const second = await browser.newContext({ baseURL });
  try {
    expect((await second.request.post('/api/v1/auth/login', { headers: { Origin: baseURL! }, data: { email, password } })).status()).toBe(200);
    expect((await second.request.post('/api/v1/auth/register', { headers: { Origin: baseURL! }, data: { email, password, name: 'Duplicate Test' } })).status()).toBe(409);
    expect((await second.request.patch('/api/v1/auth/me', { headers: { Origin: 'https://evil.example' }, data: { name: 'Attacker' } })).status()).toBe(403);
    await page.getByLabel('Current password', { exact: true }).fill(password); await page.getByLabel('New password', { exact: true }).fill(nextPassword); await page.getByLabel('Confirm new password').fill(nextPassword);
    await page.getByRole('button', { name: 'Change password', exact: true }).click(); await expect(page).toHaveURL(/\/signin$/);
    expect((await second.request.get('/api/v1/auth/me')).status()).toBe(401);
    await page.getByLabel('Email address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.locator('.field-error[role="alert"]')).toContainText('Invalid email or password');
    await page.getByLabel('Password', { exact: true }).fill(nextPassword); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'ZEUS Updated Customer' })).toBeVisible();
    await page.getByRole('button', { name: 'Log Out', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Log out', exact: true }).click();
    await expect(page).toHaveURL(/\/signin$/); await page.goto('/account'); await expect(page.getByText('NOT SIGNED IN')).toBeVisible();
    expect((await context.request.get('/api/v1/auth/me')).status()).toBe(401);
  } finally { await second.close(); }
});
