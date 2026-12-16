// Run against the staged storefront. Use only the published catalog backup.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:3000/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
    page.setDefaultTimeout(6000);
    await page.route('https://**/*', (route) => route.abort());
    await page.addInitScript(() => {
      window.effects = [];
      for (const name of ['animationstart', 'transitionstart']) {
        document.addEventListener(name, (event) => {
          window.effects.push([
            event.target.id || event.target.className,
            event.animationName || event.propertyName,
          ]);
        });
      }
    });
    async function check(target, effect) {
      const seen = () =>
        page.evaluate(
          ([target, effect]) =>
            window.effects.some(([key, name]) => key.includes(target) && name === effect),
          [target, effect],
        );
      if (reducedMotion === 'reduce') await page.waitForTimeout(260);
      else for (let n = 0; n < 20 && !(await seen()); n++) await page.waitForTimeout(30);
      assert.equal(await seen(), reducedMotion === 'no-preference', target + ' ' + effect);
    }
    await page.goto(base);
    await page.waitForSelector('.rail');
    await check('rail', 'collection-in');
    assert.equal(await page.locator('.hero img').evaluate((el) => el.getAnimations().length), 0);
    const menu = page.locator('#menu');
    await menu.hover();
    await page.mouse.down();
    await check('menu', 'transform');
    await page.mouse.up();
    await check('navigation', 'opacity');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#navigation', { state: 'hidden' });
    await page.click('.categories a[href$="outerwear"]');
    await page.waitForSelector('.grid .card');
    await check('product-card', 'collection-in');
    await page.click('.breadcrumb a');
    await page.selectOption('#filter', 'lower');
    await check('product-card', 'collection-in');
    await page.goto(base + 'product.html?code=JA-001-T');
    await page.locator('#hero').evaluate((img) => img.decode());
    await page.locator('.thumb').nth(1).click();
    await check('previous-photo', 'photo-out');
    await page.evaluate(() => {
      for (const i of [2, 0, 1, 2]) document.querySelectorAll('.swatch')[i].click();
    });
    await page.locator('#hero').evaluate((img) => img.decode());
    await page.waitForSelector('.previous-photo', { state: 'detached' });
    assert.equal(await page.locator('.stage img').count(), 1);
    assert.equal(await page.innerText('.option span'), 'Putih');
    if (reducedMotion === 'reduce') assert.deepEqual(await page.evaluate(() => window.effects), []);
    console.log(reducedMotion, 'PASS');
    await page.close();
  }
} finally {
  await browser.close();
}
