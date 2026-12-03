# Phase 2C changed-file inventory

Frontend final runtime checkout `2d49d2235a7b778b521641d9d8bd240a5f4b88b0`, preceded by implementation `8b64bd928473f79faa7d320587513574024df8c4`.

Only `script.js` changes the shared application code: latched expiry and an opt-in controlled-publication purchase preflight. No visual CSS, prices, booking behavior, authentication or checkout calculations changed. Other files below belong to isolated catalogue tooling, tests, evidence and documentation.

- `catalogue/PHASE2C-ADR.md`
- `catalogue/PHASE2C-CAPACITY.md`
- `catalogue/PHASE2C-RUNBOOK.md`
- `catalogue/README.md`
- `catalogue/audit-assets.mjs`
- `catalogue/build.mjs`
- `catalogue/control/auth.mjs`
- `catalogue/control/client.mjs`
- `catalogue/control/create-local-keys.ps1`
- `catalogue/control/edge.mjs`
- `catalogue/control/publisher.mjs`
- `catalogue/control/state.mjs`
- `catalogue/control/status-cli.mjs`
- `catalogue/control/worker.mjs`
- `catalogue/control/wrangler.jsonc`
- `catalogue/evidence/phase2c-assets.json`
- `catalogue/evidence/phase2c-provider-observations.json`
- `catalogue/measure.mjs`
- `catalogue/model.mjs`
- `catalogue/observe-expiry.mjs`
- `catalogue/publish-cli.mjs`
- `catalogue/publish-controlled.mjs`
- `catalogue/render.mjs`
- `catalogue/test/catalogue.test.mjs`
- `catalogue/test/control-edge.test.mjs`
- `catalogue/test/control-publisher.test.mjs`
- `catalogue/test/control-runtime.test.mjs`
- `catalogue/test/control.test.mjs`
- `catalogue/verify-browser.cjs`
- `catalogue/verify-control.cjs`
- `catalogue/verify-failure.cjs`
- `catalogue/verify-http.mjs`
- `catalogue/verify-publication.mjs`
- `catalogue/verify-site.cjs`
- `catalogue/workflows/phase2c-automation.yml`
- `script.js`

Backend source `b21ab228318e717a780271b1af742400da644abb`; equivalent staging integration `19589f9169e1588ba8f753e29bfee3ced207f5d2` (stable patch IDs independently compared).

- `src/services/cataloguePublication.js`: accept only the exact isolated control hint endpoint when backend environment is staging/stage; retain existing Pages handling.
- `scripts/testCataloguePublication.js`: permitted/forbidden endpoint assertions in the disposable catalogue suite.

Final results, changed-file inventory and compact acceptance evidence are an additional documentation-only commit after hosted verification. `CNAME`, `.nojekyll`, production Firebase/configuration, production workflows, migrations and catalogue records were not edited. No dependency or lockfile changes.

Documentation/evidence delivery additions:

- `catalogue/PHASE2C-RESULTS.md`
- `catalogue/PHASE2C-CHANGED-FILES.md`
- `catalogue/evidence/phase2c-acceptance.json`
- `catalogue/evidence/phase2c-deployment.json`
- `catalogue/evidence/phase2c-emergency.json`
- `catalogue/evidence/phase2c-expiry-recovery.json`
- `catalogue/evidence/phase2c-http-prices.json`
- `catalogue/evidence/phase2c-performance.json`
- `catalogue/evidence/phase2c-rollback.json`
- `catalogue/evidence/phase2c-request-amplification.json`
