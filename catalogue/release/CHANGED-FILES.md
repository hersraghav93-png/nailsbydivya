# Phase 4 changed-file inventory

Relative to Phase 3 evidence revision `7bc3bda`; generated artifacts, snapshots, logs and screenshots are ignored. The deployed runtime is `2ccf379`. Documentation/evidence only commits follow it.

## Frontend runtime and validation

- `account-api.js`
- `assets/fonts/.gitattributes`
- `assets/fonts/cormorantgaramond-OFL.txt`
- `assets/fonts/manifest.json`
- `assets/fonts/manrope-OFL.txt`
- `assets/fonts/studio-0-96ec6109d044a8f2.woff2`
- `assets/fonts/studio-1-e48e58027030df56.woff2`
- `assets/fonts/studio-2-cfa9a397d86f66c5.woff2`
- `assets/fonts/studio-3-d80df8ff5aecd299.woff2`
- `assets/fonts/studio-4-2f7335119075b207.woff2`
- `assets/fonts/studio-5-8c2def024c1bf31a.woff2`
- `assets/fonts/studio-fonts-9b1c1d707644887a.css`
- `catalogue/phase3/assets.mjs`
- `catalogue/phase3/build.mjs`
- `catalogue/phase3/pack.mjs`
- `catalogue/phase3/shopping.cjs`
- `catalogue/phase3/verify-browser.cjs`
- `catalogue/phase3/verify-discovery.mjs`
- `catalogue/phase3/verify-http.mjs`
- `catalogue/release/accept-bag.cjs`
- `catalogue/release/accept-cold.cjs`
- `catalogue/release/accept-divv.cjs`
- `catalogue/release/accept-production-config.cjs`
- `catalogue/release/context.mjs`
- `catalogue/release/lab-smoke.mjs`
- `catalogue/release/review-catalogue.mjs`
- `catalogue/release/router.mjs`
- `catalogue/release/routes.json`
- `catalogue/release/verify-artifact.mjs`
- `catalogue/release/withdraw.mjs`
- `catalogue/test/growth-commerce.test.mjs`
- `catalogue/test/release-routing.test.mjs`
- `catalogue/test/release-withdrawal.test.mjs`
- `growth-commerce.js`
- `release-guard.js`
- `script.js`

## Release documentation and evidence

- `catalogue/PHASE4-RESULTS.md`
- `catalogue/release/RESULTS.md`
- `catalogue/release/RUNBOOK.md`
- `catalogue/release/OWNER-ACTIONS.md`
- `catalogue/release/DNS-CHANGESET.md`
- `catalogue/release/EVIDENCE.json`
- `catalogue/release/CHANGED-FILES.md`

## Backend, relative to current production main `6e51664`

- `src/services/cataloguePublication.js` — read-only atomic public export, stable identity/retired guards.
- `src/routes/productRoute.js` — no-store public export and retirement guards.
- `src/services/adminService.js` — atomic catalogue edits and immutable identity.
- `src/services/cartService.js` — approved retirement/orderability guards.
- `src/services/orderService.js` — retirement guard; calculations unchanged.
- `src/services/aiService.js` — fixed diagnostic classifications; no SDK error strings/credentials sent to browser.
- `scripts/testCataloguePublication.js` — disposable export/invalid variant/identity tests.
- `scripts/testDivvProviderRecovery.js` — safe diagnostic classification tests.
- `scripts/withDisposableCheckoutDb.js` — register the publication suite.

No production configuration, schemas, migrations, original prices, promotions or customer records changed. Existing Phase 2 experiments remain in their directories but are not activated or included in the deployed static artifact.
