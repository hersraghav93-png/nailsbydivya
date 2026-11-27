const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
const home = read("index.html");
const schema = JSON.parse(home.match(/<script[^>]*id="studio-structured-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const origin = "https://nailsbydivya.store";
const productLinks = [...home.matchAll(/class="product-title-link" href="\.\/\?set=([^"]+)"/g)].map((match) => match[1]);

function metadataPage(search) {
  const elements = new Map();
  const graph = { textContent: JSON.stringify(schema) };
  elements.set('link[rel="canonical"]', { href: origin + "/" });
  const document = {
    title: "Nails by Divya",
    head: {
      append(element) {
        const [attribute, name] = Object.entries(element.attributes)[0];
        elements.set(`meta[${attribute}="${name}"]`, element);
      },
    },
    querySelector(selector) { return elements.get(selector) || null; },
    querySelectorAll() { return []; },
    getElementById(id) { return id === "studio-structured-data" ? graph : null; },
    createElement() {
      return { attributes: {}, setAttribute(key, value) { this.attributes[key] = value; } };
    },
  };
  const context = { document, window: {}, location: { search }, URL, URLSearchParams };
  vm.runInNewContext(read("seo.js"), context);
  return {
    document,
    seo: context.window.NailsSeo,
    canonical: () => elements.get('link[rel="canonical"]').href,
    meta: (attribute, name) => elements.get(`meta[${attribute}="${name}"]`)?.content,
    products: () => JSON.parse(graph.textContent)["@graph"].filter((item) => item["@type"] === "Product"),
  };
}

const product = {
  sku: "WORK-002", name: "Classic Micro French", description: "Natural pink with white French tips.",
  primaryImageUrl: "assets/products/work/WORK-002/herowork2.jpg",
  effectivePrice: 642.5, basePrice: 1099, isAvailable: true, isMadeToOrder: true,
};

test("all 20 active product routes are present in source links and the canonical sitemap", () => {
  assert.equal(productLinks.length, 20);
  assert.equal(new Set(productLinks).size, 20);
  assert(!productLinks.includes("PAR-009"));
  assert(!productLinks.includes("CAS-004"));
  const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(urls.length, 24);
  assert.equal(new Set(urls).size, 24);
  for (const sku of productLinks) assert(urls.includes(origin + "/?set=" + sku));
  for (const url of urls) assert(!/index\.html|account\.html|admin\.html|from=|PAR-009|CAS-004/.test(url));
});

test("the public pages have unique titles, descriptions, canonical URLs and valid JSON-LD", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const file of ["index.html", "press-on-nails-india.html", "nail-extensions.html", "nail-art.html"]) {
    const html = read(file);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert(!titles.has(title));
    assert(!descriptions.has(description));
    titles.add(title);
    descriptions.add(description);
    const canonical = file === "index.html" ? origin + "/" : origin + "/" + file;
    assert(html.includes(`rel="canonical" href="${canonical}"`));
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    assert(html.includes('property="og:image:alt"'));
    for (const block of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      JSON.parse(block[1]);
    }
  }
});

test("the homepage links directly to each existing SEO landing page", () => {
  for (const file of ["press-on-nails-india.html", "nail-extensions.html", "nail-art.html"]) {
    assert(home.includes(`href="${file}"`));
  }
  for (const file of ["index.html", "account.html", "press-on-nails-india.html", "nail-extensions.html", "nail-art.html"]) {
    assert(!read(file).includes('href="index.html'));
  }
});

test("business markup uses the verified brand, service areas and contact hours", () => {
  assert(!JSON.stringify(schema).includes('"NailSalon"'));
  assert(!JSON.stringify(schema).includes('"address"'));
  assert(!JSON.stringify(schema).includes('"aggregateRating"'));
  const business = schema["@graph"].find((item) => item["@id"] === origin + "/#business");
  assert.equal(business["@type"], "Organization");
  assert.equal(business.contactPoint.telephone, "+91 84473 91310");
  assert.equal(business.contactPoint.hoursAvailable.opens, "12:00");
  assert.equal(business.contactPoint.hoursAvailable.closes, "18:00");
  assert.equal(business.contactPoint.hoursAvailable.dayOfWeek.length, 6);
  assert(!business.contactPoint.hoursAvailable.dayOfWeek.includes("Monday"));
});

test("all product canonicals are stable and drop tracking parameters", () => {
  for (const sku of productLinks) {
    const page = metadataPage("?set=" + sku.toLowerCase() + "&from=divv&utm_source=test");
    page.seo.updateProduct({ ...product, sku }, true);
    const url = origin + "/?set=" + sku;
    assert.equal(page.canonical(), url);
    assert.equal(page.meta("property", "og:url"), url);
    assert.equal(page.products()[0].url, url);
  }
});

test("initial product metadata works before the catalogue resolves and has no unverified offer", () => {
  const page = metadataPage("?set=WORK-002");
  page.seo.updateProduct(product);
  assert.match(page.document.title, /Classic Micro French/);
  assert.equal(page.meta("name", "description"), product.description);
  assert.equal(page.products().length, 0);
});

test("verified product offers use the supplied authoritative price and made-to-order status", () => {
  const page = metadataPage("?set=WORK-002");
  page.seo.updateProduct(product, true);
  const item = page.products()[0];
  assert.equal(item.offers.price, "642.50");
  assert.equal(item.offers.priceCurrency, "INR");
  assert.equal(item.offers.availability, "https://schema.org/MadeToOrder");
  assert.equal(item.image, origin + "/" + product.primaryImageUrl);
  assert.equal(item.offers.priceValidUntil, undefined);
  assert.equal(item.aggregateRating, undefined);
});

test("unavailable products cannot be marked as in stock", () => {
  const page = metadataPage("?set=WORK-002");
  page.seo.updateProduct({ ...product, isAvailable: false }, true);
  assert.equal(page.products()[0].offers.availability, "https://schema.org/OutOfStock");
  page.seo.markUnavailable();
  assert.equal(page.products().length, 0);
  assert.equal(page.meta("name", "robots"), "noindex, follow");
});

test("archived, malformed or stale product data never produces a purchasable offer", () => {
  const page = metadataPage("?set=WORK-002");
  page.seo.updateProduct({ ...product, sku: "PAR-009" }, true);
  assert.equal(page.products().length, 0);
  page.seo.updateProduct({ ...product, effectivePrice: null }, true);
  assert.equal(page.products()[0].offers, undefined);
  page.seo.updateProduct({ ...product, isArchived: true }, true);
  assert.equal(page.products().length, 0);
  assert.equal(page.meta("name", "robots"), "noindex, follow");
});

test("homepage quick views retain homepage metadata and carry no individual Product markup", () => {
  const page = metadataPage("");
  page.seo.updateProduct(product, true);
  assert.equal(page.canonical(), origin + "/");
  assert.equal(page.document.title, "Nails by Divya");
  assert.equal(page.products().length, 0);
});

test("account and admin stay excluded from indexing while crawler access stays open", () => {
  for (const file of ["account.html", "admin.html"]) {
    assert(read(file).includes('content="noindex, nofollow"'));
  }
  assert(read("robots.txt").includes("Allow: /"));
  assert(read("robots.txt").includes(origin + "/sitemap.xml"));
});
