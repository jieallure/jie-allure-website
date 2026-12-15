import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = 'http://127.0.0.1:3000/';
const { products } = JSON.parse(readFileSync(new URL('../products.json', import.meta.url)));
const live = process.argv.includes('--live');
const engine = { chromium, firefox, webkit }[process.argv[2]];
const browser = await engine.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      serviceWorkers: 'block',
    });
    const errors = [],
      reads = new Set();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.url().includes('/rest/v1/') && r.ok())
        reads.add(new URL(r.url()).pathname.split('/').pop());
    });
    await page.route('**/*', (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET') return r.abort();
      if (
        url.origin + '/' === base ||
        (live && url.hostname === 'hxxvdkvklptbxxrzfcyg.supabase.co')
      )
        return r.continue();
      return r.abort();
    });
    page.setDefaultTimeout(15000);
    const layout = async () =>
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        page.url(),
      );
    await page.goto(base);
    const cards = page.locator('.product-card');
    await cards.first().waitFor();
    assert.equal(await cards.count(), products.length);
    await layout();
    await page.goto(base + 'index.html#collections');
    await page.waitForURL('**/catalog.html');
    await cards.first().waitFor();
    await layout();
    for (const category of new Set(products.map((p) => p.category))) {
      await page.click('.tabs a[href$="=' + category + '"]');
      await cards.first().waitFor();
      assert.equal(await cards.count(), products.filter((p) => p.category === category).length);
      await layout();
      await page.click('.breadcrumb a');
      await page.waitForSelector('#searchInput');
    }
    for (const p of products) {
      await page.fill('#searchInput', p.code);
      await cards.first().waitFor();
      assert.equal(await cards.count(), 1);
      const price = new Intl.NumberFormat('id-ID').format(p.price_idr);
      assert((await cards.locator('.price').innerText()).includes(price));
      await cards.locator('img').scrollIntoViewIfNeeded();
      await cards.locator('img').evaluate((i) => i.decode());
      assert.equal(await cards.locator('a').getAttribute('href'), './product.html?code=' + p.code);
    }
    for (const p of products) {
      await page.goto(base + 'product.html?code=' + p.code);
      await page.waitForSelector('#hero');
      await layout();
      assert(
        (await page.innerText('.price')).includes(
          new Intl.NumberFormat('id-ID').format(p.price_idr),
        ),
      );
      const link = page.locator('#marketplaces a').first();
      assert.equal(await link.getAttribute('href'), p.marketplaces.shopee.affiliate_url);
      assert.match(await link.getAttribute('rel'), /sponsored/);
      const buttons = page.locator('.thumb');
      assert.equal(
        await buttons.count(),
        new Set([p.image_url, ...p.gallery.map((g) => g.src)]).size,
      );
      await page.locator('#hero').evaluate((i) => i.decode());
      if ((await buttons.count()) === 1) assert(await buttons.first().isHidden());
      for (const button of await page.locator('.thumb:visible').all()) {
        await button.click();
        await page.locator('#hero').evaluate((i) => i.decode());
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
      }
    }
    await page.goto(base + 'outfit.html');
    await page.getByText('Look belum tersedia.').waitFor();
    if (live)
      for (const table of ['public_catalog_products', 'looks', 'outfits'])
        assert(reads.has(table), table);
    assert.deepEqual(errors, []);
    console.log('PASS', browser.version(), width, products.length, 'products');
    await page.close();
  }
} finally {
  await browser.close();
}
