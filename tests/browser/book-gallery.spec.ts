import { test, expect } from '@playwright/test';

for (const path of ['/', '/livres/trouver-la-lune']) {
  test(`book cover fits the viewport on ${path}`, async ({ page }) => {
    await page.goto(path);
    const gallery = page.locator('[data-gallery]').first();
    const cover = gallery.locator('[data-slide]:visible img').first();
    for (const [width, height] of [[390, 844], [1002, 952], [1023, 600], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await expect(cover).toHaveCSS('object-fit', 'contain');
      const box = (await cover.boundingBox())!;
      expect(box.height).toBeLessThanOrEqual(height * 0.65 + 1);
      expect(box.width).toBeLessThanOrEqual(450);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width < 1024) {
        expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
      } else if (path === '/') {
        expect(box.x).toBeGreaterThan(width / 2);
      }
    }
  });
}
