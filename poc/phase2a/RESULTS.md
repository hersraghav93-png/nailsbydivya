# Phase 2A evidence and decision

28 November 2026, Asia/Kolkata. Raw probe timestamps below are UTC.

## Decision

**NO-GO for Phase 2B using request-time rendering against the current free Render backend, and NO-GO for DNS migration at this point.**

The isolated Worker successfully proves genuine, meaningful initial product HTML and static passthrough. It does not prove reliable first-visitor service: two controlled post-idle trials failed upstream, and a later successful backend wake took 23.466 seconds. Recommend revising Phase 2B to generate the 20 product pages from the authoritative catalogue at publication time, with explicit price/availability publication and retirement handling. That revised implementation still requires approval. It does not remove the need for reliable backend access for bag/checkout or a defined freshness policy.

Before implementation/release approval, resolve the staging snapshot drift, agree the publication/invalidation process, and inventory email forwarding before any nameserver decision. No production migration or deployment is recommended by this proof.

## Hosted preview and revision

- Product: https://seo-phase2a-poc.nailsbydivya-staging.pages.dev/products/classic-micro-french/
- Stable static benchmark: https://seo-phase2a-poc.nailsbydivya-staging.pages.dev/__poc/static-product/
- Live GitHub Pages passthrough demonstration: https://seo-phase2a-poc.nailsbydivya-staging.pages.dev/__poc/github-pages/
- Final preview deployment: `7b98c117-850f-4583-b86d-ea5ffa952a15`, https://7b98c117.nailsbydivya-staging.pages.dev
- Cloudflare independently reported deployment `success`, environment `preview`, commit metadata `6a778951ebad04168c627244993a403ab3237897`, branch `seo-phase2a-poc`, dirty `false`.
- Runtime source commit: `6a778951ebad04168c627244993a403ab3237897`, local branch `seo/phase-2a-poc`. A subsequent evidence-only commit records this report and expands browser coverage; it does not change the deployed Worker.
- Final generated bundle SHA-256: `f7e88debc90ce0b42c635e196074606bb5ca73f078fa1110ee38c5e0bbd65618`.
- Timing trials used earlier preview `6225bdd3-d93c-4430-9c80-a83545f825af`. Final runtime additionally demotes the hidden homepage H1, fixes product-page navigation links, bounds static-origin waits and prevents network-path input from replacing the fixed origin.
- No standalone Worker/service, new Pages project, subscription or production route was created. This is a Pages advanced-mode Worker on the existing staging project.

## Initial HTTP response

Verified authoritative product detail:

| Field | Observed value |
| --- | --- |
| SKU / ID | WORK-002 / 36c818e9-7598-4717-8d84-4d7161753c61 |
| Name / slug | Classic Micro French / classic-micro-french |
| Description | Natural pink camouflage gel paired with ultra-thin precision white smile lines. Understated and professional. |
| Base / effective price | ₹1,099 / ₹599 |
| Promotion | isPromoApplied true; Festive Offer · ₹599 |
| Availability | isAvailable true; isMadeToOrder true |
| Real photograph | assets/products/work/WORK-002/herowork2.jpg |
| Category | Office & Daily Wear Collection |
| API variants | Empty array; the existing frontend's global fit controls remain unchanged |

Final hosted raw HTML contains exactly one H1, `Classic Micro French`, and title `Classic Micro French Press-On Nails | Nails by Divya`. Description, canonical, Open Graph title/description/image and Product schema are present before scripts run. Visible original/offer prices agree with the API. Schema price is `599.00` INR with MadeToOrder availability. Canonical is the preview product path without query parameters, and the response is noindex/nofollow. This is not an indexing submission or rich-result eligibility claim.

The actual initial HTML and headers are saved under `.cleanup-verification/phase2a/hosted-first-response.html` and `hosted-first-response-headers.json`. The current catalogue record is `authoritative-product.json`. These are ignored evidence, not application data sources or committed price lists.

## Static passthrough

**40 hosted HTTP checks passed:** 36 origin/proxy comparisons plus three missing/retired product-path checks and one staging cart CORS preflight.

Compared homepage, all three SEO landing pages in extension and extensionless forms, account page, CSS, JavaScript, environment configuration script, sitemap, actual favicon and product photograph. Body SHA-256 values matched each upstream, statuses were preserved, and MIME types were recorded. Existing Pages `.html` canonical redirects were preserved; their extensionless destinations were checked separately. Existing assets were not regenerated or modified.

