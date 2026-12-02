// Read-only hosted verification. Never submits orders, bookings or sign-in emails.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = process.env.POC_URL || 'https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
const output = path.resolve(__dirname, '../.cleanup-verification/phase2c');
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true });
  const result = { base, noJavaScript: [], shopping: [], errors: [], network: [] };
  try {
    for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
      const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 1000 } });
      const page = await context.newPage();
      const response = await page.goto(base + '/products/classic-micro-french/', { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('#product-modal-title').innerText(), 'Classic Micro French');
      assert.match(await page.locator('#product-modal-price').innerText(), /1,099.*599/s);
      assert.equal(await page.locator('#product-modal-image').evaluate(e => e.complete && e.naturalWidth > 0), true);
      assert.equal(await page.locator('#product-modal-add-bag').isDisabled(), true);
      await page.screenshot({ path: path.join(output, `hosted-no-js-${width}.png`), fullPage: true });
      result.noJavaScript.push({ width, status: response.status(), price: await page.locator('#product-modal-price').innerText(), overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
      fs.writeFileSync(path.join(output, 'hosted-first-response.html'), await response.text());
      fs.writeFileSync(path.join(output, 'hosted-first-response-headers.json'), JSON.stringify(await response.allHeaders(), null, 2));
      await context.close();
    }
    for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      const page = await context.newPage();
      page.on('pageerror', e => result.errors.push({ width, message: e.message }));
      page.on('response', r => { if (r.url().includes('/api/')) result.network.push({ width, url: r.url(), status: r.status() }); });
      // Writes are blocked at the browser boundary; only public reads reach staging.
      await page.route('**/*', async route => {
        const r = route.request();
        const u=new URL(r.url());
        const fixtureCart=u.origin==='https://nailsbydivya-staging-api.onrender.com' && ((u.pathname==='/api/cart/items'&&r.method()==='POST')||(u.pathname==='/api/cart'&&r.method()==='DELETE'));
        if (!['GET', 'HEAD', 'OPTIONS'].includes(r.method())&&!fixtureCart) return route.abort('blockedbyclient');
        return route.continue();
      });
      await context.addInitScript(() => sessionStorage.setItem('DIVV_SESSION_HISTORY', JSON.stringify([{ role: 'user', content: 'Sizing context fixture; no AI request' }])));
      await page.goto(base + '/products/classic-micro-french/?from=divv', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.querySelector('#product-modal-price').textContent.includes('599'), { timeout: 25000 });
      await page.locator('#product-modal-add-bag').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('#product-modal-add-bag').disabled, { timeout: 20000 });
      assert.equal(await page.locator('#product-modal-desc').innerText(),await page.evaluate(()=>window.NBD_PUBLICATION.product.description));
      const gallery = page.locator('#product-detail-gallery button');
      assert.ok(await gallery.count()>0,'Gallery initialized');
      {
        const labels=await gallery.allTextContents();
        assert.ok(labels.includes('Design card'),'Existing genuine design reference retained');
        assert.deepEqual(labels,['On-hand photo','Design card'],'One photograph plus its genuine illustration');
      }
      const broken=await page.locator('img').evaluateAll(nodes=>nodes.filter(n=>n.getBoundingClientRect().height>0&&n.complete&&!n.naturalWidth).map(n=>n.src));
      assert.deepEqual(broken,[]);
      const custom = page.locator('#product-modal [data-size="Custom"]');
      await custom.click();
      assert.equal(await page.locator('#modal-custom-measurements').isVisible(), true);
      await page.locator('#product-modal [data-size="S"]').click();
      assert.equal(await page.locator('#modal-custom-measurements').isVisible(), false);
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(output, `hosted-shopping-${width}.png`), fullPage: true });
      try {
        const added=page.waitForResponse(r=>r.url().endsWith('/api/cart/items')&&r.request().method()==='POST');
        await page.locator('#product-modal-add-bag').click();
        assert.equal((await added).status(),201);
        const bag=await page.evaluate(async()=>{const r=await window.NailsApi.getCart();return {items:r.items.map(i=>({sku:i.sku,unitPrice:i.unitPrice})),totals:r.totals};});
        assert.equal(bag.items[0].sku,'WORK-002');assert.equal(bag.items[0].unitPrice,599);
        await page.locator('#cart-checkout-cta').click();
        await page.waitForFunction(()=>document.querySelector('#checkout-total-val').textContent.includes('599'));
        await page.screenshot({path:path.join(output,`hosted-checkout-review-${width}.png`),fullPage:true});
        result.shopping.push({width,guestBagAndReview:bag.items,orderSubmitted:false});
        await page.locator('#checkout-modal-close').click();
      } finally {await page.evaluate(async()=>{await window.NailsApi.clearCart();});}
      await page.locator('#product-return-divv').click();
      await page.waitForFunction(() => document.querySelector('#divv-widget-body').textContent.includes('Sizing context fixture'), { timeout: 20000 });
      const divvOpen = await page.locator('#divv-widget-modal').getAttribute('aria-hidden');
      const api = await page.evaluate(async () => {
        const cart = await window.NailsApi.getCart();
        let auth;
        try { auth = await window.NailsApi.getCurrentUser(); } catch (e) { auth = { status: e.status, code: e.code }; }
        return { cart: { itemCount: cart.cart?.items?.length, hasCart: Boolean(cart.cart) }, auth, history: sessionStorage.getItem('DIVV_SESSION_HISTORY'), canonical: document.querySelector('link[rel="canonical"]').href };
      });
      result.shopping.push({ width, price: await page.locator('#product-modal-price').innerText(), divvOpen, api, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
      await context.close();
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(output, 'browser-results.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
