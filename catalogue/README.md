# Phase 2B — static catalogue publication

> Phase 2C continuation: see [architecture](PHASE2C-ADR.md), [capacity](PHASE2C-CAPACITY.md), [operations/activation](PHASE2C-RUNBOOK.md) and [results](PHASE2C-RESULTS.md). Those documents supersede the Phase 2B always-deploy publisher, expiry sitemap omission and inactive five-minute workflow proposal. Production rollout remains NO-GO. The rejected control lookup is opt-in only.

Implementation continues Phase 2A commits `6a77895` and `158010c` and the existing Phase 1 design/SEO source. Request-time backend rendering is removed from public product responses. No production branch, DNS, production data/schema, pricing or promotion engine is changed.

## Architecture and data flow

1. The staging backend's public `GET /api/products/publication` exports a complete catalogue in one PostgreSQL **REPEATABLE READ, READ ONLY** transaction. Prices are calculated by the existing `calculateItemPricing`; approved photograph/description mappings use the existing `catalogueDesigns` module. Only public fields are serialized. No new table/migration is required.
2. The collector validates the full export. Missing/empty/inconsistent/expired snapshots abort; they never overwrite last-good content. Explicit public-field projection excludes internal columns, identifiers, audit information and customer data. The existing two approved retirements are enforced without rewriting any record or history.
3. `generate` produces all active product documents, the homepage cards, metadata, Product/Breadcrumb JSON-LD, sitemap, route registry, public feed foundation, and separate expired documents from **one** normalized snapshot. It reuses the existing product modal/template, gallery, fit selection and shopping JavaScript. Existing editorial CSS is unchanged.
4. Identical markup fragments are interned at build time into an immutable module artifact. A request looks up and joins the already generated document; it does **not** fetch catalogue data, query a database or run a product template. The only edge passthrough is a fixed `/assets/` origin. CSS/JS and application HTML are included in the artifact. Assets retain genuine photography and existing dimensions/contain behavior.
5. Cloudflare Pages advanced mode publishes the entire artifact to a **preview** branch on the existing staging project. Its immutable deployment plus alias publication provides complete revisions rather than individual mutable files. The automated publisher first verifies all product HTML/metadata/schema on a candidate deployment, then publishes the same bytes to the review alias and verifies again. It records success only after HTTP verification. This is atomic artifact publication, not a multi-system database/deployment transaction.
6. A durable publication manifest records route identities, semantic page hashes, genuine content lastmod, source timestamp, expiry, outcomes and previous revision. `catalogue/staging-state` is the intended journal branch, written by compare-and-swap Git push, separate from production. Named immutable artifacts may be retained on `catalogue/phase2b-artifacts` or CI artifacts. These are generated publications, not manually maintained catalogue records.

Public artifact paths: `/products/{immutable-slug}/`, `/sitemap.xml`, `/catalogue-public.json`, `/publication-status.json`, `/publication-manifest.json`. No customer or unpublished record is included. `account.html` and `admin.html` remain authenticated application shells, excluded from sitemap and indexing; their API authorization remains server-side.

## Freshness policy approved by the owner

- Target publication delay: **5 minutes**.
- Maximum age of public price/availability verification: **1 hour**.
- Configuration: `policy.json`. No claim of a five-minute SLA: GitHub schedules can be delayed and external providers can fail.
- Every successful reconciliation must obtain a new authoritative snapshot, even if prices/content have not changed. It renews verification/expiry, not sitemap lastmod. Merely redeploying an old artifact never resets its verification age.
- At expiry, the edge serves an already generated informative version with photographs and descriptions, **without Offer schema, prices or purchase controls**. Phase 2C retains genuinely published informative product URLs in the sitemap without verification-only lastmod changes. The public catalogue feed returns 503 rather than stale offers. Cache policy is no-store so a CDN cannot retain offers past expiry.
- A browser already open at expiry also removes displayed product prices/Offer markup and disables product purchase actions. A later async response cannot re-enable the expired controls. Services and existing account/bag/checkout operations are not disabled by catalogue expiry.
- Live detail and bag/checkout APIs still validate current commercial data. Generated prices are never submitted as payment authority. A valid static page cannot force an order through an unavailable or changed backend.

## Publication lifecycle

| Change | Source and publication effect |
| --- | --- |
| Create | Existing admin creation makes a product public; next export includes it. New cards/pages are generated from its real record. Missing mandatory photography prevents publishing an incomplete set. |
| Update name/description/material/photograph | Existing admin update/image operations produce a publication hint; full reconciliation exports the new approved public data. |
| Price/promotion update | Existing pricing engine is reused; a new snapshot updates HTML, schema and future-feed projection together. Future timed promotions must have an explicit boundary-trigger/reconciliation plan before activation. |
| Unavailable | Page can remain informative; no Offer or purchase controls advertise orderability. |
| Publish | A valid complete snapshot becomes one verified Pages revision; no partial catalogue deployment. |
| Unpublish/archive/retire | Existing application uses soft archive, not a separate editorial draft/publication state. Archived records leave public export. A previously published route returns 410; an unknown never-published route is 404. Unavailable is distinct from archived. No new private draft workflow or business policy is invented. |
| Unpublished content | SQL excludes archived records; the generator cannot discover or serialize unknown/private records. The current application publishes on creation, so it has no separate private-draft lifecycle. A future draft editor is Phase 3 work. |