The direct GitHub alias `https://hersraghav93-png.github.io/nailsbydivya/` returned 301 to `https://nailsbydivya.store/`. It is therefore not an independent origin bypass hostname. The fixed staging-origin architecture and diagnostic public GitHub Pages fetch do not recurse into the preview. A future production Cloudflare Route requires the route-based origin behavior documented in README; do not reuse this POC as an unreviewed Custom Domain configuration.

Fonts are supplied by the unchanged site's external Google Fonts URLs, not invented local font files. Chrome screenshots preserve the actual typography. No font hosting changes were made.

## Browser and shopping evidence

Chrome exercised the real hosted preview with JavaScript disabled and enabled. With scripts disabled the product photograph, H1, description and original/offer prices are visible, and purchase controls remain disabled. With scripts enabled the existing gallery and preset/custom fit controls initialize, purchase controls enable after live pricing verifies, the correct product context is retained, and Back to Divv opens the saved conversation. The conversation fixture contains only a clearly labelled user message; no AI response or recommendation was fabricated.

Hosted API evidence includes public catalogue/detail/services reads returning 200, guest bag reads returning 200, `/api/auth/me` returning the expected 401 AUTH_REQUIRED without a user, and a cart Authorization/header preflight returning 204 with the exact preview origin. No production API requests were made by these shopping checks.

Final JavaScript-disabled browser checks returned 200 with visible photograph, product content and prices at **320, 360, 390, 430, 768, 1024 and 1440 px**, with no horizontal overflow. Enabled sizing/Divv-return checks passed at 390 and 1440 px, with no overflow and zero uncaught JavaScript exceptions. Responsive results and screenshots are in `browser-results.json` and `hosted-no-js-{width}.png`, with interaction screenshots `hosted-shopping-390.png` and `hosted-shopping-1440.png`. Both desktop and mobile screenshots were visually inspected; captures were returned to the top of the page so the sticky header does not obscure product content in full-page screenshots.

**Scope limit:** hosted add-to-bag writes, order submission, live Firebase sign-in/email delivery and live AI-provider replies were not exercised. No customer-account or order records were created. Guest/authenticated purchase, ownership, checkout retry, email-link and account-switching behavior was exercised in disposable local database suites. A protected endpoint rejecting an anonymous request is not proof of a completed hosted authenticated journey.

## Actual latency evidence

Four repeated warm API requests returned 200 in 99.6–180.8 ms. Four dynamic product responses returned 200 in 202.3–254.3 ms. Their Worker wall durations were 187–215 ms, including 176–202 ms for the two backend catalogue calls and 11–13 ms for the template fetch. The separate static snapshot returned 200 in 14.6–26.2 ms.

After each controlled 16-minute interval without test HTTP traffic to Render:

| Trial | Dynamic page | Direct API follow-up | Dynamic follow-up | Static benchmark |
| --- | --- | --- | --- | --- |
| 1, 2026-11-27 20:17:54 UTC | 503, 187.6 ms | 429, 36.8 ms | 503, 17.8 ms | 200, 46.9 ms |
| 2, 2026-11-27 20:33:54 UTC | 503, 183.2 ms | 429, 25.5 ms | 503, 24.6 ms | 200, 36.4 ms |

The upstream 429 response was `text/html`, had `cf-mitigated: challenge`, and contained the title `Just a moment...`. The complete response is retained in `cold-upstream-response.json`. It was an upstream challenge, not the Express catalogue JSON or evidence of an authentication/CORS bug. The Worker emitted its safe 503 with no Product offers or purchase controls. The timing script's labels containing `after-idle-warm` describe attempted follow-ups, not successful warm responses; their actual statuses above are the evidence.

Render had no new startup logs during the failed first trial. Its instance-count metric was empty; CPU samples stopped after the idle interval, and `suspended: not_suspended` only establishes that the service was not administratively suspended. Exact platform sleep/wake duration cannot be inferred from that field. The trial proves post-idle failure, not a successful cold-render latency number. [Cloudflare challenge-header definition](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/).

