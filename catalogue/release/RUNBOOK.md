> **4 December production update:** Cutover is authorized and executed. See [LIVE-RESULTS.md](LIVE-RESULTS.md) and [LIVE-EVIDENCE.json](LIVE-EVIDENCE.json) for actual deployments, acceptance and outstanding Search Console/Bing submissions. The preparation record below is retained for history.

# Phase 4 release and owner publication runbook

Current owner decisions: Raghav is primary operator; no backup is designated and that limitation is accepted. The 24-hour routine and 15-minute urgent targets, immediate server retirement, evergreen commercial architecture and Pages Free hosting are approved. Existing Divv provider unavailability is explicitly accepted for release; make no further provider calls during launch. Hosted authentication is being completed through owner-assisted regular Chrome, without Google security bypasses. Preserve the distinction between owner-reported checks and independent corroboration. Final content confirmation and cutover authorization remain separate.

**Preparation only. Production execution requires separate explicit approval.** The isolated branch is `release/seo-launch` in both repositories. No Phase 2 polling, coordinator lookup, new scheduler or database is used.

## Approved candidate and artifacts

Frontend runtime source: `2ccf379b6211b52351421749dbf33479c00a04ca`; later commits contain documentation/evidence only. Backend source: `717e3fd395654e598b44260bf0908f1c661dabd1`. Backend was prepared from current `origin/main`, not merged wholesale from Phase 2C. Its nine-file diff adds a read-only atomic export, immutable identity protection, approved retirement guards and safe provider diagnostics/tests. No production migration, seed or configuration change is needed.

Working preview: `https://release-seo-candidate.nailsbydivya-staging.pages.dev/`, deployment `f20842a8-d15a-482e-9aaa-73d064bb9bd7`.

Protected production-config preview: `https://release-production-config.nailsbydivya-staging.pages.dev/`, deployment `d10eb472-07b7-4792-b1da-21a359b13353`. This contains production canonicals/API/public SDK values but all responses remain noindex and live commercial calls are guarded. **Do not promote its `_headers` blindly.**

Artifacts are under ignored `catalogue/out/release-staging` and `release-candidate`. The candidate's production public catalogue capture is double-checked through existing list/detail APIs, explicitly **not an atomic export**. Discovery fields matched the staging export for all 20 identities. The final production command refuses replay snapshots and requires a fresh atomic production export. The export currently returns 404 on production; release the compatible backend first, after approval.

Font binaries/styles/licenses are pinned with SHA-256 validation. Builds use genuine local photography and content-derived derivatives. Same-snapshot candidate output was byte-identical across all 467 files before/after font pinning. Source changes, origin conversion and real catalogue updates legitimately alter bytes; verification timestamps do not by themselves update content lastmod.

## Build and validate

Run from the frontend repository in PowerShell; tools are existing dev dependencies, with no secret on the command line:

```powershell
npm ci --prefix catalogue
node catalogue/phase3/build.mjs --target staging
node catalogue/release/verify-artifact.mjs --target staging
node catalogue/phase3/build.mjs --target candidate
node catalogue/release/verify-artifact.mjs --target candidate
node --test test-*.js
node --test catalogue/test/*.test.mjs
```

The existing authenticated Cloudflare connector was used for staging direct upload. CLI publishing requires local Wrangler authentication to the same account; restore it securely if choosing CLI. Do not copy connector credentials. An operator can use the existing Wrangler binary or the documented connector/direct-upload manifest protocol (`phase3/pack.mjs`). Deploy only the generated directory, never the repository root, tests, snapshots or `.cleanup-verification`.

## Final launch — only after the owner gates pass

1. Record then-current frontend/backend main SHAs and live Render deployment. Review divergence; do not merge the entire staging history into main. Keep existing GitHub Pages configuration, `.nojekyll`, CNAME, source and TLS intact. Resolve the two hosted acceptance gaps and the mail/DNS change set first.
2. Authorize and release only the reviewed backend candidate against the existing production Render service. Preserve all env values, Firebase, database and service settings; run no migrations/seeds. Verify actual deployed SHA/health, `/api/products/publication`, list/detail compatibility and existing auth routes. Rollback is the recorded prior Render deployment if compatible; there is no database rollback.
3. From the exact reviewed frontend source, execute the fresh build below. Compare its `contentRevision` and discovery projection with the reviewed candidate; if they differ, stop and review the actual catalogue delta. Metadata origin/API/public Firebase must be production; no staging tenant or preview asset origin may appear. Record SHA-256 of the upload manifest and source SHA in the release log.

