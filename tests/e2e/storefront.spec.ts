import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('zeus-welcomed', '1'));
});
test('the five main destinations and focused product flow', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary navigation', exact: true });
  await expect(nav.getByRole('link')).toHaveText([
    'Home',
    'Originals',
    'Upcomings',
    'Cart',
    'My Account',
  ]);
  for (const [label, path] of [
    ['Originals', '/originals'],
    ['Upcomings', '/upcomings'],
    ['Cart', '/cart'],
    ['My Account', '/account'],
    ['Home', '/'],
  ]) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path === '/' ? '/$' : `${path}$`));
  }
  await page.getByRole('link', { name: /Legacy Jersey/ }).click();
  await expect(nav).toHaveCount(0);
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await expect(page.getByText('Please choose your size.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'XXL', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'M', exact: true }).click();
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Added to your bag.');
  await page.goto('/cart');
  await expect(page.locator('.total')).toContainText('₹8,999');
  await page.getByRole('button', { name: 'Increase Legacy Jersey quantity' }).click();
  await expect(page.locator('.total')).toContainText('₹17,998');
  await page.reload();
  await expect(page.locator('.quantity-control span')).toHaveText('2');
  await page.getByRole('button', { name: 'Apply Coupon' }).click();
  await page.getByLabel('Coupon code').fill('WRONG');
  await page.getByRole('button', { name: 'Apply coupon', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('not valid');
  await page.getByLabel('Coupon code').fill('ZEUS10');
  await page.getByRole('button', { name: 'Apply coupon', exact: true }).click();
  await expect(page.locator('.total')).toContainText('₹16,498');
  await page.getByRole('button', { name: 'Clear All' }).click();
  await page.getByRole('button', { name: 'Keep items' }).click();
  await expect(page.locator('.cart-line')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear All' }).click();
  await page.getByRole('button', { name: 'Clear bag' }).click();
  await expect(page.getByText('Your next favourite is waiting.')).toBeVisible();
});
test('search, collections, wishlist and recently viewed persist', async ({ page }) => {
  await page.goto('/search');
  await page.getByRole('textbox', { name: 'Search catalogue' }).fill('velocity');
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.locator('.product-card').click();
  await page.getByRole('button', { name: 'Add to wishlist' }).click();
  await page.goto('/wishlist');
  await expect(page.locator('.wishlist-line')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.wishlist-line')).toHaveCount(1);
  await page.getByRole('button', { name: 'Unsave Velocity Pro Sneaker' }).click();
  await expect(page.getByText('Keep your favourites close.')).toBeVisible();
  await page.getByRole('button', { name: 'Recently Viewed' }).click();
  await expect(page.locator('.wishlist-line')).toHaveCount(1);
  await page.goto('/collections');
  await page.getByRole('button', { name: 'Street', exact: true }).click();
  await expect(page.locator('.collection-banner')).toHaveCount(1);
  await page.locator('.collection-banner').click();
  await expect(page.locator('.product-card')).toHaveCount(2);
});
test('checkout validates address and ends with a transparent demo review', async ({ page }) => {
  await page.goto('/product/legacy-jersey');
  await page.getByRole('button', { name: 'M', exact: true }).click();
  await page.getByRole('button', { name: 'Buy Now' }).click();
  await expect(page).toHaveURL(/checkout/);
  await page.getByRole('button', { name: 'Review demo checkout' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('shipping address');
  await page.getByRole('button', { name: 'Add new address' }).click();
  for (const [label, value] of [
    ['Full name', 'Demo Customer'],
    ['Mobile number', '9876543210'],
    ['House, street & locality', '12 Sample Street'],
    ['City', 'Bengaluru'],
    ['State', 'Karnataka'],
    ['PIN code', '560001'],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Save address locally' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByText('Card preview', { exact: true }).click();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review demo checkout' }).click();
  await expect(page.getByRole('dialog')).toContainText(
    'No payment was collected. No order was placed.',
  );
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.goto('/cart');
  await expect(page.locator('.cart-line')).toHaveCount(1);
});
test('account preferences, local reminders, gallery and unknown routes', async ({ page }) => {
  await page.goto('/account/settings');
  await page.getByLabel('Display name').fill('Taylor Demo');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Taylor Demo' })).toBeVisible();
  await page.goto('/upcomings');
  await page.getByRole('button', { name: 'Remind me' }).first().click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toHaveCount(1);
  await page.goto('/product/legacy-jersey');
  await page.getByRole('button', { name: 'Show image 2' }).click();
  await expect(page.getByRole('button', { name: 'Show image 2' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.goto('/product/missing');
  await expect(page.getByText('A little off the beaten path.')).toBeVisible();
});
test('corrupt storage is recovered and blocked storage is reported', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('zeus-store-v1', '{broken'));
  await page.goto('/cart');
  await expect(page.getByText('Your next favourite is waiting.')).toBeVisible();
  await expect(page.locator('.storage-warning')).toBeVisible();
});
for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
  test(`responsive routes at ${width}px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: width >= 768 ? 1000 : 844 });
    for (const path of [
      '/',
      '/shop',
      '/product/legacy-jersey',
      '/collections',
      '/originals',
      '/upcomings',
      '/cart',
      '/wishlist',
      '/account',
      '/checkout',
      '/account/addresses',
      '/account/help',
      '/signin',
    ]) {
      await page.goto(path);
      await page.locator('main').waitFor();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        .toBe(true);
      const imageErrors = await page
        .locator('img')
        .evaluateAll((images) =>
          (images as HTMLImageElement[])
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.src),
        );
      expect(imageErrors).toEqual([]);
      if (['/', '/shop', '/product/legacy-jersey', '/collections', '/account'].includes(path))
        await page.screenshot({
          path: `test-results/visual/${width}-${path.replaceAll('/', '-') || 'home'}.png`,
          fullPage: true,
        });
    }
  });
}
