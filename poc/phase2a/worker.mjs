const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

function errorPage(status, message) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Nails by Divya</title><h1>${escapeHtml(message)}</h1><a href="/">Return to the collection</a></html>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

export async function passthrough(request, origin, fetcher = fetch) {
  const input = new URL(request.url);
  const target = new URL(origin);
  target.pathname = input.pathname;
  target.search = input.search;
  if (target.hostname === input.hostname) return errorPage(503, "Origin configuration needs review");
  const headers = new Headers();
  for (const name of ["Accept", "Accept-Encoding", "If-None-Match", "If-Modified-Since", "Range"]) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  let upstream;
  try {
    upstream = await fetcher(target, { method: request.method, headers, redirect: "manual", signal: AbortSignal.timeout(10000) });
  } catch { return errorPage(503, "The studio page is temporarily unavailable"); }
  const response = new Response(upstream.body, upstream);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  const location = response.headers.get("Location");
  if (location) {
    const redirect = new URL(location, target);
    if (redirect.origin === target.origin) response.headers.set("Location", input.origin + redirect.pathname + redirect.search);
  }
  return response;
}

function productModal(html) {
  const start = html.search(/<div[^>]*id="product-modal"/);
  if (start < 0) throw new Error("Missing product template");
  const tags = /<div\b[^>]*>|<\/div>/g;
  tags.lastIndex = start;
  let depth = 0;
  for (let match; (match = tags.exec(html));) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(start, tags.lastIndex);
  }
  throw new Error("Incomplete product template");
}