```powershell
node catalogue/release/review-catalogue.mjs --target production
node catalogue/phase3/build.mjs --target production
node catalogue/release/verify-artifact.mjs --target production
node catalogue/phase3/pack.mjs --target production
```

4. After explicit cutover authorization, publish the reviewed `release-production` artifact to the already prepared Free project. Keep its pages.dev hostname and immutable previews noindex. CLI command after authenticated account/project checks:

```powershell
& .\catalogue\node_modules\.bin\wrangler.cmd pages deploy .\catalogue\out\release-production --project-name nailsbydivya-production --branch main
```

`nailsbydivya-production` was provisioned under the owner's 4 December preparation authorization; its actual hostname is `nailsbydivya-production.pages.dev`, with no deployment yet. See CUTOVER-PACKAGE.md for the pending Free zone, assigned nameservers and exact final DNS delta. All `pages.dev` previews remain noindex; only canonical apex public documents become indexable. No auto-deploy pipeline, paid plan or five-minute polling is introduced.

5. Separate delegation from the web switch: with GitHub web records still intact, change Namecheap delegation to the assigned Cloudflare nameservers only after authorization. Verify actual authoritative activation and unchanged Resend/staging dependencies. Then bind apex/www to Pages and apply only the reviewed web CNAME changes; confirm real TLS/routing, not merely dashboard acceptance. If certificate or domain prerequisites require a different ordering, document the smallest necessary variation. Verify all 36 live canonical pages/sitemap, public indexability, private/preview noindex, redirects/404/410, imagery, prices, sizing, bag/review and booking entry points. Do not make live Divv calls or place transactions. Production synthetic authentication requires its own narrowly scoped identity approval; staging-only identities are not implicitly authorized in production.

Failure triggers: wrong API/Firebase, public noindex, broken TLS/mail, incorrect canonical/status, retired product purchasable, price inconsistency, customer isolation failure, or material application regression. Stop cutover or restore web routing to GitHub as documented. Later Pages rollback may use a verified old deployment only after checking it cannot revive withdrawn identities or private assets. Keep local last-good artifacts: provider retention is not permanent.

## Free-tier scope and headroom

The final artifact has 473 files (469 uploaded assets), about 45.6 MB total; the largest individual asset is 1,028,601 bytes. This is about 2.4% of Pages Free's 20,000-file limit and under its 25 MiB individual-asset limit. Original brand PNGs are retained solely for old URLs; new pages use the optimized brand assets. Normal images/fonts/CSS/JS bypass the routing Worker. HTML/redirect/status requests use the account's shared Workers quota: the documented Free limits are 100,000 requests/day and 10 ms CPU per invocation. Current remaining account-level quota was not independently measured, and this is not unlimited capacity.

There are no scheduled exports, background pings, DO/KV lookups or unattended builds. An operator builds/uploads only for approved changes, so unchanged days cause no publication traffic. Pages documents 500 Git builds/month on Free; this procedure builds locally/direct-uploads and does not assume that figure is an unlimited upload entitlement. Keep release frequency modest and check actual account usage. Existing Render/Neon/provider limits still constrain shopping; no quota upgrade is activated. Cloudflare advertises free forwarding, but the actual mail migration remains unapproved/unverified. Therefore zero-additional-cost release is feasible within these limits, not an unconditional sustainability guarantee.

