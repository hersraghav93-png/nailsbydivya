# Phase 2C — operational-readiness results

3 December 2026, Asia/Kolkata. Probe timestamps below are UTC.

## Separate verdicts

| Gate | Verdict | Evidence / limit |
| --- | --- | --- |
| Static catalogue architecture | **GO for the preserved Phase 2B static foundation** | Twenty genuine initial-HTML pages; no request-time Render/PostgreSQL retrieval. The opt-in control lookup is explicitly rejected for production because it regresses static latency. |
| Freshness and publication correctness | **NO-GO for operational rollout; bounded prototype checks pass** | Revision binding, fences, emergency epochs, no-change renewal, expiry and recovery tested. Changed-catalogue protected CI publication remains unactivated; future timed-promotion export boundaries need integration before such promotions are introduced. |
| Scheduler activation | **NO-GO** | Three real five-minute acceptance cycles and one bounded recovery alarm are not an unattended scheduler. Missing scoped dispatch/deployment/HMAC credentials and protected automation installation; cadence unresolved. |
| Zero-cost sustainability | **NO-GO for continuous five-minute exports** | Estimated 180 Neon CU-hours/month against documented 100 Free; 720/744 staging Render hours against 750 shared workspace hours. No billing increase. |
| Hosted application acceptance | **NO-GO for complete acceptance; guest flows pass** | Seven-width/no-JS, sizing, anonymous bag/review, service dialogs and Divv return context pass. Hosted synthetic email sign-in and live isolated AI-provider acceptance remain untested. |
| Production migration readiness | **NO-GO** | Performance, capacity, protected automation, durable assets, alert delivery and a real 48–72-hour observation window remain unresolved. |

No production branch, DNS, database, customer record, real order/booking/payment, customer email or authentication configuration was changed. Isolated disposable databases contain only fixtures and were shut down/removed by their guarded harness. Hosted tests allow anonymous staging bag writes only, clearing their own bags afterward; order/booking/email/AI writes are blocked.

## Revisions and staging

- Branch in both repositories: `seo/phase-2c-publication`.
- Frontend implementation `8b64bd928473f79faa7d320587513574024df8c4`; security/cache hardening `c6537d1d09694e556fac6d2ad96da134a7b16b9d`; hosted negative-probe extension `3ce1f5322c2897377e88c5934ddc01fd6fe1cecf`.
- Additional no-change manifest/journal integrity commit `3b59f9432371d99e7feedc5a7f55490986e00c86`; test analytics-counter correction/final runtime checkout `2d49d2235a7b778b521641d9d8bd240a5f4b88b0`.
- Backend source `b21ab228318e717a780271b1af742400da644abb`; staging equivalent `19589f9169e1588ba8f753e29bfee3ced207f5d2`. Stable patch IDs match. Render deployment `dep-dc8ajsjtqb8s73cla0mg` independently **live** at that staging commit.
- Staging alias: https://seo-phase2c-publication.nailsbydivya-staging.pages.dev/
- Product: https://seo-phase2c-publication.nailsbydivya-staging.pages.dev/products/classic-micro-french/
- Final Pages deployment: `08b638ff-f6c1-491e-b080-1f7807828a5a`, immutable URL https://08b638ff.nailsbydivya-staging.pages.dev/, preview environment, successful deploy and HTTP content independently verified. Metadata source `2d49d2235a7b778b521641d9d8bd240a5f4b88b0`, clean checkout; runtime bytes reproduced identically from that checkout.
- Control Worker deployment: `fff58ee472564e7582bb14fd6b37aca1` at source `3b59f9432371d99e7feedc5a7f55490986e00c86`; subsequent source commit changes only a browser verifier. Settings tags/bindings and empty provider cron schedule independently read back. Existing SQLite state/alarm preserved; no application database migration.
- Semantic revision `52ca9ac286a49594d582a10a4bd8d1d0f7540d9c0ea4037389f9d0e6f620b00d`; candidate artifact `77c4ab16f46fb8a637eb9c6e6e2460f439c451044e7bd0467ec10b79b2067ab0`, Worker SHA-256 `a90618f548e97202eeee9bdb2f5069e2c18a4d45fe0047c374835e78d14d12ff`.
- Production main refs independently unchanged: frontend `f6bd7849a985642ed1bf136d04038aaf94248b08`, backend `6e51664f014d43711b75184ec8b679710d54b910`. Existing production Render runtime remains `eafdce726dd8f252532905fb6dbeb78c68b49452`, deployment `dep-dc4rcn6i0phs73bbc59g`. Read-only production homepage check returned 200 with no experimental publication seed and no retired product cards.

