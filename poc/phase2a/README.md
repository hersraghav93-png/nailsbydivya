# Phase 2A: isolated product-rendering proof

Review date: 28 November 2026, Asia/Kolkata. This is a technical experiment, not a release candidate.

## Scope and isolation

- Branch: `seo/phase-2a-poc`, based on unpublished, approved Phase 1 commit `8d036f19026f6c093251a513b586809f95c5a8f5`.
- Working preview: https://seo-phase2a-poc.nailsbydivya-staging.pages.dev/products/classic-micro-french/
- The existing `nailsbydivya-staging` Cloudflare Pages project runs the module Worker through Pages advanced mode. It is a **preview deployment**, not the project's production branch. No additional Pages project, Render service, database, subscription or production route was created.
- All application API requests target `https://nailsbydivya-staging-api.onrender.com`. The Worker rejects a different API binding. No server-side credentials are needed for the public catalogue.
- Normal static requests target `https://feature-divv-shopping.nailsbydivya-staging.pages.dev`. Customer browser configuration also comes from that existing staging deployment, preserving its established staging API/Firebase environment detection.
- The hosted preview inherits the staging project's existing compatibility date `2026-11-11` and no compatibility flags. The local configuration matches it; no project-wide setting was changed.
- The preview is public and marked `X-Robots-Tag: noindex, nofollow`. Product HTML is also marked noindex. Do not submit these URLs to Google.
- Production branches, GitHub Pages settings, DNS, TLS, Render settings, Firebase configuration, migrations, prices and catalogue records were not modified. No real orders, payments, bookings, sign-in emails or customer-account writes were performed. Browser checks only read a synthetic guest bag; database regression suites use disposable loopback-only databases with external providers blocked.
- No migration was created or applied to a hosted database. Existing migration SQL was used only to initialize the disposable local regression fixtures.

## One genuine rendered product

Selected SKU: `WORK-002`, Classic Micro French, slug `classic-micro-french`.

The Worker calls the existing public list endpoint, matches the actual slug and SKU, then requests the existing detail endpoint. All descriptive fields, image URLs, availability, base price, effective price and promotion status come from those responses. There is no second price list or promotion calculation in the Worker. The observed catalogue record has base price ₹1,099 and effective price ₹599, with the existing festive promotion applied.

The first response contains the product H1, full catalogue description, image, original/offer price, title, description metadata, canonical, Open Graph/Twitter metadata and API-derived Product schema. The original homepage schema is removed. The product is meaningful with JavaScript disabled; purchasing remains disabled until the existing client verifies current catalogue data and initializes its normal sizing/cart controls.

The prototype reuses the existing product dialog and page styling, not a replacement checkout. An isolated response adapter initializes the existing gallery, fit selection, bag and Divv product context with the existing SKU. Legacy `/?set=SKU` links continue through the unchanged staging storefront. Redirecting all legacy URLs is deliberately deferred to Phase 2B.

Important scope limit: the fixed existing staging HTML contains 22 cards, including the two retired SKUs, whereas the approved Phase 1 source contains 20. This proof does not rewrite that upstream snapshot or alter catalogue records. Only WORK-002 receives a product route; the retired product paths return 404. Refreshing the staging snapshot and verifying backend retirement state is a Phase 2B acceptance prerequisite, not a claim that the older 22-card HTML is approved for release.

API failures, malformed JSON, missing fields, incorrect SKU, absent image and invalid prices fail closed with HTTP 503. Missing/archived products return 404. An unavailable product has no Offer schema, no initialization adapter and hidden, disabled purchase controls. No database route-history migration was created.

## Passthrough and recursion

The normal Worker fallback fetches the fixed staging static origin, never the incoming preview hostname. Only safe content negotiation, conditional request and Range headers are forwarded. Cookies and Authorization are stripped. Redirects are handled manually and same-origin Locations are mapped back to the preview. A target equal to the preview hostname fails closed.

| Preview request | Handling |
| --- | --- |
| GET/HEAD `/products/classic-micro-french/` | Look up the real slug and WORK-002 through staging catalogue APIs; render product-specific HTML |
| GET/HEAD other `/products/…/` | No invented page; 404 while catalogue lookup is reachable, or safe 503 on API failure |
| GET/HEAD `/__poc/static-product/` | Labelled, generated benchmark artifact; never a fallback for live product routes |
| GET/HEAD `/__poc/github-pages/…` | Read-only diagnostic fetch from the current public GitHub Pages host |
| Other GET/HEAD paths and `/?set=…` | Fixed existing staging static-origin passthrough; existing browser API calls still target Render directly |
| Other HTTP methods to preview | 405; this Worker does not accept checkout, authentication or payment submissions |

