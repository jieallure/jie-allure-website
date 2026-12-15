import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.argv[2] || '_site');
const base = 'http://store.invalid/jie-allure-website/';
const {products} = JSON.parse(readFileSync(resolve(root,'products.json')));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
 for (const width of [320,390,768,1440]) {
  const page = await browser.newPage({viewport:{width,height:900}, serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let failBackup=false, failImages=false, api=null;
  await page.route('**/*', route => {
   const url=route.request().url();
   if (api && url.includes('/rest/v1/public_catalog_products')) return route.fulfill({json:api});
   if (!url.startsWith(base)) return route.abort();
   const path=new URL(url).pathname.slice(new URL(base).pathname.length);
   if ((failBackup && path==='products.json') || (failImages && route.request().resourceType()==='image')) return route.abort();
   return route.fulfill({path:resolve(root,path)});
  });
  const goto = path => page.goto(base+path);
  const layout = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow '+page.url());
  const cards=page.locator('.product-card');
  await goto('index.html#catalog');
  await cards.first().waitFor();
  assert.equal(await cards.count(),products.length);
  await layout();
  if(await page.isVisible('#menuToggle')){
   await page.click('#menuToggle');
   assert.equal(await page.getAttribute('#menuToggle','aria-expanded'),'true');
   await page.keyboard.press('Escape');
   assert.equal(await page.getAttribute('#menuToggle','aria-expanded'),'false');
  }
  const photos=cards.locator('img');
  for(const photo of await photos.all()){
   await photo.scrollIntoViewIfNeeded();
   await photo.evaluate(img=>img.decode());
  }
  const bytes=(await photos.evaluateAll(images=>images.map(img=>img.currentSrc))).reduce((n,url)=>n+statSync(resolve(root,url.slice(base.length))).size,0);
  assert(bytes<500000,"Catalog image budget exceeded at "+width);
  console.log(width,'catalog image bytes',bytes);
  await page.locator('.filters [data-filter]:not([data-filter="all"])').first().click();
  assert(await cards.count()>0 && await cards.count()<products.length);
  await page.fill('#searchInput','no matching products');
  await page.click('.catalog-empty-state button');
  assert.equal(await cards.count(),products.length);
  await page.fill('#searchInput',products[0].code.toLowerCase());
  assert.equal(await cards.count(),1);
  await cards.first().press('Enter');
  await page.waitForSelector('#productModal.open');
  const affiliate=page.locator('#productModal a.marketplace-link').first();
  assert.match(await affiliate.getAttribute('rel'),/sponsored/);
  assert.match(await affiliate.getAttribute('href'),/^https:\/\//);
  const first=await page.getAttribute('#modalImage','src');
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.getAttribute('#modalImage','src'),first);
  await page.keyboard.press('Escape');
  assert(await cards.first().evaluate(el=>el===document.activeElement));
  for(const p of products){
   await goto('product.html?code='+p.code);
   await page.locator('#hero').evaluate(img=>img.decode());
   await layout();
   assert.equal(await page.locator('.thumb[aria-pressed=true]').count(),1);
  }
  await goto('footwear.html');
  await page.waitForSelector('.card img');
  await layout();
  await goto('outfit.html');
  await page.getByText('Look belum tersedia.').waitFor();
  assert.equal(await page.getAttribute('.back','href'),'./index.html#catalog');
  await layout();
  await goto('burgundy-city-edit.html');
  await page.waitForURL('**/index.html#catalog');
  failBackup=true;
  await goto('index.html');
  await page.waitForSelector('.catalog-error');
  await page.fill('#searchInput',products[0].code);
  failBackup=false;
  await page.click('.catalog-error button');
  await cards.first().waitFor();
  assert.equal(await cards.count(),1);
  failImages=true;
  await goto('index.html#catalog');
  await cards.first().click();
  await page.waitForSelector('.missing .gallery-caption');
  await goto('product.html?code='+products[0].code);
  await page.waitForSelector('.gallery .note:visible');
  failImages=false;
  api=[products[0],{...products[1],is_published:false}];
  await goto('index.html');
  await cards.first().waitFor();
  assert.equal(await cards.count(),1);
  api=[];
  await goto('index.html');
  await page.waitForSelector('.catalog-empty-state');
  assert.equal(await cards.count(),0);
  await goto('product.html?code='+products[0].code);
  await page.getByText(/tidak ditemukan/i).first().waitFor();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'PASS');
 }
} finally { await browser.close(); }
