> **4 December production update:** Cutover is authorized and executed. See [LIVE-RESULTS.md](LIVE-RESULTS.md) and [LIVE-EVIDENCE.json](LIVE-EVIDENCE.json) for actual deployments, acceptance and outstanding Search Console/Bing submissions. The preparation record below is retained for history.

# Phase 4 — release candidate prepared, cutover blocked by specific owner gates

Prepared **3 December 2026**. No production merge/deploy, DNS/mail/TLS change, migration, price edit, billing change or new persistent resource was performed. Phase 3's 36 public pages, 20 active identities, six guides, three collections, About/Lookbook and premium visual system are preserved. Both retired products remain excluded. Power Polish is independently verified at ₹499 with ₹1,199 original on both production and staging service APIs.

## Candidate and revisions

| Item | Verified revision / location |
| --- | --- |
| Branch in both repositories | `release/seo-launch` |
| Frontend runtime source | `2ccf379b6211b52351421749dbf33479c00a04ca` |
| Functional preview | https://release-seo-candidate.nailsbydivya-staging.pages.dev/ |
| Functional Pages deployment | `f20842a8-d15a-482e-9aaa-73d064bb9bd7` — success, preview environment |
| Protected production-config preview | https://release-production-config.nailsbydivya-staging.pages.dev/ |
| Protected Pages deployment | `d10eb472-07b7-4792-b1da-21a359b13353` — success, preview environment |
| Backend candidate source | `717e3fd395654e598b44260bf0908f1c661dabd1` |
| Equivalent staging integration | `9f87ee45262149c08702398d59195bb5d4a4f32e`; source trees equal |
| Render staging deployment | `dep-dc8npp97lnhs73evihh0` — live, actual commit verified |
| Unchanged frontend production main | `f6bd7849a985642ed1bf136d04038aaf94248b08` |
| Unchanged backend production main | `6e51664f014d43711b75184ec8b679710d54b910` |
| Unchanged production Render runtime | `eafdce726dd8f252532905fb6dbeb78c68b49452`, `dep-dc4rcn6i0phs73bbc59g` |

Later frontend evidence/documentation commits do not change the deployed runtime. Exact candidate artifact hash and sanitized observations are in [EVIDENCE.json](EVIDENCE.json); local raw evidence/screenshots remain under ignored `.cleanup-verification/release/`.

## Changes made

- Parameterized the existing builder for isolated staging, protected production-config review and final production output. Production API/public Firebase values were checked against the actual live website. Final production builds require a fresh atomic export; replayed snapshots are rejected. No staging authentication tenant or temporary photo origin appears in the production candidate.
- Added the minimal compatible backend export from current production main, with atomic read-only snapshots, stable published identity, validated variants and explicit approved retirement guards. No coordinator/event scheduler/schema migration was brought across. Production `/publication` currently returns404; the reviewed backend must be released first after approval.
- Increased only evergreen commercial verification timeouts to 45 s so genuine cold starts can finish. Preserved one-hour cache expiry, generation fencing, forced pre-add checks and authoritative cart/checkout. Reused already-verified per-SKU quick-view data, clarified preflight/retry feedback and restored returning guest bag counts without waking the backend for a fresh discovery visit.
- Pinned the same six font faces/license bytes locally for reproducible builds. Preserved original encoded legacy branding URLs and conventional favicon routing; no photography or design was replaced.
- Added offline emergency withdrawal tooling and tested complete static removal/410s, image denial and disposable old-preview revocation. No active catalogue record was changed. Documented private-image alias/cache/old-deployment safeguards and the limits of retracting previously downloaded content.
- Prepared production redirects, sitemap/indexing conversion, private exclusions, publication commands, cutover/rollback and one owner decision list. Existing production `auth.js`, its deferred Firebase initialization order and public SDK configuration are unchanged; there is no new auth optimization to revert as a substitute for actual hosted acceptance.

## Actual acceptance

