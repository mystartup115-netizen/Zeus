import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('core screens pass automated WCAG A/AA checks', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem('zeus-welcomed', '1'));
  const results = [];
  for (const path of [
    '/',
    '/shop',
    '/product/legacy-jersey',
    '/originals',
    '/upcomings',
    '/cart',
    '/wishlist',
    '/account',
    '/account/settings',
    '/checkout',
  ]) {
    await page.goto(path);
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    if (report.violations.length)
      results.push({
        path,
        violations: report.violations.map((v) => ({
          id: v.id,
          description: v.description,
          nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
        })),
      });
  }
  expect(results).toEqual([]);
});
test('dialogs contain focus, Escape restores it, and reduced motion is honored', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('zeus-welcomed', '1'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/account/addresses');
  const trigger = page.getByRole('button', { name: 'Add new address' });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(report.violations).toEqual([]);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(
      await page.getByRole('dialog').evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
