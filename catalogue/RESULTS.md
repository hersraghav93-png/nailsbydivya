# Phase 2B — verified static catalogue, operational publication gate

## Verdict

**NO-GO for unattended publication or production migration.** Catalogue-derived static delivery is demonstrated and meets the small-sample static response-time objective. The remaining blocker is activating and observing secure automatic reconciliation; this isolated branch cannot enable a default-branch GitHub workflow under the current no-merge boundary. The credential also lacks workflow-upload scope. No permission boundary was bypassed.

The inactive workflow template, coordinator, signed event endpoint and failure/recovery tests are implemented. Manual deployments and fixture tests are explicitly **not** evidence of working scheduled publication. No production merge, deployment, DNS change, migration, catalogue mutation or price/promotion change occurred.

## Staging delivery and revisions

- Review alias: https://seo-phase2b-static.nailsbydivya-staging.pages.dev/
- Representative product: https://seo-phase2b-static.nailsbydivya-staging.pages.dev/products/classic-micro-french/
- Final immutable preview: https://7105233c.nailsbydivya-staging.pages.dev/
- Final Pages deployment: `7105233c-8b2b-4573-9cf4-1e27798b3e8c` (preview environment; independently verify status and HTTP content, not upload acceptance alone).
- Final runtime source: frontend `4db67688665e9f52a91b42cb15d0f76a644c25e1`, branch `seo/phase-2b-static`.
- Frontend implementation commits: `114b56e87fc29f5c7b7b2c9b2ec204a579f4c31c`, `1ae4619871a681e8714f3616f62402edebca1133`, `ae606546150914013d19e521736c1c32132a2771`, `4db67688665e9f52a91b42cb15d0f76a644c25e1`. The subsequent evidence/test/template/publisher-guard commit does not change the deployed Worker runtime.
- Final candidate preflight: `2e335e24-983f-4196-b710-66c806a74932`; all 20 generated documents compared with expected HTML/schema before publishing the identical bytes to the review alias.
- Worker artifact SHA-256: `cb5b18ddfe5854bf9440ca6661c61e9e82462467ccbe2f18da9856cd103c54fa`.
- Catalogue content revision: `7edfd82c96eb72dd0348f4e8eff2394cb0f4642e0251d7367dfd615ddc9d0ea3`.
- Source verification: `2026-12-02T19:26:05.145Z`; expiry: `2026-12-02T20:26:05.145Z`. This preview intentionally stops advertising prices/offers and disables product purchases after expiry until a genuinely fresh export is published. Redeployment alone does not renew it.
- Backend compatible source branch: `seo/phase-2b-static`, final `b4b74bea1ed2e571519599c9c52da5da107193dc`. Core export/identity commit `0b335d69f55ccf7130aff6e4a59fd18c7007f90e`; notification safety `2bdccc54f414950687747783419a94f44551cade`; atomic admin edits `b4b74bea1ed2e571519599c9c52da5da107193dc`.
- Final immutable artifact retained on `catalogue/phase2b-artifacts`: `13b8f542cf86ef50adc01b06d9d48e66e8991213`. This branch contains generated publication bytes and a manifest, not production source or a manually maintained price list.
- Backend staging integration branch: `seo/phase-2b-staging`, final runtime `7d31c864af4cfcede0ea684b8773eb2cdb2b8e99`. It preserves the existing staging-specific configuration. Existing Render service remains on `feature/phase-4a-staging-integration`, fast-forwarded only with these compatible staging changes.
- Render deployment: `dep-dc86vv8u01pc73e7omfg`, independently reported **live** at the above staging revision.

## Architecture and authoritative data

See [architecture and lifecycle](README.md). The exporter reads the existing products, approved design mappings, genuine images, actual variants and existing promotion engine in one read-only repeatable-read transaction. A strict public projection excludes database IDs, unpublished/archived records, customers and internal fields. Multi-statement admin product/media writes now commit atomically before sending a signed publication hint. No route-history table or other migration is added.