| Check | Result / limit |
| --- | --- |
| Final frontend suite | **21/21 passed**, zero failures. Initial Node-only guard failure was fixed; final full run is green. |
| Final catalogue suite | **49/49 passed**, zero failures, including legacy modes preserved separately. |
| Disposable backend harness | 13/13 suites passed: publication, migration approval, core backend, catalogue/checkout pricing, ownership, commerce, storefront, email auth, email delivery, payment, booking, communications and account switching. New invalid variant export check passed separately on final source. |
| Provider recovery unit tests | 4/4 passed using stubs, not live-provider acceptance. Existing backend build is an echo/no-op; exited 0. |
| Raw HTTP | All36 meaningful public pages; all 20 products; correct H1/title/canonical, non-commercial Product/Breadcrumb schema, sitemap; retired 410, unknown 404, legacy/index/trailing-slash308, crawler parity. Both aliases and immutable previews are noindex. |
| Links/images/no-JS | 36-page internal-link/anchor validation, 86 distinct image URLs with genuine image MIME200; 68 structured-data objects parsed and checked internally. JS-disabled product/guide/collection/About/Lookbook at 390/1440:10 checks passed. No external Google rich-result certification claimed. |
| Responsive | 320,360,390,430,768,1024,1440: no overflow, broken visible images, page exceptions or initial Render requests on representative home/product/guide pages. Earlier Phase3 shell/collection/account checks retained. |
| Shopping | All20 current base/effective prices matched real staging API; galleries, custom/preset sizing, Divv return context, guest bag and checkout review passed. Six booking dialogs checked at 390/1440; no booking submitted. Four intercepted malformed/error/unavailable/retired price states stayed disabled. |
| Returning bag/preflight | Real disposable guest bag persisted across navigation with same session and restored count, with shopping not started on the new page. Forced price-check failure showed a retry message and disabled purchasing; recovery passed; bag cleared. |
| Cold/warm shopping | After >15min genuine inactivity, one price check succeeded in 23,744 ms; immediate warm check 170 ms. A new Render process corroborated wake-up. Database latency was not separately attributed. |
| Production configuration | Exact candidate bytes tested at a locally intercepted canonical origin with real read-only production catalogue/CORS. Production API, `nails-by-divya` project, correct authDomain and current price verified; zero staging calls/production writes. Protected hosted preview made zero production backend calls. This is not hosted production authentication acceptance. |
| Emergency removal | Disposable artifact: selected page/query/image410, discovery redacted, sitemap 35. Own obsolete demo deployment revoked; subsequently root/product/image/manifest404. Production zone cache purge/actual customer retirement not exercised. |
| Hosted authentication | **Not run:** two approved synthetic email identities/inboxes and delivery authorization unavailable. Fixture switching/logout/ownership/expiry/reuse/delivery passed, but is not hosted acceptance. |
| Hosted Divv provider | **Failed:** real staging UI/chat returned 503. Server diagnostics classify Gemini 400 as `PROVIDER_REGION_UNSUPPORTED`. User message retained and retry/WhatsApp remained available. Multi-turn recommendations cannot be certified until a permitted live provider test succeeds. |

Final targeted compatibility checks passed for encoded branding paths, favicon, private shells and both immutable noindex previews. No real orders, bookings, payments, customer emails or owner/customer sign-ins were generated. Hosted writes were confined to our disposable anonymous staging bags (cleared) and the synthetic anonymous staging consultation. Backend fixtures used isolated loopback PostgreSQL with external providers blocked/stubbed. No fixture accounts were placed in hosted production.

## Performance smoke, comparable Lighthouse settings

One sample per page; laboratory only, not field INP or a guaranteed percentile.

| Sample | Phase3 LCP → candidate LCP | Candidate CLS | TBT | Transferred bytes |
| --- | --- | --- | --- | --- |
| Mobile product | 2.032s →2.434s | 0 | 67ms | 546,144 (Phase3:545,018) |
| Desktop home | 0.461s →0.510s | 0.00059 | 0ms | 928,438 (Phase3:926,950) |

These samples remain below the good LCP/CLS thresholds; single-run variation does not establish an improvement/regression trend. The last runtime change only restores otherwise-unused legacy asset paths. No repeated benchmark campaign or field INP claim was made.

## Decision and smallest remaining actions

| Gate | Verdict |
| --- | --- |
| SEO/GEO/AEO implementation | **Ready for owner content approval** — all 36 preserved; no merchant eligibility claim. |
| Production configuration | **Prepared and verified separately** — fresh final atomic export/build remains a cutover gate after approved backend release. |
| Shopping/application safety | **Guest flows passed; hosted auth/live Divv acceptance incomplete.** |
| Hosting/DNS | **Cloudflare Pages selected; cutover blocked on full DNS/forwarding inventory and approved mail plan.** |
| Zero additional recurring cost | **Feasible within documented Free limits**, with no new paid resource/polling; shared account remaining quotas and mail transition are not certified. |
| Overall production release | **BLOCKED — OWNER ACTIONS / ACCEPTANCE REQUIRED**, not ready to deploy. |

Resolve the two hosted acceptance permissions and the DNS/mail plan, then approve commercial/content presentation, name the publication operator/backup and approve the manual deadlines and exact cutover. These are consolidated in [OWNER-ACTIONS.md](OWNER-ACTIONS.md); no further broad engineering phase is proposed. Optional content additions and Merchant Center are not launch blockers.

[Release/publication/withdrawal/rollback commands](RUNBOOK.md) · [Record-by-record DNS proposal](DNS-CHANGESET.md). The runbook includes post-launch Search Console/Bing sitemap submission, canonical inspection, analytics baseline and service-area GBP checklist. No external profile, indexing submission, feed or production cutover was performed.