export async function productResponse(request, env, fetcher = fetch) {
  const started = performance.now();
  const url = new URL(request.url);
  const slug = url.pathname.match(/^\/products\/([a-z0-9-]+)\/$/)?.[1];
  if (!slug) return errorPage(404, "This product page was not found");
  try {
    const listResponse = await fetcher(env.API_ORIGIN + "/api/products?limit=100", { signal: AbortSignal.timeout(75000) });
    if (!listResponse.ok) return errorPage(503, "The catalogue is temporarily unavailable");
    const list = await listResponse.json();
    if (!Array.isArray(list.products)) return errorPage(503, "The catalogue is temporarily unavailable");
    const listed = list.products.find((item) => item.slug === slug && item.sku === env.POC_SKU);
    if (!listed) return errorPage(404, "This product page was not found");
    const detailResponse = await fetcher(env.API_ORIGIN + "/api/products/" + encodeURIComponent(listed.sku), { signal: AbortSignal.timeout(75000) });
    if (detailResponse.status === 404) return errorPage(404, "This set is no longer available");
    if (!detailResponse.ok) return errorPage(503, "The catalogue is temporarily unavailable");
    const { product } = await detailResponse.json();
    const apiFinished = performance.now();
    if (product?.isArchived === true) return errorPage(404, "This set is no longer available");
    if (!product || product.sku !== env.POC_SKU || product.slug !== slug ||
        typeof product.name !== "string" || typeof product.description !== "string" ||
        !Number.isFinite(product.effectivePrice) || product.effectivePrice <= 0 ||
        !Number.isFinite(product.basePrice) || product.basePrice <= 0 ||
        typeof product.isAvailable !== "boolean") {
      return errorPage(503, "The catalogue is temporarily unavailable");
    }
    const templateResponse = await fetcher(env.STATIC_ORIGIN + "/index.html", { signal: AbortSignal.timeout(10000) });
    if (!templateResponse.ok) return errorPage(503, "The studio page is temporarily unavailable");
    const html = await templateResponse.text();
    const templateFinished = performance.now();
    const canonical = url.origin + url.pathname;
    const image = product.images?.[0];
    if (!image?.imageUrl) return errorPage(503, "The product photograph is temporarily unavailable");
    const imageUrl = new URL(image.imageUrl, env.STATIC_ORIGIN + "/").href;
    const title = product.name + " Press-On Nails | Nails by Divya";
    const schema = { "@context": "https://schema.org", "@type": "Product", name: product.name, sku: product.sku,
      description: product.description, image: imageUrl, url: canonical, brand: { "@type": "Brand", name: "Nails by Divya" } };
    if (product.isAvailable) schema.offers = { "@type": "Offer", url: canonical, priceCurrency: "INR", price: product.effectivePrice.toFixed(2), availability: "https://schema.org/MadeToOrder" };
    const money = (price) => "₹" + price.toLocaleString("en-IN");
    const price = product.isAvailable
      ? `${product.isPromoApplied ? `<del>${escapeHtml(money(product.basePrice))}</del> ` : ""}<strong>${escapeHtml(money(product.effectivePrice))}</strong>${product.isPromoApplied ? ' <span class="catalog-offer-label">Offer price</span>' : ''}`
      : "This set is currently unavailable";
    const modal = await new HTMLRewriter()
      .on("#product-modal", { element(e) { e.setAttribute("class", "studio-product-page"); e.removeAttribute("aria-hidden"); e.removeAttribute("role"); } })
      .on("#product-modal-title", { element(e) { e.replace(`<h1 id="product-modal-title" class="modal-title">${escapeHtml(product.name)}</h1>`, { html: true }); } })
      .on("#product-modal-desc", { element(e) { e.setInnerContent(product.description); } })
      .on("#product-modal-category", { element(e) { e.setInnerContent((product.categoryName || product.categoryId) + " press-ons"); } })
      .on("#product-modal-image", { element(e) { e.setAttribute("src", imageUrl); e.setAttribute("alt", image.altText || product.name); e.setAttribute("fetchpriority", "high"); } })
      .on("#product-modal-price", { element(e) { e.setInnerContent(price, { html: true }); } })
      .on("#product-modal-add-bag, #product-modal-checkout-btn", { element(e) { e.setAttribute("disabled", ""); if (!product.isAvailable) e.setAttribute("hidden", ""); } })
      .transform(new Response(productModal(html))).text();
    const adapter = product.isAvailable ? `<script>initProductPage = function () { productPageSku = ${JSON.stringify(product.sku)}; const modal = document.getElementById('product-modal'); document.getElementById('main-content').append(modal); openProductModalFromCard(document.querySelector('article[data-product-sku="${product.sku}"]'), { fromDivv: new URLSearchParams(location.search).get('from') === 'divv' }); };</script>` : "";
    const output = new HTMLRewriter()
      .on("html", { element(e) { e.setAttribute("class", "studio-set-route"); } })
      .on("h1", { element(e) { e.tagName = "h2"; } })
      .on('header a[href^="#"], footer a[href^="#"], #cart-empty-shop-btn', { element(e) { const href = e.getAttribute("href"); if (href && href !== "#divv") e.setAttribute("href", "/" + href); } })
      .on("head", { element(e) { e.prepend('<base href="/">', { html: true }); e.append(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`, { html: true }); } })
      .on("title", { element(e) { e.setInnerContent(title); } })
      .on('link[rel="canonical"]', { element(e) { e.setAttribute("href", canonical); } })
      .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', { element(e) { e.setAttribute("content", product.description); } })
      .on('meta[property="og:title"], meta[name="twitter:title"]', { element(e) { e.setAttribute("content", title); } })
      .on('meta[property="og:url"]', { element(e) { e.setAttribute("content", canonical); } })
      .on('meta[property="og:type"]', { element(e) { e.setAttribute("content", "product"); } })
      .on('meta[property="og:image:width"], meta[property="og:image:height"]', { element(e) { e.remove(); } })
      .on('meta[property="og:image:alt"], meta[name="twitter:image:alt"]', { element(e) { e.setAttribute("content", product.name); } })
      .on('meta[property="og:image"], meta[name="twitter:image"]', { element(e) { e.setAttribute("content", imageUrl); } })
      .on('meta[name="robots"]', { element(e) { e.setAttribute("content", "noindex, nofollow"); } })
      .on('script[type="application/ld+json"]', { element(e) { e.remove(); } })
      .on("#product-modal", { element(e) { e.remove(); } })
      .on("#main-content", { element(e) { e.append(modal + '<noscript><p>Enable JavaScript to choose your fit and add this set to your bag.</p></noscript>', { html: true }); } })
      .on("body", { element(e) { e.append(adapter, { html: true }); } })
      .transform(new Response(html));
    const body = await output.text();
    const finished = performance.now();
    return new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
      "Server-Timing": `api;dur=${(apiFinished-started).toFixed(1)}, template;dur=${(templateFinished-apiFinished).toFixed(1)}, render;dur=${(finished-templateFinished).toFixed(1)}, total;dur=${(finished-started).toFixed(1)}` } });
  } catch { return errorPage(503, "The catalogue is temporarily unavailable"); }
}

export default { async fetch(request, env) {
  if (!["GET", "HEAD"].includes(request.method)) return errorPage(405, "This preview only serves public pages");
  if (env.API_ORIGIN !== "https://nailsbydivya-staging-api.onrender.com" ||
      env.STATIC_ORIGIN !== "https://feature-divv-shopping.nailsbydivya-staging.pages.dev") return errorPage(503, "Staging configuration required");
  const url = new URL(request.url);
  // Read-only demonstration of the unchanged, currently live GitHub Pages origin.
  // This is NOT a proposed production fallback route or production API proxy.
  if (url.pathname.startsWith("/__poc/github-pages/")) {
    const target = new URL(request.url);
    target.pathname = url.pathname.slice("/__poc/github-pages".length);
    return passthrough(new Request(target, request), "https://nailsbydivya.store");
  }
  if (url.pathname.startsWith("/products/")) return productResponse(request, env);
  return passthrough(request, env.STATIC_ORIGIN);
} };