The generator uses one validated snapshot for visible product HTML, homepage cards, metadata, JSON-LD, canonical routes, sitemap and the future-feed public projection. Checked-in fixture data is used only by tests. Builds never take prices from that fixture or from browser input.

The edge performs a static document lookup and lossless fragment join. It does not call Render, fetch a catalogue, query a database or render a product template. CSS/JavaScript/application shells are in the artifact. Genuine photography/font assets use the fixed existing static origin `https://feature-divv-shopping.nailsbydivya-staging.pages.dev`; two genuine Phase 1 brand derivatives are bundled because that older origin lacks them. HTML fallbacks masquerading as assets are rejected. The static origin is a distinct existing preview; it does not route through this Worker, so it cannot recursively call itself.

Existing API calls continue to `https://nailsbydivya-staging-api.onrender.com`. Guest bags, authenticated APIs, checkout and provider requests retain their existing architecture and authorization. A product page's selected SKU, gallery, fit selection and Divv return context use the existing application code. Backend order calculation remains authoritative.

## HTTP, SEO and structured data

- All **20** genuine active product URLs return 200 with one H1, backend description, image, title, canonical, Open Graph/Twitter data, Product and BreadcrumbList JSON-LD in the initial response. JavaScript-disabled Chromium verifies meaningful pages at seven widths.
- API base/effective prices agree with all 20 visible detail prices and Offer prices. Homepage has 20 generated cards. The complete observed comparison is in the evidence JSON and table below.
- Names can change without changing published slugs. Collision checks cover published and retired identities. Existing `/?set=SKU` routes redirect to the exact new URL; Divv's return parameter survives. `/index.html` and missing trailing slashes normalize with 308.
- `PAR-009` / Electric Lavender and `CAS-004` / Molten Chrome Ripple return 410 through both old and new product routes. Unknown product routes return 404. Neither retirement is purchasable through the public listing/detail/cart/order paths.
- Active sitemap: **24 canonical public URLs** (20 products, home, three existing SEO landing pages). No account/admin or retired route. Identical verification refreshes and backend-only timestamp updates retain lastmod; meaningful content/price/availability/photo/template changes update it. On expiry, product entries are omitted without deleting non-product entries.
- Structured-data tests parse every JSON-LD document and compare name, description, SKU, price, image and URL with the same public data. These are application/schema consistency checks, **not** a Google Rich Results Test or Merchant Center approval.
- These products are handmade to order. Visible text and a factual Product `additionalProperty` convey that. The optional Offer availability field is omitted for made-to-order products because Google's documented accepted list does not include schema.org's development `MadeToOrder` enum. Ready-stock claims, GTINs, MPNs, reviews, ratings, shipping or returns are not invented. Merchant-listing policy/availability mapping remains separate work.
- Every staging/immutable-preview response carries `X-Robots-Tag: noindex, nofollow`; HTML also has noindex. Robots permits Googlebot, Bingbot and OAI-SearchBot fetching so search crawlers can see noindex; its wildcard remains disallowed, preserving existing staging training restrictions, following [Google's noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing). These are crawler directives, not access control or a guarantee about non-compliant crawlers. No preview was submitted for indexing.
- Ordinary browser, Googlebot, Bingbot, OAI-SearchBot and GPTBot received byte-identical product HTML in the HTTP test. This verifies content parity, not authenticated crawler identity or live indexing. Existing production wildcard training permissions remain unchanged; search discovery is distinct from a future training-policy decision.
- No production CDN/WAF/bot rule changed. Any future verified-crawler exceptions require IP/identity verification, not a user-agent allowlist. Google's current Search Essentials/AI guidance and OpenAI crawler documentation are linked in README. Bing's official public help page required JavaScript during retrieval; no completed Bing policy validation or submission is claimed.

## Freshness, failure and recovery evidence

Owner-approved policy is a **five-minute target**, **one-hour maximum verified age**. Scheduling/provider delays prevent a hard five-minute SLA; monitoring and observed reconciliation are required before rollout.

1. Deterministic generation, missing/empty/invalid data, variant validation, unavailable products, price changes, creation/removal, immutable slugs, lastmod and expiry are tested using isolated fixtures.
2. Duplicate events, out-of-order snapshots, overlapping publishers, missed hints, build/deploy failure and hosted-manifest recovery are tested. Failed collection/build retains the previous complete publication; it never publishes an empty catalogue.
3. The signed, bounded hint accepts only a fixed repository event. Bad/expired signatures, malformed events, missing credentials and dispatch failures fail safely. It cannot choose a repository/branch or inject a product/price. The hosted unconfigured endpoint genuinely returns 503; no successful live dispatch is claimed.
4. Browser fault injection blocks every Render request: product HTML, images and verified prices remain present. A future browser-clock fixture removes offers/price text and disables purchases; pure HTTP-router expiry tests also verify no backend dependency, no Offer schema, feed 503 and expired sitemap handling.
5. Actual staging rollback: A (`46b80ca8-e02c-4729-86b7-002231cabbab`, verified 18:38:24.540Z) → B (`317a80f0-bbb8-4ef1-8bc1-6b572064405b`, verified 19:09:15.890Z) → A (`9f69853e-01d3-46da-b297-a0661451057f`). A was checked against a fresh authoritative snapshot before rollback. Independent HTTP at **19:15:11.609Z** confirmed A's original timestamp/markup/price restored, without resetting age. Recovery then deployed the final current renderer and newer valid snapshot. These are staging revisions only.
6. Rollback rejects old commercial data, expired artifacts, lost slug identities and lost retirement history. If prices change, rebuild a known-good renderer with a fresh export; do not resurrect an older offer. An uncertain post-alias verification failure requires inspecting/reconciling the actual hosted manifest before retrying.

7. **Real hosted expiry, without a simulated clock:** at `2026-12-02T19:39:25.330Z`, the original immutable A preview had genuinely passed its one-hour deadline. Raw HTTP still returned meaningful product HTML (200), but displayed “Price being refreshed — please ask Divya.”, omitted Product.offers, disabled purchase, returned public feed 503 and contained zero product sitemap entries. The newer review alias remained fresh. Evidence: `real-expiry-http.json` and `real-expiry-response.html`.

## Performance measurements

Client-side raw HTTP timings from the same workstation; no JavaScript, images or application API calls in the measurement loop. Percentiles are descriptive for small samples, not field Core Web Vitals. Median uses the central pair; p75/p95 use nearest rank.

| Sample | n | Total response range | Median | p75 | p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Phase 2A request-time renderer | Prior evidence | 202–254 ms warm; successful cold request 23.5 s | See Phase 2A | — | — |
| Phase 2A static benchmark | 4 | approximately 15–26 ms | See Phase 2A | — | — |
| Phase 2B initial warm | 12 | 13.53–128.26 ms | 26.68 ms | 36.12 ms | 128.26 ms |
| Phase 2B after 16 minutes idle | 8 | 11.16–55.33 ms | 13.66 ms | 15.39 ms | 55.33 ms |
| Final renderer warm | 12 | 11.38–109.12 ms | 13.15 ms | 14.23 ms | 109.12 ms |

All measured Phase 2B responses were 200 with the expected catalogue revision. Connection setup/edge/network outliers remain; steady requests are close to the static benchmark. The post-idle database endpoint metadata was observed idle with suspension at 18:56:31Z before the later explicit catalogue refresh, while static product responses succeeded. Database wake-up is absent from the product response path. This does not establish database causality for Phase 2A's cold delay. Remote Worker CPU time and browser LCP were not independently instrumented.

Final artifact is approximately 1.72 MB uncompressed / 262 KB gzip transfer for upload. The Worker contains all documents but each browser receives its requested document only. Existing high-quality photography is preserved; responsive derivatives/LCP remain Phase 3, not a claim that page-load performance is solved.

## Application regressions and responsive results

- Frontend named suites: auth UX/error mapping, checkout retries, customer email auth, production routing, SEO and storefront polish: **20 top-level tests passed**, including the legacy suites' internal assertions (storefront polish 62/62).
- Static/catalogue suite: **20 passed, 0 failed**; covers deterministic output, all 20 pages, lifecycle, failures, rollback, release-gate HTML validation, variant safety, asset fallback and staging noindex visibility.
- Disposable PostgreSQL regression runner: catalogue publication/export/atomic writes; catalogue-to-checkout pricing; checkout ownership/retries; commerce **28/28**; customer email auth **9/9**; email delivery fixtures; payment verification **34/34**; account switching/session isolation. **All eight suites passed**. Checkout ownership includes 17 groups, tampered prices, guest/authenticated owners and migration rollback only inside the disposable cluster.
- Isolated Firebase separation, Delhi booking schedule and Divv provider-recovery tests: **9 passed**. Backend `npm run build` passed its existing no-op build script; there is no compiled backend build to claim.
- Static build succeeded; development dependency audit reports **0 vulnerabilities** after pinning the transitive websocket fix. No production dependency was added.
- Hosted no-JavaScript product and JavaScript homepage checks: **320, 360, 390, 430, 768, 1024, 1440 px**. No measured horizontal overflow; genuine product/brand images load.
- Hosted JavaScript product shopping at all seven widths (320, 360, 390, 430, 768, 1024, 1440): one genuine on-hand photograph plus its real design card, full authoritative description, custom/preset sizing, actual anonymous cart add (201), backend unit price ₹599, bag and checkout review ₹599, cart cleared in finally; Divv context fixture survives return. **No order submitted**.
- All six service dialogs checked at 390/1440 (12 openings). Custom-quote services correctly require the existing quote-continue step before showing the form; no booking submitted. Existing three SEO landing pages and account shell checked at both widths. No uncaught JavaScript exceptions were collected. Anonymous `/api/auth/me` 401 is expected, not a provider outage.
- Hosted provider-failure and browser-expiry fixtures passed. Authenticated sign-in, real email delivery, payment, actual order creation and a live Divv provider conversation were **not** exercised on hosted staging. Their isolated backend fixtures protect behavior; they are not substitutes for hosted acceptance.

### Failures discovered and resolved

- Initial staging Commerce/catalogue test setup still expected retired CAS-004 / 22 purchasable SKUs. Reconciled with the already-approved active-product fixtures; no role, authorization or price protection weakened. Final Commerce passed 28/28.
- Initial development-tool audit found a websocket DoS advisory; final pinned dependency audit is clean.
- Screenshot inspection found broken optimized logo/favicon because the older origin returned homepage HTML for absent files. Bundled the genuine local derivatives and reject HTML asset fallbacks; final screenshot/browser checks pass.
- Nested product routes resolved relative image URLs against the document URL rather than `<base>`, creating duplicate gallery entries. Resolution now uses `document.baseURI`; the real design reference is retained. No fake additional views.
- Existing quick-view copy shortening also shortened dedicated generated pages after hydration. Generated pages now retain the full backend description; quick views keep their established concise behavior.
- Two new browser assertions initially assumed the label `Photo` instead of `On-hand photo`, and expected a custom-quote form before its deliberate continue step. Corrected these test assumptions after inspecting actual UI behavior. A variant-safety fixture initially assumed a product already had variants; now it explicitly supplies malformed data. Final assertions genuinely exercise the intended conditions.
- GitHub workflow push was rejected for missing workflow scope. The implementation is pushed successfully with the inactive workflow template under `catalogue/workflows/`; no credential/scope change or production-branch workaround was attempted.

## Changed-file inventory

Frontend Phase 2B changes only (relative to reviewed Phase 2A `158010c`):

- `script.js`: snapshot hydration, canonical product links, expiry controls, full generated-page descriptions and base-aware gallery identity; existing purchase calculations remain server-side.
- `catalogue/model.mjs`, `render.mjs`, `build.mjs`, `router.mjs`: validation, immutable registry, generated presentation/metadata/sitemap and static freshness-aware serving.
- `catalogue/publication.mjs`, `hint.mjs`, `publish-cli.mjs`, `verify-publication.mjs`: journal/lease, event validation, safe staged publication and HTTP release gate.
- `catalogue/policy.json`: explicitly approved delay/expiry and existing two retirements.
- `catalogue/workflows/catalogue-staging.yml`: inactive, pinned staging-only workflow template; not an activated pipeline.
- `catalogue/test/catalogue.test.mjs`, public `test/fixtures/catalogue-public.json`: legitimate isolated automated coverage, not runtime catalogue authority.
- `catalogue/verify-http.mjs`, `verify-browser.cjs`, `verify-site.cjs`, `verify-failure.cjs`, `measure.mjs`: repeatable hosted checks and timings; no order/email/booking submissions.
- `catalogue/package.json`, `package-lock.json`, `.gitignore`, `README.md`, `RESULTS.md`, evidence JSON: isolated tools, documentation and public test results.

Backend compatible source changes only (relative to production main):

- `src/services/cataloguePublication.js`: authoritative read-only public export, stable identity, approved retirement guard and signed post-commit hints.
- `src/routes/productRoute.js`: public export and retired listing/detail protection.
- `src/services/adminService.js`: identity checks, scoped atomic catalogue edits and post-commit hints.
- `src/services/cartService.js`, `src/services/orderService.js`: enforce the existing two approved retirements, including old links/cart paths; no pricing-engine change.
- `scripts/testCataloguePublication.js`, `scripts/withDisposableCheckoutDb.js`: new isolated suite and runner allowlist.
- Staging integration additionally reconciles legacy `testCommerce.js` and `testCatalogCheckoutPricing.js` fixtures with the active catalogue. No production configuration file is changed.

## Evidence and limitations

Committed `evidence/phase2b.json` records observed prices, sample timings and test counts. Local raw artifacts are deliberately ignored under `.cleanup-verification/phase2b/`: first HTTP response/headers, HTTP price comparisons, browser/network results, all seven widths, checkout-review captures at all seven widths, outage/expiry screenshots, rollback verification and latency samples. Backend disposable-suite logs are under its own `.cleanup-verification/`.

Screenshots were inspected in the browser workflow; representative final product desktop/mobile and homepage images are linked in the delivery. These prove the tested revision, not future third-party uptime or SEO outcomes.

No complete legacy `npm test` was run against hosted/shared customer data. The named isolated suites above were run instead. No real booking, order, payment or customer email was generated. Hosted test writes were restricted to fresh synthetic anonymous bags, which were cleared; fixture identities and disposable order/payment simulations stayed in local throwaway databases. No live customer/admin account was used.

## Activation gates, rollback and Phase 3

1. Authorize a staging-only workflow activation path, install the reviewed template with workflow scope/default-branch availability, and provision least-privilege protected secrets. No such activation is claimed here.
2. Observe real signed events and five-minute reconciliation through price/availability/publication/removal fixtures on isolated infrastructure, including missed events, expiry, monitoring/alerting and recovery. Current fixture tests demonstrate logic but not this live chain.
3. Verify hosted synthetic email/authenticated shopping and an actual Divv provider conversation with approved disposable infrastructure. Do not use customers/owner accounts or real transactions.
4. Review production adapter/routing, canonical hostname, verified-crawler/WAF policy and asset origin under a separate release approval. Production remains GitHub Pages and Render; no Namecheap, Cloudflare zone/TLS or Firebase setting changed. Both production main refs and `.nojekyll`/publishing configuration remain untouched.
5. For any future DNS delegation, inventory/export A/AAAA/CNAME/ALIAS, MX, SPF/DKIM/DMARC, forwarding aliases, verification TXT, CAA, DNSSEC/DS, TTLs, nameservers and all current subdomains first. Confirm owner's email forwarding and third-party dependencies. No DNS migration is approved by this implementation.
6. Rollback only within staging: validate previous artifact against a fresh export and current immutable registry; restore still-current unexpired bytes and independently verify HTTP. Otherwise rebuild the known-good renderer with current data. Never extend an old expiry. To withdraw the preview, revert its alias on this existing project only; do not touch its canonical deployment or production hosts.
7. Phase 3 should prioritize observed publication operations, responsive photographic derivatives/LCP, reviewed merchant policy/availability requirements, then expert-authored sizing/application/removal/comparison content. No ranking/indexing/AI-citation guarantee, fabricated policy, artificial local-page factory or AI-only website is proposed.

### Zero-cost and capacity review before activation

The frontend repository is verified public, and [standard GitHub-hosted runners are free for public repositories](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job). The template uses standard Linux and one-day compressed artifact retention. No paid subscription/resource was introduced and no unattended job was activated.

A continuous five-minute schedule means 288 reconciliations/day and up to 576 candidate/review uploads/day with this conservative two-upload gate. This sustained cadence has **not** been tested or verified against account quotas. [Cloudflare's Pages limits](https://developers.cloudflare.com/pages/platform/limits/) distinguish Git builds (500/month on Free), deployment retention and Functions quotas; this implementation uploads prebuilt bytes and does not run Pages Git builds. It is not evidence of an unlimited direct-upload allowance or a verified monthly bill. Check current account/API/upload/Functions limits, Actions artifact usage, and Render/Neon free-tier consumption before activation. Frequent reconciliation can keep the backend/database warm. No quota increase, paid plan or billing setting was requested to bypass these limits. Production-scale ₹0 operation is therefore an explicit unverified gate, not a guarantee.

Cloudflare automatically retires some old preview deployments; retain approved rollback bytes outside a transient preview URL, and still enforce their commercial expiry. The versioned artifact branch is the retained evidence for this implementation, not permission to reset old offers.

## Observed 20-product pricing comparison

Source: the public staging export and per-SKU API, independently compared with each hosted initial HTML response. Current eligibility is supplied by the existing promotion engine, not assigned by this build.

| SKU | Product | API original | API effective | Visible detail / Offer schema |
| --- | --- | ---: | ---: | ---: |
| CAS-005 | Silver Petal | ₹799 | ₹599 | ₹599 (match) |
| CAS-007 | Celestial Opal 3D | ₹1,199 | ₹599 | ₹599 (match) |
| CAS-008 | Glazed Aura Chrome | ₹1,199 | ₹599 | ₹599 (match) |
| PAR-0010 | Starlight Metallic | ₹1,299 | ₹599 | ₹599 (match) |
| PAR-0011 | Leopard French | ₹799 | ₹599 | ₹599 (match) |
| PAR-003 | Bordeaux Veil | ₹1,299 | ₹599 | ₹599 (match) |
| PAR-004 | Midnight Chrome | ₹1,299 | ₹599 | ₹599 (match) |
| PAR-008 | Crimson Glaze | ₹999 | ₹599 | ₹599 (match) |
| WED-001 | Pearl Blossom | ₹999 | ₹599 | ₹599 (match) |
| WED-002 | Golden Empress | ₹799 | ₹599 | ₹599 (match) |
| WED-005 | Rosewood Bloom | ₹999 | ₹599 | ₹599 (match) |
| WED-006 | Blush Lace Symphony | ₹1,399 | ₹599 | ₹599 (match) |
| WED-007 | Champagne Aura | ₹1,299 | ₹599 | ₹599 (match) |
| WED-008 | Maharaja Velvet | ₹699 | ₹599 | ₹599 (match) |
| WED-009 | Ivory Diamond Veil | ₹1,399 | ₹599 | ₹599 (match) |
| WORK-002 | Classic Micro French | ₹1,099 | ₹599 | ₹599 (match) |
| WORK-003 | Milky Almond Cloud | ₹799 | ₹599 | ₹599 (match) |
| WORK-004 | Velvet Pearl | ₹999 | ₹599 | ₹599 (match) |
| WORK-006 | Rose Quartz Polish | ₹1,199 | ₹599 | ₹599 (match) |
| WORK-007 | Soft Mauve Silk | ₹1,299 | ₹599 | ₹599 (match) |

Native mobile hardware keyboards, live authenticated email acceptance, externally hosted Google rich-result/merchant validation, and sustained automated publication capacity remain untested. Browser evidence uses desktop Chromium resized to the stated widths.