## What changed and why

The old publisher did not skip unchanged content: each reconciliation rebuilt and uploaded twice. The prototype now independently renews a verified exact revision with **zero** builds/uploads. Actual changed data blocks old commercial eligibility and requires a validated complete candidate plus fresh authoritative activation. One candidate upload replaces the two-upload path. Failed snapshots cannot replace a last-good catalogue with empty output.

Content lastmod is independent of verification time. Commercial expiry keeps 20 informative canonical product URLs in the sitemap, noindex on staging, while suppressing prices/Offers/new purchases and returning feed 503. The existing server continues to calculate actual cart/checkout prices; generated HTML never supplies payment authority. No price, eligibility, availability, catalogue or booking record was edited.

`script.js` adds only controlled-publication purchase preflight and shared latched expiry. Invalid timestamps, old artifacts/epochs, cached/delayed state and coordinator failure cannot restore purchases. The ordinary website without the publication seed retains its existing behavior. The unchanged static build stays the default; the slower experimental path requires an explicit opt-in.

The [architecture decision](PHASE2C-ADR.md) includes data flow, alternatives, consistency and atomicity limits. The [capacity budget](PHASE2C-CAPACITY.md) distinguishes official limits, account observations and estimates. The [runbook](PHASE2C-RUNBOOK.md) covers credential scopes, monitoring, activation, withdrawal, recovery and rollback. See [exact changed files](PHASE2C-CHANGED-FILES.md).

## Actual acceptance and failure evidence

- Three bounded real five-minute reconciliation alarms: attempts 3, successes 3, last verification `2026-12-02T23:20:53.342Z`. Artifact identity and last deployment remained unchanged. Provider deployment list confirmed **zero additional uploads** during these cycles.
- No renewal occurred during the deliberate interval toward the real expiry `2026-12-03T00:20:53.342Z`. First test observer hit its generic 15-minute wrapper timeout; it was restarted with a bounded 90-minute wrapper. That failed observer is not counted as passed and did not affect source/control state.
- Actual expiry observed at `00:20:55.899Z`; all 20 hosted pages were individually checked informative, no Offer and no enabled purchase action. One-shot alarm targeted `00:22:08.342Z`; fresh backend verification `00:22:26.386Z`; recovered HTML/Offer observed `00:22:27.653Z`. Same artifact and no Pages upload throughout. Collector delay is observed; database wake causality is not claimed. Raw response HTML and expired desktop/mobile screenshots saved locally.
- Live authenticated publisher event returned 200 and renewed from actual source; identical signed replay returned 409, newly signed completed duplicate was a no-op. Live withdrawal changed epoch to 1, blocked old lease and publisher resume, retained 200 informative pages/sitemap and feed 503. Resume epoch 2 stayed ineligible until a new authoritative export. No secrets or private response fields are in committed evidence. This is a real publisher-signed event, not a claim that the unconfigured backend HMAC/GitHub chain passed.
- Bounded staging rollback: final candidate first published as `1b60fbd9-9fe1-44cb-a5bd-c7a1b316fe8f`; prior verified bytes restored as preview `c72d9b60-2f37-4ba9-bc9b-279f1891bf28` and activated only after another authoritative export, checking all 20 documents. Then current bytes restored as final `08b638ff-f6c1-491e-b080-1f7807828a5a`, again informative preflight and full activation verification. Three uploads are intentional acceptance/rollback exercises, not recurring no-change publication. Actual CLI no-change runs before/after required no deployment credential, made no upload and recovered the matching hosted manifest into the journal.
- Protected status exposes approaching-expiry and inactive-reconciliation warnings. Public status omits private errors/history/configuration. Missing backend hint secret gives real HTTP 503, not simulated success. No alert email/message was sent; notification destination remains unprovisioned.
- Workerd SQLite test restarts the runtime against persisted isolated storage and verifies roles/epoch/failure history survive. Private transition methods are inaccessible through RPC. Role rotation, signatures, replay, failed-hint cooldown, bounded journals, concurrent publishers, old snapshots, stale cache and coordinator outage are covered.
- Source/publication creation, price, availability, unpublication, build/deploy failure, missed hints and rollback are exercised with isolated fixtures. This does **not** substitute for end-to-end authenticated backend-HMAC -> GitHub -> Pages automation, which is not provisioned.