Official limits checked 3 December 2026: [Pages](https://developers.cloudflare.com/pages/platform/limits/), [Workers](https://developers.cloudflare.com/workers/platform/limits/), [Email Routing](https://www.cloudflare.com/products/email-routing/). Pages retention is 30 days except the current production deployment and 100 most recent deployments; retain local reproducible source/artifacts for longer rollback.

## Routine owner-operated content publication

Proposed deadlines require owner approval: 24h routine changes, 15min urgent withdrawal from acknowledgement; primary and backup operator must be named. There is no unattended content-publication promise.

1. Use the existing admin workflow for genuine catalogue updates. Names may change; published SKU/slug may not. No private-draft model exists: do not create a public product with private/unapproved content. Archive it while preparing if necessary.
2. For creation, add only the approved `{sku, slug, status:"published"}` identity to `catalogue/release/routes.json` after `review-catalogue.mjs` shows the new record. Add genuine photography to the repository as needed. Never put price records in the registry. Collisions and unexpected deltas fail the build.
3. For description, category or photography updates, edit the authoritative source and genuine assets. For guides/services, edit `catalogue/phase3/content.mjs` or the established service source, preserving approved schedule/prices and policies. Review changes, not just generated formatting.
4. For retirement, first archive/disable the product server-side, then mark its immutable registry route retired; keep its old slug as a tombstone. Do not delete historical rows/orders. Confirm public APIs, bag and checkout reject it. A cached informational page cannot authorize a purchase.
5. Rebuild using a fresh authoritative export; no scheduled polling. Invalid/incomplete/offline source fails without replacing the last valid artifact. Review changed pages, sitemap, links and images, deploy a staging preview, then publish the validated production artifact through the approved mechanism. Never retry by filling missing data with guesses. Keep last-good bytes and a source/deployment log.

## Urgent withdrawal even when export/build is unavailable

1. Archive or disable orderability via existing authorized admin controls immediately; verify old links cannot add/buy. If the backend itself is down, it cannot accept purchases; queue the archive before restoring it. No script here edits production data automatically.
2. Work from the last-good artifact. Produce a separate offline redacted artifact (replace SKU/output with the actual approved incident):

```powershell
node catalogue/release/withdraw.mjs --input catalogue/out/release-production --output catalogue/out/withdraw-INCIDENT --skus SKU --private-images
```

This removes the selected product's static documents/cards/seeded records/links/sitemap membership and known image/design-card variants, and returns410 for its old routes/assets. Publish that complete artifact through the same approved Pages mechanism. The tested disposable overlay removed one product and ten image paths without a live catalogue write.
3. For private imagery, audit every alias/reuse of the original photo, including lookbook/social metadata, against the deny list. Known aliases in the artifact are removed; unrelated unknown aliases cannot be inferred. Withdraw all actual references. Delete/revoke every older immutable deployment containing private content and purge the approved zone's affected cache URLs. Preview revocation was tested and reached404 after propagation; production-zone purge requires future permission and is not claimed tested. Previously downloaded browser/third-party copies cannot be retracted.
4. Confirm canonical/legacy routes410, denied images410, no public seeds/links and remaining shopping intact. Preserve the tombstone/denial during subsequent builds and rollback reviews; do not redeploy an old artifact that revives it. Remove private source aliases before a normal rebuild and compare its files/redirects against the incident deny list. Restore normal static-asset exclusions only after withdrawn paths remain absent/denied. Emergency overlays route assets through the Worker temporarily, increasing quota use.

## Post-launch search activation

- Verify live `https://nailsbydivya.store/robots.txt` and `/sitemap.xml`; 36 reviewed canonicals, public200 and intended indexability, private and all previews excluded. Retired URLs remain410 and absent from sitemap.
- With authorized owner Search Console access, preserve ownership, submit `https://nailsbydivya.store/sitemap.xml`, inspect home, `/nail-extensions.html`, one product, collection and guide. Submit the same canonical sitemap in Bing Webmaster Tools. Never submit staging.
- Keep Googlebot/Bingbot/OAI-SearchBot equivalent public content. Training policy is unchanged; no UA-only firewall trust or security bypass.
- Record search impressions/clicks, landing/query intent and genuine shopping/booking conversions using existing analytics. No extra tag or customer identifiers. Search/AI referrals are only identifiable when the referrer is supplied; no indexing, ranking or citation guarantee.
- Prepare service-area GBP improvements with the owner: genuine coverage/contact/hours, private address hidden if customers are not served there. Do not create/verify/edit a profile without permission. No Merchant Center submission is part of this release.
