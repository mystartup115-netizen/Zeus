import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const folder = 'docs/previews';
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('zeus-welcomed', '1');
    localStorage.setItem(
      'zeus-store-v1',
      JSON.stringify({
        cart: [
          { productId: 'legacy-jersey', size: 'M', quantity: 1 },
          { productId: 'velocity-pro', size: '10', quantity: 1 },
          { productId: 'classic-cap', size: 'One size', quantity: 1 },
        ],
        wishlist: ['legacy-jersey', 'urban-jacket', 'velocity-pro', 'frame-01'].map(
          (productId) => ({ productId }),
        ),
        recent: ['legacy-jersey', 'velocity-pro'],
      }),
    );
  });
  const routes = [
    '/welcome',
    '/',
    '/shop',
    '/product/legacy-jersey',
    '/collections',
    '/cart',
    '/wishlist',
    '/account',
  ];
  const tiles = [];
  for (const [index, route] of routes.entries()) {
    await page.goto(`http://127.0.0.1:3000${route}`);
    if (route !== '/welcome')
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll('.badge')).some((el) => el.textContent === '3'),
      );
    await page.locator('img').evaluateAll(async (images) => {
      images.forEach((img) => {
        img.loading = 'eager';
      });
      await Promise.all(images.map((img) => img.decode().catch(() => {})));
    });
    if (route === '/product/legacy-jersey')
      await page.getByRole('button', { name: 'M', exact: true }).click();
    if (route === '/cart') await page.getByRole('button', { name: 'Clear All' }).waitFor();
    const screenshot = await page.screenshot();
    const thumb = await sharp(screenshot).resize(270, 584).png().toBuffer();
    tiles.push({
      input: thumb,
      left: 20 + (index % 4) * 290,
      top: 20 + Math.floor(index / 4) * 604,
    });
  }
  await sharp({ create: { width: 1180, height: 1228, channels: 3, background: '#e8eded' } })
    .composite(tiles)
    .png()
    .toFile(`${folder}/mobile-reference-board.png`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('http://127.0.0.1:3000');
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('.badge')).some((el) => el.textContent === '3'),
  );
  await page.locator('img').evaluateAll(async (images) => {
    images.forEach((img) => {
      img.loading = 'eager';
    });
    await Promise.all(images.map((img) => img.decode().catch(() => {})));
  });
  await page.screenshot({ path: `${folder}/desktop-home.png`, fullPage: true });
  if (errors.length) throw new Error(`Browser errors: ${errors.join('; ')}`);
  console.log(`Saved mobile board and desktop preview to ${folder}; no uncaught browser errors.`);
} finally {
  await browser.close();
}