## Automated and hosted tests

| Check | Result |
| --- | --- |
| Static generation/publication/control suites | **39/39 passed** (`node --test catalogue/test/*.test.mjs`) |
| Existing frontend suites including headless browser | **21/21 Node test entries passed** (`node --test test-*.js`) |
| Full existing guarded disposable database harness | **13/13 suites passed**: catalogue publication, migration approval, backend, catalogue checkout pricing, checkout ownership, commerce, storefront journeys, customer email auth, email delivery, payment verification, bookings, communications, account switching/session isolation |
| Firebase isolation / booking schedule / Divv provider recovery | **9/9 Node tests passed** with isolated fixtures |
| Frontend production-style build | Twenty products generated; Worker syntax check passed; default build asserted to call static `serve`, with no coordinator dependency |
| Backend build | Existing `npm run build` passed; it is an echo/no-op, not a compiled-build claim |
| Raw hosted initial HTML | Twenty H1/name/description/canonical/Product schema/API base+effective price comparisons passed; 20 images HTTP 200; retired 410, unknown 404, legacy/index 308 |
| Crawl parity / indexing | Ordinary browser, Googlebot, Bingbot, OAI-SearchBot and GPTBot content equivalent; noindex; active-only sitemap; no discovery/training policy changes |
| Hosted browser matrix | 320, 360, 390, 430, 768, 1024, 1440 px, JS disabled and enabled. Photography/design reference, custom/preset sizing, anonymous bag add, current-price checkout review, clear-own-bag and retained Divv fixture context passed. No horizontal overflow or page errors recorded. |
| Existing application pages | Home seven widths; all six service dialogs at 390/1440; three SEO pages and account shell at those widths passed, without submissions |
| Final controlled browser probes | **6/6 passed**: malformed timestamp, wrong artifact, old epoch, stale cache, delayed status and coordinator outage. Every case latched expiry, removed Offer and made zero purchase/auth/order/booking mutation attempts; analytics POSTs were also blocked and counted separately. |

A hosted negative test initially counted a deliberately blocked analytics POST as a purchase attempt. A network trace identified `/api/analytics/events`; the test still blocks it but records it separately. Six corrected cases pass with zero other mutation attempts. A separate console/network probe found only these intentional analytics-block errors, no page exceptions or other failed requests. Expected anonymous `/api/auth/me` 401s are recorded in the shopping matrix.

One added test initially expected the invalid-alarm-window error after it had already scheduled an observation. The coordinator correctly rejected overlapping observations first. The fixture now tests invalid bounds before scheduling and separately checks overlap rejection; all 39 pass. The application guard was not relaxed. Earlier incomplete/timeout runs remain recorded locally and are not presented as successful runs. Legacy `npm test` is not executed against ambient credentials; the guarded disposable harness and explicitly isolated suites are the reported backend runs.

## Performance and provider evidence

| Probe | Samples | Median | Range / notes |
| --- | ---: | ---: | --- |
| Phase 2B verified raw static | 12 historical verified samples | 13.15 ms | Baseline retained, not rerun or redefined |
| Phase 2C HTTP coordinator lookup | 12 | 138.64 ms | 123.17–1,144.88 ms; nearest-rank p95 1,144.88 ms |
| Direct Pages DO binding | 12 | 139.43 ms | 120–324.17 ms; p95 324.17 ms |
| Static sitemap without lookup | 12 | 7.27 ms | 6.54–17.6 ms |
| Repeated warm product probe, complete body | 12 | 131.92 ms | 124.81–216.15 ms; p95 216.15 ms |
| Post-16-minute interval product probe, complete body | 8 | 130.22 ms | 113–158.94 ms; p95 158.94 ms. No backend export by this probe; concurrent status observer means this is not a cold-DO measurement |

