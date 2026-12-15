import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.argv[2] || '_site');
const base = 'http://store.invalid/jie-allure-website/';
const { products } = JSON.parse(readFileSync(resolve(root, 'products.json')));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    let failBackup = false,
      failImages = false,
      api = null;
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (api && url.includes('/rest/v1/public_catalog_products'))
        return route.fulfill({ json: api });
      if (!url.startsWith(base)) return route.abort();
      const path = new URL(url).pathname.slice(new URL(base).pathname.length);
      if (
        (failBackup && path === 'products.json') ||
        (failImages && route.request().resourceType() === 'image')
      )
        return route.abort();
      return route.fulfill({ path: resolve(root, path) });
    });
    const goto = (path) => page.goto(base + path);
    const layout = async () =>
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        width + ' overflow ' + page.url(),
      );
    const cards = page.locator('.product-card');
    await goto('index.html');
    await cards.first().waitFor();
    await layout();
    await page.click('.categories a[href$="outerwear"]');
    await page.waitForSelector('.banner');
    await layout();
    assert.equal(await cards.count(), products.filter((p) => p.category === 'outerwear').length);
    await page.click('.related a[href$="shoes"]');
    await page.waitForSelector('.banner');
    await layout();
    assert.equal(await cards.count(), products.filter((p) => p.category === 'shoes').length);
    await page.click('#search');
    assert(await page.locator('#searchInput').evaluate((n) => document.activeElement === n));
    await page.click('.breadcrumb a');
    await cards.first().waitFor();
    assert.equal(await cards.count(), products.length);
    await layout();
    if (await page.isVisible('#menu')) {
      await page.click('#menu');
      assert.equal(await page.getAttribute('#menu', 'aria-expanded'), 'true');
      await page.keyboard.press('Escape');
      assert.equal(await page.getAttribute('#menu', 'aria-expanded'), 'false');
    }
    const photos = cards.locator('img');
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await photo.evaluate((img) => img.decode());
    }
    const bytes = (
      await photos.evaluateAll((images) => images.map((img) => img.currentSrc))
    ).reduce((n, url) => n + statSync(resolve(root, url.slice(base.length))).size, 0);
    assert(bytes < 500000, 'Catalog image budget exceeded at ' + width);
    console.log(width, 'catalog image bytes', bytes);
    const columns = () =>
      page
        .locator('.grid')
        .evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    assert.equal(await columns(), width <= 850 ? 2 : 4);
    await page.click('.density');
    assert.equal(await columns(), width <= 850 ? 1 : 3);
    await page.click('.density');
    await page.selectOption('#sort', 'up');
    const prices = await page.locator('.price strong').allTextContents();
    assert.deepEqual(
      prices,
      products
        .map((p) => p.price_idr)
        .sort((a, b) => a - b)
        .map((n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n)),
    );
    await page.selectOption('#sort', 'down');
    assert.deepEqual(await page.locator('.price strong').allTextContents(), [...prices].reverse());
    await page.selectOption('#filter', 'mid');
    assert.equal(
      await cards.count(),
      products.filter((p) => p.price_idr >= 150000 && p.price_idr <= 200000).length,
    );
    await layout();
    await page.selectOption('#filter', 'all');
    await page.fill('#searchInput', 'jaket calla');
    assert.equal(await cards.count(), 1);
    await page.fill('#searchInput', 'ja001t');
    assert.equal(await cards.count(), 1);
    await page.fill('#searchInput', '');
    await page.selectOption('#filter', 'lower');
    assert((await cards.count()) > 0 && (await cards.count()) < products.length);
    await page.fill('#searchInput', 'no matching products');
    await page.click('.empty button');
    assert.equal(await cards.count(), products.length);
    await page.fill('#searchInput', products[0].code.toLowerCase());
    assert.equal(await cards.count(), 1);
    await cards.locator('.heart').click();
    await page.click('#menu');
    await page.click('a[href*="saved=1"]');
    await cards.first().waitFor();
    assert.equal(await cards.count(), 1);
    await cards.locator('a').press('Enter');
    await page.waitForSelector('#hero');
    const affiliate = page.locator('#marketplaces a').first();
    assert.equal(await affiliate.getAttribute('target'), '_blank');
    assert.match(await affiliate.getAttribute('rel'), /sponsored/);
    assert.equal(
      await affiliate.getAttribute('href'),
      products[0].marketplaces.shopee.affiliate_url,
    );
    const first = await page.getAttribute('#hero', 'src');
    await page.locator('.thumb').first().press('ArrowRight');
    assert.notEqual(await page.getAttribute('#hero', 'src'), first);
    assert.equal(await page.innerText('.option span'), 'Hitam');
    await page.locator('.swatch').first().click();
    assert.equal(await page.innerText('.option span'), 'Merah anggur');
    assert.equal(await page.getAttribute('.info .heart', 'aria-pressed'), 'true');
    await page.click('.info .heart');
    assert.equal(await page.getAttribute('.info .heart', 'aria-pressed'), 'false');
    assert.equal(await page.getAttribute('#hero', 'src'), first);
    for (const p of products) {
      await goto('product.html?code=' + p.code);
      await page.locator('#hero').evaluate((img) => img.decode());
      await layout();
      assert.equal(await page.locator('.thumb[aria-pressed=true]').count(), 1);
    }
    await goto('footwear.html');
    await page.waitForSelector('.card img');
    await layout();
    await goto('outfit.html');
    await page.getByText('Look belum tersedia.').waitFor();
    assert.equal(await page.getAttribute('.back', 'href'), './index.html#catalog');
    await layout();
    await goto('burgundy-city-edit.html');
    await page.waitForURL('**/catalog.html');
    failBackup = true;
    await goto('catalog.html');
    await page.waitForSelector('.empty button');
    failBackup = false;
    await page.click('.empty button');
    await cards.first().waitFor();
    assert.equal(await cards.count(), products.length);
    failImages = true;
    await goto('catalog.html');
    await page.waitForSelector('.card .missing');
    await goto('product.html?code=' + products[0].code);
    await page.waitForSelector('.gallery .missing');
    failImages = false;
    api = [products[0], { ...products[1], is_published: false }];
    await goto('index.html');
    await cards.first().waitFor();
    assert.equal(await cards.count(), 1);
    api = [];
    await goto('index.html');
    await page.waitForSelector('.empty');
    assert.equal(await cards.count(), 0);
    await goto('product.html?code=' + products[0].code);
    await page
      .getByText(/tidak ditemukan/i)
      .first()
      .waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, 'PASS');
  }
} finally {
  await browser.close();
}