On continuation, a new direct catalogue request returned 200 JSON after **23,465.938 ms**. Render logs identify a new running instance `srv-dbq9l567bikc73dclqdg-vhxkb`; Neon reports a new compute start at `2026-11-28T11:15:35Z`. This is a successful cold backend request, not a measured 23.5-second Worker page response. Subsequent final hosted product and browser checks returned 200 after it warmed. The current raw backend response is `current-upstream-response.json`.

Neon control-plane checks confirmed idle/suspended compute before the earlier cold trial (suspended at 20:16:30 UTC). A separate read-only `SELECT 1` probe from a verified suspended compute took 3,391 ms through the connector, followed by warm connector calls of 1,818 ms and 2,389 ms. These include tool/network overhead. Database resume is a real dependency, but an exact database share of the HTTP delay is **not measured**: the backend has no per-query timing spans. No customer tables were queried by those probes.

Cloudflare GraphQL Pages Functions metrics for 19:55–20:09 UTC reported 689 successful invocations, zero runtime errors, median CPU **522 μs (0.522 ms)** and p99 **4,976 μs (4.976 ms)**. This is aggregate preview traffic, including static passthroughs; the dataset reported scriptName `__unknown__`, so it cannot prove per-product CPU. Runtime-success counts do not imply HTTP-success status. CPU is separate from Server-Timing wall duration. [Cloudflare Functions metrics](https://developers.cloudflare.com/pages/functions/metrics/).

All individual warm and post-idle requests are recorded in `latency.json`; the complete table follows below.

## Regression results and failures

- Worker runtime/error/credential/origin tests: **17 passed, 0 failed**. Tests use real captured catalogue values and local upstream fixtures; missing/archived and invalid-response branches are not fake production success responses.
- Frontend regression command: `node --test test-seo.js test-production-routing.js test-checkout-retries.js test-customer-email-auth.js test-auth-ux-and-billing-mapping.js test-storefront-polish.js`: **20 top-level tests passed, 0 failed**, including the storefront suite's 62 assertions.
- Backend isolated booking schedule, Firebase separation and provider-recovery tests: **9 passed, 0 failed**.
- Disposable local DB suites: catalogue/checkout pricing, checkout ownership, commerce, customer email auth, email delivery, payment verification, account switching/session isolation: **all seven suites completed successfully**, process exit 0. Commerce reports 28/0, email auth 9/0, payment verification 34/0. Catalogue tests verify the 20 active SKUs, authoritative totals, tamper resistance and phone formats; ownership tests cover guest/authenticated checkout isolation and retries.
- An initial direct `testServiceCatalog.js` invocation failed 12 checks because no disposable DB credentials/schema had been supplied. It was **rerun in a new isolated local fixture: 12 passed, 0 failed**. Application authorization was not changed to repair the setup.
- Early POC harness failures were corrected: Miniflare 5 requires the v4-option conversion adapter; the Divv screenshot assertion now waits for visible rendering. A synthetic transport failure is tested directly because Miniflare converts a thrown outbound handler exception into an upstream HTTP 500 response. Final runtime/browser reruns are the reported passes.
- Backend `npm run build` passed; it is the repository's existing no-op build confirmation, not a compiled bundle. Relevant backend source and POC scripts passed Node syntax checks. Wrangler's local bundle dry run passed, with no deployment triggered by the dry run. Isolated tool lockfile audit reported zero vulnerabilities at generation time.
- Cloudflare Billing Read was unavailable (403 permission scope). No subscription was created/changed and no paid service was introduced; existing account billing status was not independently audited.

The full backend omnibus command was not run. Only the named suites above are claimed. No external email/payment/AI provider was invoked by the disposable DB fixtures.

## Remaining risks and rollback

1. Request-time HTML currently depends on a sleeping/challenged upstream; two idle failures and the successful 23.5-second cold backend request rule out accepting it as consistently fast/reliable at ₹0.
2. SSG needs reliable publication on changes to prices, promotions, availability and retirement. The labelled snapshot is a benchmark, not that publication system.
3. Existing staging HTML has 22 product cards, while the approved source has 20. The POC does not approve or repair that upstream drift or change any catalogue records. Only the selected SKU receives a product page; the missing/retired product paths were verified 404 while the API was reachable and fail closed during API failure.
4. Hosted authenticated sign-in, real AI replies and complete hosted bag/checkout writes remain untested under this POC's no-customer-write boundaries. Local fixtures do not replace those future acceptance checks.
5. The renderer retains hidden homepage markup and the existing scripts to prove compatibility. Its roughly 134 KB HTML is not a lean final product template. No mobile LCP/field CWV target is claimed as achieved.
6. Namecheap MX/SPF records indicate forwarding configuration. Alias usage and forwarding support after a nameserver move require owner confirmation/support. Public DNS cannot discover every DKIM/verification selector.
7. Published slugs are unique but still editable in today's admin service. Prefer explicit immutability in Phase 2B; no route-history table is needed unless controlled renaming/history becomes a business requirement.

Rollback: stop local development and abandon/revert the POC branch; remove only its named preview deployments/alias when no longer needed. Never delete the existing staging Pages project. No hosted schema, DNS, production branch or backend rollback is required.

Production frontend GitHub main remains `f6bd7849a985642ed1bf136d04038aaf94248b08`; backend main remains `6e51664f014d43711b75184ec8b679710d54b910`. Both were rechecked remotely. Backend working tree remains clean. `.nojekyll` is present and untouched. No branch was merged or production deployment triggered.

## Complete request measurement table

| Label | UTC start | HTTP | Headers ms | Complete ms | Worker wall timing |
| --- | --- | --- | --- | --- | --- |
| warm-api-1 | 2026-11-27T20:01:52.743Z | 200 | 178 | 180.8 | not available |
| warm-ssr-1 | 2026-11-27T20:01:52.927Z | 200 | 250.3 | 254.3 | api;dur=202.0, template;dur=13.0, render;dur=0.0, total;dur=215.0 |
| static-1 | 2026-11-27T20:01:53.182Z | 200 | 23 | 26.2 | snapshot;dur=0 |
| warm-api-2 | 2026-11-27T20:01:53.209Z | 200 | 99.2 | 99.6 | not available |
| warm-ssr-2 | 2026-11-27T20:01:53.309Z | 200 | 233.7 | 236.1 | api;dur=196.0, template;dur=13.0, render;dur=0.0, total;dur=209.0 |
| static-2 | 2026-11-27T20:01:53.546Z | 200 | 12.5 | 14.6 | snapshot;dur=0 |
| warm-api-3 | 2026-11-27T20:01:53.561Z | 200 | 103.7 | 104 | not available |
| warm-ssr-3 | 2026-11-27T20:01:53.666Z | 200 | 214.6 | 216.5 | api;dur=188.0, template;dur=12.0, render;dur=0.0, total;dur=200.0 |
| static-3 | 2026-11-27T20:01:53.883Z | 200 | 15.2 | 18.6 | snapshot;dur=0 |
| warm-api-4 | 2026-11-27T20:01:53.902Z | 200 | 99.3 | 100.1 | not available |
| warm-ssr-4 | 2026-11-27T20:01:54.003Z | 200 | 200.3 | 202.3 | api;dur=176.0, template;dur=11.0, render;dur=0.0, total;dur=187.0 |
| static-4 | 2026-11-27T20:01:54.206Z | 200 | 20.1 | 21.6 | snapshot;dur=0 |
| after-16min-idle-ssr-1 | 2026-11-27T20:17:54.229Z | 503 | 187 | 187.6 | not available |
| after-idle-warm-api-1 | 2026-11-27T20:17:54.418Z | 429 | 28.4 | 36.8 | chlray;desc="a613d1f46a0c59ae" |
| after-idle-warm-ssr-1 | 2026-11-27T20:17:54.455Z | 503 | 17.6 | 17.8 | not available |
| after-idle-static-1 | 2026-11-27T20:17:54.474Z | 200 | 43.4 | 46.9 | snapshot;dur=0 |
| after-16min-idle-ssr-2 | 2026-11-27T20:33:54.526Z | 503 | 182.8 | 183.2 | not available |
| after-idle-warm-api-2 | 2026-11-27T20:33:54.710Z | 429 | 24.8 | 25.5 | chlray;desc="a613e9663ae525d9" |
| after-idle-warm-ssr-2 | 2026-11-27T20:33:54.736Z | 503 | 24.5 | 24.6 | not available |
| after-idle-static-2 | 2026-11-27T20:33:54.761Z | 200 | 32.2 | 36.4 | snapshot;dur=0 |