Published SKU/slug are immutable in the backend admin update service, including archived records, because the existing application exposes identity on creation. Names remain editable. PostgreSQL's existing unique constraints and generator validation reject collisions. The publication registry preserves prior slugs and tombstones across revisions; a retired slug cannot be recycled for another SKU. No route-history migration is added.

Legacy `/?set=SKU` redirects to the exact generated URL; `from=divv` is preserved. `/index.html` redirects to `/` with query compatibility. Product paths normalize to a trailing slash. Unknown routes return 404; known retired routes return 410, never a blanket homepage redirect. Existing HTML landing-page URL conventions are preserved.

## Events, reconciliation and concurrency

Admin catalogue/image/availability operations send a post-commit **hint**, not a trusted product payload. Publication failure cannot roll back a completed business edit. A failed/missing notification is logged and handled by full periodic reconciliation.

Multi-statement product/image edits now commit together in a scoped backend transaction; the availability toggle retains its existing transaction. A disposable-database failure test verifies that an invalid variant insert leaves no partially created product. Public snapshot isolation alone would not have prevented exposure of a half-completed admin edit.

The hint body has a random event ID, timestamp and event type, signed using HMAC SHA-256. The preview endpoint validates a bounded body, constant-time HMAC verification, event format and five-minute signature window. Secrets are environment bindings, never generated HTML or source. The endpoint only dispatches the fixed repository event; it cannot execute caller-supplied code, select another repository, supply a price or change a branch. Missing credentials produce a real 503.

Reconciliation always fetches the latest complete backend export. Duplicate IDs are idempotent in the bounded journal; duplicate queued jobs cannot corrupt state. Out-of-order product payloads are impossible because events contain no products. Older source snapshots are rejected. A file lease protects one local coordinator and GitHub's concurrency group serializes CI jobs; Git compare-and-swap protects the durable journal. These are **single-writer** guarantees, not a distributed lock against an administrator manually deploying outside the publisher.

Before building, the coordinator recovers the newest hosted public manifest if the journal lagged a successful remote deployment. Build/deploy failures retain the previous active revision and record a failure. If verification fails after Cloudflare has switched the alias, it is treated as an uncertain outcome: inspect the alias/deployment and reconcile its manifest; never blindly retry an older snapshot.

Workflow code: `catalogue/workflows/catalogue-staging.yml` (inactive template; install under `.github/workflows/` only after authorization). Actions are pinned to reviewed official commit IDs. It checks out only `seo/phase-2b-static`, publishes only `seo-phase2b-static` on `nailsbydivya-staging`, and writes only `catalogue/staging-state` for journal persistence. It does not deploy GitHub Pages, Render or production. Required environment: `catalogue-staging`, with explicitly scoped Cloudflare credentials. A separate scoped GitHub dispatch credential is required for the edge hint.

### Activation boundary — not silently bypassed

The workflow is on an isolated branch. GitHub schedules/repository events require the workflow on the default branch, and the user forbids merging into production main. Therefore live automatic reconciliation is **not activated** by this implementation. The backend webhook and edge dispatch secrets are also not provisioned. No new credential is created, copied from connectors, printed, or embedded to bypass this security boundary.

Before the static publication system can be accepted operationally, review/authorize a staging-only workflow activation mechanism and provision its credentials through protected secret storage. Without that step, the staging preview expires after one hour and correctly stops advertising offers. A manual verified publication is not evidence of working scheduled publication.

## SEO, GEO, AEO and merchant foundation

- Unique initial title, description, single H1, self-canonical product URL, Open Graph/Twitter photograph, Product and BreadcrumbList JSON-LD; description and effective price match visible content and backend.
- Crawlable product, breadcrumb, category and related-design anchors. Existing sizing/kit/measurement guidance and artist/service content are reused; no artificial AI-only pages, bulk articles, reviews, ratings or city clones are created.
- Sitemap membership comes from the publication registry. It excludes retired, unknown and account/admin routes. Content semantic hashes retain lastmod across identical verification refreshes, including a harmless backend modifiedAt change; actual public text/price/photo/availability/template changes update it.
- `catalogue-public.json` is the same approved public projection for a future merchant feed, not a submitted Google Shopping feed. No GTIN, MPN, variant identifiers, shipping or return terms are invented. Existing variant data is exposed where real, but unsupported variant groups/offers are not fabricated. Made-to-order semantics are preserved; Google eligibility must be validated separately rather than mislabelling stock for a rich result.