There is also an explicitly read-only diagnostic namespace:

`/__poc/github-pages/{path}` → `https://nailsbydivya.store/{path}`

This demonstrates the currently live GitHub Pages HTTP content without running production application calls. Test responses for homepage, SEO landing pages, account HTML, CSS, JavaScript, configuration file, photograph, favicon and sitemap are compared against their origins using SHA-256 body hashes, HTTP status and content type. Configuration scripts in this namespace are inspected as static bytes; it is not a production-backed shopping test environment.

The future origin must not be chosen by simply changing a constant to the Worker’s own custom domain. GitHub's public custom hostname is currently `nailsbydivya.store`; the GitHub Pages alias is `hersraghav93-png.github.io/nailsbydivya/`. A custom-domain redirect at the alias must be tested rather than assumed safe as an origin bypass. For a future Cloudflare **Route** in front of the existing GitHub Pages DNS origin, Cloudflare documents `fetch(request)` as forwarding to that DNS origin; this differs from a Worker **Custom Domain**, which is itself the origin. The current preview does not emulate or approve a production zone route. Its same-host guard must be deliberately reviewed for a future route-based origin adapter, not removed blindly.

Sources: [Pages advanced mode](https://developers.cloudflare.com/pages/functions/advanced-mode/), [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/), [routes versus custom domains](https://developers.cloudflare.com/workers/configuration/routing/).

## Performance experiment

`measure-latency.cjs` records each request, start timestamp, header latency, complete response latency, status, bytes and Worker Server-Timing. Four repeated warm samples compare the public detail API, dynamic product response and a derived static snapshot served by the same preview Worker. Two additional trials each leave Render without test HTTP traffic for 16 minutes, then request the dynamic page followed by warm controls. No keepalive job was introduced.

The static benchmark (`/__poc/static-product/`) is a generated copy of the real rendered response, not a hand-maintained catalogue record. It is noindex, no-store and explicitly experimental. It proves the cost of removing request-time backend dependencies; it is **not** a production freshness/invalidation implementation or a full 20-product generator.

For repeatable failure testing, `POC_CAPTURED_HTML` may explicitly select the saved successful HTTP response as benchmark input. This only builds the separately labelled benchmark, with a visible capture-time notice. It never becomes a fallback for `/products/…/`: that dynamic route always verifies live API data and returns 503 when upstream fails. Ordinary builds without that explicit evidence input fail when the API/rendered response fails.

Warm measurements and final cold trials are recorded in `RESULTS.md` and the ignored evidence directory. Server-Timing `api` includes both catalogue requests; `template` is static-template fetch time; `render` is HTML transformation wall time; `total` is Worker wall duration. None is CPU time. Cloudflare's GraphQL Pages Functions CPU quantiles are queried separately and reported with their aggregation limitations.

Database status is checked through the read-only Neon control plane, which does not wake the compute. A separate `SELECT 1` probe measured tool round trips from a verified suspended database and then warm database, without touching customer tables or making HTTP requests to Render. These tool round trips include connector/network overhead and cannot be subtracted from product-page timing to obtain an exact database contribution. Backend code has no per-query Server-Timing, so a precise split requires separate staging instrumentation.

Render documents free-service spin-down after 15 minutes and approximately one-minute wake-up. The measured deployment plan is free, regardless of proposed YAML settings. [Render free services](https://render.com/docs/free). Cloudflare distinguishes CPU from time waiting on network I/O. [Worker limits](https://developers.cloudflare.com/workers/platform/limits/).

## Recommended Phase 2B architecture

For this 20-active-product catalogue, prefer **static generation from the authoritative public backend catalogue**, with a small Worker used only where HTTP redirects/status handling is needed. Do not make every crawler or first-time visitor wait for a sleeping free Render service.

The generator must enumerate the complete paginated active catalogue, fetch current authoritative details, validate unique SKU/slug, require verified image/availability/pricing, and render one initial HTML document per active product. Generated HTML is a derived deployment artifact, never a competing catalogue database. Cart, sizing, account, Divv and checkout continue using existing Render APIs. The server remains authoritative for every payable amount.

Before release, catalogue changes, availability changes, promotion activation/expiry and approved price changes must trigger a new validated publication. A successful build publishes product HTML, active route manifest, redirects, retirement statuses and sitemap atomically. Failures must not publish a partial catalogue. A last-good artifact cannot be treated as indefinitely current pricing: define an explicit expiry/fail-closed policy and an operational publication process before implementation is accepted. No such automation or policy is silently introduced by this POC.

| Approach | Strength | Principal risk | ₹0 feasibility |
| --- | --- | --- | --- |
| Request-time Render-backed Worker | Reads latest backend data for every HTML response; no build freshness gap | Sleeping Render/database, external dependency failures, extra network round trips, cold crawl latency | Fits free quotas at low traffic; cannot provide consistently fast uncached cold HTML |
| Build-time catalogue generation | Fast, meaningful HTML even when Render sleeps; small catalogue is practical | Stale price/availability unless publication is reliably tied to catalogue changes and promotions | Existing static hosting plus free Worker routing is feasible within quotas; no paid service required |
| Runtime cache of rendered offers | Can reduce warm latency | Misses still wake Render; retirement and price invalidation become harder; stale offers are unacceptable | Technically feasible, but not recommended as a substitute for a clear publication/invalidation model |

Targets for Phase 2B acceptance: product HTML TTFB p75 ≤800 ms on the selected Indian test network, mobile LCP p75 ≤2.5 s, CLS ≤0.1, no synchronous dependency on a sleeping API for the first meaningful product HTML, and CPU below the free execution allowance. These are targets, not measured field Core Web Vitals or ranking promises. Preserve photography quality; generate real responsive image derivatives and correctly sized srcset/sizes in that later phase.

## Published slugs instead of a route-history table

The existing `products.slug` column is unique and non-null. The admin update service currently accepts slug changes, so immutability is **not enforced today**.

Recommendation: keep each published product slug immutable, preserve SKU identity, and allow name/description edits without automatically renaming its URL. Enforce this in the existing admin update path and UI in a separately approved Phase 2B change. An unpublished product may choose its slug before initial publication; the publication manifest records what was published. Retired published routes remain in a small deployment-owned retirement manifest and return 410 only when retirement is verified. Unknown routes return 404. Never recycle a retired slug for an unrelated design.

A database route-history table is useful if the business needs frequent slug renaming, many historical aliases, multiple editors or a strong transactional alias audit trail. It introduces a migration, alias uniqueness/loop rules, rollback and admin workflows that this catalogue does not presently require. An immutable approach avoids that migration but gives up casual URL renaming. An exceptional rename can use an explicitly reviewed, versioned 301 mapping with loop/conflict tests. No route-history table or migration is approved or applied in Phase 2A.

## DNS inventory and future migration checklist

Read-only public DNS observations:

| Record | Observed value | Future handling |
| --- | --- | --- |
| Nameservers | `dns1.registrar-servers.com`, `dns2.registrar-servers.com` | Remain unchanged in this POC |
| Apex A | `185.199.108.153`, `.109.153`, `.110.153`, `.111.153` | Preserve GitHub Pages origin if later proxying with a Worker Route |
| www CNAME | `hersraghav93-png.github.io` | Preserve existing www behavior; explicitly test canonical redirect and TLS |
| MX | `eforward1`–`eforward5.registrar-servers.com`, priorities 10/10/10/15/20 | Namecheap email forwarding dependency; do not assume copying MX is enough |
| SPF | `v=spf1 include:spf.efwd.registrar-servers.com ~all` | Preserve; inventory all legitimate senders before any change |
| DMARC | `v=DMARC1; p=none;` | Preserve |
| TXT | Existing Google site verification | Preserve exact public record; do not replace verification ownership |
| Apex AAAA, CAA, DS | No answers observed in public resolver checks | Verify against authoritative account export before migration |
| GitHub challenge TXT tested | No answer for the tested owner-specific name | Does not prove no other verification records exist |

**Email is a material migration risk.** Namecheap documents email forwarding as dependent on its BasicDNS/PremiumDNS/FreeDNS setup. Public MX records prove the domain is configured for forwarding, not whether anyone actively uses the aliases. Obtain an owner-confirmed inventory of forwarding aliases and destinations. Confirm continued support with Namecheap or approve a compatible forwarding plan before moving nameservers. No email was sent as a test and no email service was enabled here. [Namecheap forwarding](https://www.namecheap.com/support/knowledgebase/article.aspx/308/2214/how-to-set-up-free-email-forwarding/), [Namecheap DNS feature restrictions](https://www.namecheap.com/support/knowledgebase/article.aspx/323/10/why-cant-i-modify-email-domain-redirect-and-host-records-in-my-namecheap-account/).

Before any later DNS authorization:

1. Export the complete Namecheap zone and record forwarding aliases, TTLs, URL forwarding, DNSSEC status, GitHub verification, Google verification, DKIM selectors, mail subdomains and Resend/domain-verification records. Public DNS cannot enumerate unknown selector names.
2. Reconcile the export with the Cloudflare proposed zone; keep mail-related records DNS-only. Do not duplicate SPF records. Resolve forwarding support before proceeding.
3. Review only the intended apex/www proxy changes, origin preservation, Worker Route patterns, TLS Full (strict) origin validation, edge certificate readiness, canonical behavior and rollback. Do not replace the GitHub Pages publishing source or CNAME configuration.
4. Recheck Render/Firebase origin allowlists and email-link callback domains for any actual hostname change. Keeping the customer-facing hostname should preserve those identities, but preview hostname success is not production proof.
5. Obtain separate authorization for nameserver delegation and deployment. If DNSSEC is enabled by then, coordinate DS changes; never switch delegation with a stale DS.

The proposed delegation would change Namecheap's current nameserver pair to the pair assigned by a future Cloudflare zone. That zone has not been created, so future nameserver values cannot be specified honestly yet. Apex/www origin records would retain the verified GitHub Pages targets, with only the reviewed web hostnames proxied. Product, legacy query and index redirects would be attached through explicitly reviewed Worker Route/redirect rules; mail records would remain DNS-only. Render's hosting/DNS and the production GitHub Pages publishing source would not need to change. No part of this proposed delegation or routing was performed in this proof.

No nameservers, zone, DNS record, TLS setting or live hostname was modified.

## Files and infrastructure affected

Only `poc/phase2a/` is added by this proof: `worker.mjs`, `wrangler.toml`, `build-preview.cjs`, `worker.test.cjs`, `verify-http.cjs`, `verify-browser.cjs`, `measure-latency.cjs`, `.gitignore`, `package.json`, `package-lock.json`, this document and `RESULTS.md`. Tools are pinned as isolated development dependencies; no root application dependency was added. Generated responses, screenshots, disposable bundle and logs live under the already ignored `.cleanup-verification/phase2a/`. Local Wrangler state is ignored, not committed.

Infrastructure changed: preview deployments on the **existing** `nailsbydivya-staging` Pages project, branch alias `seo-phase2a-poc`, with a module Worker and empty static manifest. Deployment IDs and source/bundle hashes are in results. Existing staging project production branch/canonical deployment and Render services remain unchanged.

A future Phase 2B implementation would likely affect frontend product templates/generator, `script.js` productPageUrl/initProductPage/gallery context, `seo.js`, internal product links, sitemap generation, image derivatives, immutable-slug admin form behavior and Worker route/redirect/retirement configuration. Backend changes, if needed, should be limited to slug immutability/public catalogue publication signals in `src/services/adminService.js`, `src/routes/productRoute.js` and the existing catalogue publication workflow. None is implemented here; checkout/payment logic and migrations are outside the proposed change.

## Reproduction and rollback

From this folder, install only the pinned POC tools with `npm ci --ignore-scripts`. Run a local Worker with `npm run dev`. Set `POC_URL` to the local or hosted preview. `node verify-http.cjs` captures the authoritative product record used by `npm test`. Browser tests require a Playwright browser, or `CHROME_PATH` pointing at installed Chrome. `npm run build` creates an ignored disposable Pages bundle; it never deploys. Browser test writes are blocked at the request boundary. The read-only timing command supports `--idle` for two 16-minute trials; do not run other staging API tests during those trials.

Rollback requires no production action: stop the local Wrangler process and, if the preview is no longer needed, remove only the named POC preview deployments/alias from the existing staging project. Do not delete the project or alter its canonical deployment. The existing feature preview, GitHub Pages website and Render backend remain available independently. Git rollback is simply abandoning/reverting the isolated POC commit; no database rollback is needed.