The lookup regression is approximately tenfold against the static baseline and is rejected. A cache of positive leases was not used to disguise it: doing so would weaken immediate known-change/withdrawal semantics. Public product document requests do not fetch Render/PostgreSQL. The existing browser shopping APIs still contact Render. Backend-abort browser fixtures and runtime export-failure fixtures distinguish those flows.

Actual Cloudflare analytics for the isolated Worker during 22:40–23:47 UTC: 92 requests, 97 subrequests, zero reported errors; raw CPU percentile fields retained without assuming their unit conversion. This is a small sampled trial, not long-term free-capacity proof. Neon organization Free verified, Workers Free owner-confirmed after billing API denial. A fresh hosted mobile product load measured 14 same-origin responses through the advanced-mode Worker; an illustrative 10,000 first product loads/day would therefore exceed the 100,000 Workers Free request limit despite DO reads fitting. This is a traffic scenario, not a forecast. Shared Render billed-hour headroom and DO/Actions storage/duration usage remain unverified. See `evidence/phase2c-provider-observations.json`.

## Assets, remaining blockers and next scope

All 37 hosted photograph/design/brand bodies match local SHA-256; 20 genuine active product photos and 15 genuine design-card illustrations, no fabricated views. Format/dimension/byte inventory is `evidence/phase2c-assets.json`. Some .png-named assets actually contain JPEG; no source photographs were altered. Existing Google Fonts remain external. Old feature preview asset and public staging-config dependencies are explicitly documented. Durable co-deployed content-addressed assets are required before production adoption, with a separately reviewed migration.

Do not activate unattended publication until: latency resolved without weakening freshness invariants; a sustainable cadence meeting policy is demonstrated; protected staging automation repository/environment/scoped secrets installed; alert delivery approved; full changed-catalogue end-to-end recovery proven; synthetic hosted auth/isolated provider acceptance completed; and **48–72 genuine elapsed hours** of operation/failure observation with account-level usage collected. This task does not claim that observation occurred.

Phase 3A should deliver genuine-image responsive derivatives, correct srcset/sizes and priority, durable assets/fonts and measured LCP improvements. Operational Phase 2C gates come first. Merchant submission, made-to-order availability mapping and approved shipping/return data remain separate reviews. No fabricated rich-result, ranking, indexing or AI citation success is claimed.

The review preview intentionally expires again after its last verified hour because sustained automation is not activated. Informative pages and active sitemap URLs remain; renewed offers require another authenticated authoritative verification. Do not treat redeployment or a screenshot as a new verification.

Final verified commercial expiry is `2026-12-03T01:29:14.940Z` (6:59:14 AM IST on 3 December). No recurring job or alarm remains active. This is intentional staging expiry, not a promised continuously shoppable preview.

## Evidence access

Committed compact evidence: `evidence/phase2c-acceptance.json`, `phase2c-expiry-recovery.json`, `phase2c-emergency.json`, `phase2c-rollback.json`, `phase2c-deployment.json`, `phase2c-performance.json`, `phase2c-http-prices.json`, `phase2c-request-amplification.json`, plus the asset/provider inventories. Raw HTML/headers, screenshots, detailed browser/network output and test logs remain ignored under `.cleanup-verification/phase2c/`; no credential material is copied into reports.

Representative screenshots: [desktop product](../.cleanup-verification/phase2c/hosted-shopping-1440.png), [mobile product](../.cleanup-verification/phase2c/hosted-shopping-390.png), [mobile expiry](../.cleanup-verification/phase2c/actual-expired-390.png), [checkout review](../.cleanup-verification/phase2c/hosted-checkout-review-390.png), [seven-width contact sheet](../.cleanup-verification/phase2c/seven-width-review.jpg). Raw initial HTML: [fresh](../.cleanup-verification/phase2c/hosted-first-response.html), [expired](../.cleanup-verification/phase2c/expired-response.html), [recovered](../.cleanup-verification/phase2c/recovered-response.html).
