# Phase 3 — discovery pages and live shopping, isolated staging

This implementation builds on Phase 2B's static catalogue. Phase 2C's operational NO-GO remains recorded; its coordinator, journal, withdrawal and recovery implementation is preserved and is not the default here. No polling or new infrastructure is activated.

## Build and data flow

`node catalogue/phase3/build.mjs` validates one fresh authoritative **staging** publication export (20 active identities), reuses the existing static renderer and immutable route registry, and builds an atomic candidate directory. The discovery projection deliberately excludes price, availability, promotions and internal fields. It supplies all visible product copy, metadata, non-commercial Product JSON-LD, images, related links and canonical sitemap membership. Retired routes retain 410 and unknown products return 404. Established `.html` URLs remain canonical; `/index.html` and old `?set=SKU` links redirect compatibly.

The output is `catalogue/out/phase3`, ignored by Git. Invalid or unavailable exports do not replace the last valid directory. This is a staging-only builder: the origin and public Firebase SDK configuration are explicitly checked against existing staging. Production configuration is not rewritten.

```mermaid
flowchart LR
    A[Authoritative staging export] --> B[Validate identities and public fields]
    B --> C[Static product HTML and guides]
    B --> D[Local genuine image derivatives and fonts]
    C --> E[Atomic existing Pages preview]
    D --> E
    E --> F[Useful initial HTML: no commercial claims]
    F -->|Customer checks a price| G[Existing public catalogue API]
    G --> H[Verified per-SKU price and orderability]
    H --> I[Existing server-priced bag and checkout]
```

## Shopping safeguards

`growth-commerce.js` is enabled only by `NBD_PUBLICATION.mode=evergreen`. Initial rendering makes no Render request. A customer explicitly checks a price; card quick views and Divv recommendations count as shopping intent. Current public catalogue data enables buying only after validation. The cache is in-memory, deduplicated and bounded by one hour, with invalidation and generation fencing. A forced authoritative check precedes adding a product; a changed price requires review and another action. API failure, unavailable/retired products and malformed or late responses cannot enable purchasing. The existing server independently validates prices, variants, orderability and checkout ownership. No generated value authorizes payment.

The client cache is a maximum, not an update guarantee. A backend outage can prevent shopping while informative pages remain readable. Existing public API timeout behaviour is retained, with retry and WhatsApp available. Full production adoption of this alternative pricing presentation still needs owner approval; Phase 2B's static-commercial mode is separate and unchanged.

## Content and assets

Six supported customer guides, three real-category collections, About and Lookbook supplement the existing public landing pages and 20 genuine product pages. See `content.mjs`. Facts come from existing product records, kit/sizing markup, service copy and the approved booking policy. No adhesive-specific timing, solvent recipe, fixed wear/reuse count, shipping deadline or return policy is invented. Detailed artist-specific instructions remain owner-review items.

`assets.mjs` creates responsive WebP derivatives from genuine repository sources without cropping or upscaling. Photography, brand files, design cards and six licensed self-hosted font faces are co-deployed; runtime does not depend on the old feature preview. Asset filenames are content-derived. Static assets bypass the small product/legacy routing Worker. New guides use semantic HTML and a native mobile menu without loading the shopping application.

## Publication and retirement before any future production release

1. Content editor reviews the authoritative catalogue change and source photography; preserve published slug and SKU.
2. Export a complete validated snapshot, review the delta, regenerate and check all affected routes, metadata, sitemap and images.
3. Deploy the whole candidate atomically to the existing staging project, verify HTTP/browser checks and obtain production release approval separately.
4. A retirement must first disable server-side ordering, then promptly publish its tombstone and remove its discovery links/sitemap entry. Do not promise an unattended immediate update. Assign an operator and a response deadline before production rollout.
5. Roll back to the previous verified discovery artifact only after checking that its published identities do not revive a retired product. Existing cart/checkout remains authoritative. Never restore stale commercial HTML as part of an evergreen rollback.

There is no new event scheduler. Existing signed hints can notify an authorized operator in a future installation; no automatic content-publication claim is made here.

## Verification commands

```text
node --test test-*.js
node --test catalogue/test/*.test.mjs
node catalogue/phase3/verify-http.mjs
node catalogue/phase3/verify-browser.cjs
node catalogue/phase3/verify-discovery.mjs
node catalogue/phase3/shopping.cjs
node catalogue/phase3/verify-commercial.cjs
node catalogue/phase3/lab.mjs after
```

Use `PHASE3_URL` for hosted tests and `LAB_BASE` for measurements. The shopping acceptance script refuses production URLs, blocks transactional/AI/email writes and clears its own anonymous staging bags. Authentication and live AI-provider acceptance require separately approved isolated credentials; fixtures are not hosted acceptance. Performance results are lab measurements, not field INP or ranking evidence.

All previews have `noindex` in HTML and HTTP headers. Do not submit staging to search engines. Do not merge, change DNS or deploy production from this directory.

See [verified results](../PHASE3-RESULTS.md), [one consolidated owner review](OWNER-REVIEW.md), [future production checklist](PRODUCTION-CHECKLIST.md) and [machine-readable evidence](EVIDENCE.json).
