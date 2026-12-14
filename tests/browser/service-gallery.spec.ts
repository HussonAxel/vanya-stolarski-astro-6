import { test, expect } from '@playwright/test';

test('service gallery keeps the selected artwork and limits zoom to one service', async ({page}) => {
  await page.goto('/tarifs');
  const gallery = page.locator('[data-service-gallery-root]').first();
  const thumbs = gallery.locator('.thumbs button');
  await gallery.scrollIntoViewIfNeeded();
  const total = await thumbs.count();
  const dialog = page.locator('#service-lightbox');
  await thumbs.nth(1).click();
  await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await gallery.getByRole('button', {name:'Visuel suivant'}).click();
  await expect(gallery.locator('.count')).toHaveText(`3 / ${total}`);
  await gallery.locator(".track").evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  const box = (await gallery.locator('.track').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, {steps: 6});
  await page.mouse.up();
  await expect(dialog).not.toBeVisible();
  await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed','true');
  await page.mouse.click(x,y);
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-lightbox-counter]')).toHaveText(`2 / ${total}`);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(gallery.locator('.art').first()).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(thumbs.last()).toHaveAttribute('aria-pressed','true');
});

test('mobile swipe changes artwork without opening zoom', async ({browser}) => {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto('/tarifs');
  const gallery = page.locator('[data-service-gallery-root]').first();
  const track = gallery.locator('.track');
  await track.scrollIntoViewIfNeeded();
  const box = (await track.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  for (let i=0;i<=10;i++) {
    await session.send('Input.dispatchTouchEvent', {
      type:i===0?'touchStart':'touchMove',
      touchPoints:[{x:box.x+box.width*(.9-i*.07),y:box.y+100}],
    });
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(gallery.locator('.thumbs button').nth(1)).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#service-lightbox')).not.toBeVisible();
  await page.close();
});