Made-to-order is visible text and a factual Product `additionalProperty`, not an invented stock claim. Google's documented Product snippet availability list does not currently include schema.org's development `MadeToOrder` enum; the Offer omits that optional property for these handmade sets. Merchant eligibility still needs a separate reviewed feed/policy/availability mapping. No rich-result eligibility is claimed from JSON syntax tests alone.
- Staging documents and **every** preview response, including immutable deployment URLs, carry noindex directives; staging robots permits Googlebot, Bingbot and OAI-SearchBot fetching so search crawlers can read noindex, while its wildcard remains disallowed to preserve training restrictions (Google warns that robots blocking can conceal noindex). No staging URL is submitted for indexing. The production robots template allows ordinary discovery and excludes private routes. Existing wildcard training permissions remain unchanged: no new GPTBot or Google-Extended rules are introduced. Search discovery and training policy decisions remain separate.
- Googlebot, Bingbot, OAI-SearchBot and ordinary browsers get equivalent static content. User-agent strings are never trusted as authorization. For a later CDN/WAF migration, use verified crawler identities/published IP ranges and retain general security rules; do not disable challenges globally. Production remains GitHub Pages, with no Cloudflare zone/WAF/DNS changes here.
- Existing business schema remains an Organization without a fabricated street address. The site distinguishes at-home Delhi NCR service-area work from custom press-on shipping across India. No walk-in salon address or invented opening-hour claim is added.

Official guidance reviewed:

- [Google Search Essentials](https://developers.google.com/search/docs/essentials) and [Google generative AI guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): useful accessible public content, normal technical SEO and factual clarity; no ranking or citation guarantee.
- [Google Product markup](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) and [crawler verification](https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests).
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots): OAI-SearchBot discovery and GPTBot training controls are independent; official IP ranges are the verification source.
- [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a): canonical discoverability, useful content and accurate structured data. Its public help site requires JavaScript; retrieval/validation limits are recorded in results rather than inventing guidance.

No indexing, rankings, merchant approval, AI Overview inclusion or AI citations are claimed.

## Build, test, publish and recovery

1. `npm ci --ignore-scripts --prefix catalogue` installs isolated development tools, not production application dependencies. The pinned `ws` override resolves the newly reported development-tool DoS advisory.
2. Collect the public staging `/api/products/publication` response into ignored `catalogue/out/snapshot.json`. Never point the collector at customer endpoints or copy production databases.
3. `node catalogue/build.mjs` creates a candidate; `node --test catalogue/test/*.test.mjs` tests generation, routing and lifecycle fixtures. `verify-http.mjs`, `verify-browser.cjs` and `verify-failure.cjs` collect hosted evidence. The browser uses fresh anonymous sessions and only permits its own staging cart writes, then clears each bag. Orders/emails/bookings remain blocked.

The committed test fixture is a public staging catalogue capture, used only by tests and never as publication input or a second price list. Its verification clock is advanced only inside synthetic lifecycle tests. Production builds must collect the live public export. Two genuine local brand derivatives are bundled because the older static asset origin lacks them; its HTML fallback is rejected as an invalid image response.
4. The automated entry point is `node catalogue/publish-cli.mjs`, requiring protected staging Cloudflare credentials. It retries catalogue collection at most three times, uses the single-writer coordinator and checks remote publication before and after deploying. It does not fall back to a stale input file after an outage.
5. CI stores the manifest/journal and immutable candidate artifact. A local crash-held lock requires an operator to verify the owning process is dead before removing it. Do not delete an unknown/live lock.
6. Rollback restores a previous renderer/artifact only after checking it still matches a freshly verified current catalogue and has not expired. Older commercial data is rejected. If prices/availability changed, rebuild the known-good renderer against current data instead of resurrecting an old offer or retirement state. An outage never justifies resetting the expiry timestamp.

## Production checklist and Phase 3

Production needs a separate release review: activate/observe staging publication, configure least-privilege secrets and alerting, confirm the single-writer process, review production origin/routing adapters, and prove authenticated hosted journeys. The current CLI rejects production origins and project production-branch targeting intentionally.

No DNS change is necessary for this staging work. A future Cloudflare Route in front of GitHub Pages must retain the Pages origin and `.nojekyll`/publishing source, avoid the GitHub alias's custom-domain redirect loop, verify TLS/canonicals and keep API/auth callbacks correct. Before changing nameservers, export the complete Namecheap zone, verify forwarding aliases and MX/SPF/DMARC/DKIM/verification records, coordinate DNSSEC if present and secure explicit approval. Phase 2A's inventory remains the baseline; it is not evidence that the zone has not changed since.

Recommended Phase 3: observed publication monitoring/alerting and emergency withdrawal, complete hosted synthetic email/auth acceptance, approved merchant shipping/returns and variant requirements, responsive image derivatives and LCP work, then expert-authored sizing/application/removal/comparison guides with Divya's review. No mass-generated content or unsupported AI schema is proposed.

Staging index-exclusion reference: https://developers.google.com/search/docs/crawling-indexing/block-indexing . These are search-engine directives, not access control; no private content is published and no crawler-compliance guarantee is claimed.
