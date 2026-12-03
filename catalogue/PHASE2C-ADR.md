# Phase 2C — publication control experiment

Date: 3 December 2026 (IST). Status: staging-only evidence; **not approved for operational rollout**. Read this alongside `PHASE2C-RESULTS.md`, `PHASE2C-CAPACITY.md` and `PHASE2C-RUNBOOK.md`. Phase 2B's validated static documents, immutable slugs and authoritative checkout remain the foundation.

## Decision and rejected adoption

Phase 2B's publisher rebuilt and uploaded twice on every run, even for unchanged public content. Source inspection confirmed there was no semantic no-change exit. That would produce 8,640 reconciliations and potentially 17,280 uploads in 30 days.

We implemented an isolated SQLite Durable Object publication-control prototype. It separates immutable content/artifact identity from independently verified commercial freshness. A successful unchanged export renews only the exact active content revision; no generation or Pages upload occurs. Changed content passes generation, candidate validation and activation. This resolves unnecessary uploads in the experiment.

Before reporting an unchanged publisher run as successful, the CLI compares the hosted manifest with the coordinator's exact revision/artifact and restores the local journal from that manifest. A wrong alias/artifact is an error, not a successful no-change publication. This is one small manifest read per publisher run, not a storefront rebuild or a new public-page backend dependency.

**Do not adopt its per-request control lookup for production.** Both hosted HTTP and direct Pages-to-DO binding variants materially regressed Phase 2B's 13.15 ms median. The direct-binding median was approximately 139 ms. `CATALOGUE_CONTROL_EXPERIMENT=true` is required to build that delivery path. The ordinary static build remains the default. This is a measured rejection, not an optimization declared successful because it functions.

Continuous five-minute authoritative exports also conflict with the available free compute budget. Sustained automation is deliberately inactive. A bounded three-cycle alarm and one-shot recovery alarm are acceptance experiments, not a production scheduler or keep-alive.

## Data flow

```mermaid
flowchart LR
  Admin[Existing staging admin transaction] --> Hint[Signed post-commit hint: no product payload]
  Hint -. credentials not provisioned .-> Control[Staging SQLite coordinator]
  Alarm[Bounded acceptance alarm] --> Control
  Control --> Export[Existing staging authoritative public export]
  Export --> Validate[Complete validated snapshot + semantic hash]
  Validate -->|same revision| Fresh[Renew exact active revision; zero uploads]
  Validate -->|changed revision| Block[Immediately block old commercial eligibility]
  Block -. protected publisher not activated .-> Build[Deterministic static build]
  Build --> Candidate[One complete Pages preview upload]
  Candidate --> Verify[Verify informative candidate then re-export source]
  Verify --> Activate[Activate matching revision + artifact + route registry]
  Activate --> Pages[Static documents; experimental control lookup]
  Pages --> App[Existing sizing / bag / checkout / Divv]
  App --> Live[Render remains authoritative for commerce]
```

## Consistency rules

- Revision hashes the public semantic catalogue and an explicit promotion boundary when present. It excludes export time and bookkeeping `modifiedAt`. Artifact identity additionally binds templates, route registry, origin and control configuration. HTML, metadata, Product/Breadcrumb JSON-LD and public feed use the same snapshot.
- SQLite transactions serialize state changes. Five-minute fenced leases, monotonically increasing fences, signed nonces and source timestamp checks reject concurrent writers, replay and out-of-order exports. A completed event is idempotent; failed events remain pending for recovery. Events trigger a fresh complete export, never trusted price payloads.
- Seeing revision B immediately makes A commercially ineligible. Failed B publication cannot extend A. A successful verification of B cannot renew A; a template/artifact mismatch also fails closed. Activation verifies the immutable candidate manifest and recollects the authoritative export.
- Emergency withdrawal increments an epoch, cancels alarms/leases and suppresses all commercial eligibility. Resume increments it again and requires a new export; it is not a renewal. Old browser epochs, delayed jobs and old signatures cannot restore eligibility.
- The one-hour deadline is measured from backend verification, not deployment time. An explicit earlier commercial boundary caps it. No positive freshness cache is used. Missing, expired, malformed, stale or inaccessible control state serves pre-generated informative HTML, no Offer, no purchase controls and feed 503. Browser expiry is latched; optional pre-purchase checks also reject old epochs or malformed timestamps.
- A future timed promotion must supply its earliest eligibility boundary through the authoritative export. Current catalogue has no exported future boundary; this code supports an explicit boundary but does **not** claim that future promotion scheduling is integrated. Adding a scheduled promotion requires that integration and its acceptance test before launch.
- Rollback cannot renew old bytes. It must match a new complete authoritative export and retain all known immutable routes/tombstones. If the old artefact no longer matches current prices, use informative mode until current data can be rebuilt.

## Atomicity and uncertainty

One full Pages upload publishes a complete artifact. Candidate HTML is commercially disabled until the coordinator activates it. This avoids Phase 2B's second upload. It is not a distributed atomic transaction: an alias may switch before activation or verification fails. The safe result is informative pages without offers. Operator recovery compares the hosted manifest, control state and journal; it never blindly restores older commercial data. The coordinator is the authority for freshness; local/Git journals are evidence, not independent permission to sell.

The manual connector-driven candidate uploads used for acceptance are not proof that unattended changed-catalogue publication works. The dependency-injected publisher covers those transitions with fixtures; live deployment credentials are still unprovisioned.

## Alternatives

| Option | Assessment |
| --- | --- |
| Existing full rebuild twice every five minutes | Keeps simple static delivery but unnecessary uploads and provider wakeups. Retained in history, not recommended as sustained automation. |
| SQLite Durable Object | Free-plan availability confirmed by owner; strong coordination/revocation and tiny state. Chosen to test correctness. Per-page network lookup rejected after measured latency. |
| Workers KV positive freshness | Eventual consistency can serve stale positive leases or ignore withdrawal. Rejected as authority for strict emergency/revision invariants. |
| Cached positive DO response | Could improve median but permits stale offers after known changes/withdrawal. Rejected rather than quietly weakening invariants. |
| Dedicated staging automation repository | Best workflow isolation without editing application production main. Prepared inactive template; requires protected default branch/environment and scoped credentials. No repository was created to evade missing workflow permission. |
| Cloudflare scheduler calling Render every five minutes | Securely scoping it would not solve Render/Neon free capacity. Only bounded acceptance alarms enabled. |
| Install workflow on current production main | Explicit approval required; not done. |

Next architectural review should compare a deployment-integrated, edge-local commercial lease/withdrawal primitive with a static short-lease publication alternative. It must prove immediate revocation, exact revision binding, comparable static latency and a sustainable event/reconciliation budget. Do not present either unimplemented alternative as the solution.

## Sitemap and discovery correction

Commercial expiry is not product unpublication. All 20 genuinely published canonical informative product pages remain HTTP 200 and remain in the sitemap, with unchanged content lastmod. Product markup without Offer, photographs, descriptions, breadcrumbs and internal links remain available. The public commercial feed is unavailable while expired. Archived/retired/unknown/private URLs stay excluded, with existing 410/404 behavior. All previews and control endpoints retain noindex; crawler-visible content remains equivalent. No discovery/training permission changes or unsupported AI markup were added.

## Asset origin audit and Phase 3A

`evidence/phase2c-assets.json` inventories 20 active photographs, 15 genuine design illustrations and two bundled brand derivatives: all 37 hosted bodies matched local SHA-256. The build also retrieves the existing public staging Firebase configuration from that older preview and checks its staging project marker; replace that build-time dependency with an explicitly managed staging configuration during the asset/origin work. No production authentication configuration was copied or changed. Fonts remain the existing Google Fonts Cormorant Garamond/Manrope stylesheet. Most `/assets/` requests still use the old `feature-divv-shopping` preview origin. This remains an operational dependency, not a durable production strategy. Cloudflare can retire old preview deployments; their names are not asset retention guarantees.

Recommend co-deploying an allowlisted, content-addressed collection of genuine assets with each publication, retaining referenced hashes across rollback. Validate MIME/signature, dimensions and hash before publish; missing images/HTML fallbacks must fail asset verification. The audit found several `.png` names whose actual bytes are JPEG: preserve existing files now and normalize derived filenames/MIME in a separately reviewed asset pipeline. No production asset migration or image replacement occurred.

Phase 3A: generate quality-reviewed responsive derivatives and accurate srcset/sizes; prioritize only the visible hero/product image; defer below-fold imagery; test local/subset font delivery with equivalent typography; verify LCP and artwork visibility at all seven widths. Preserve original photographs. Merchant availability/shipping/returns and externally validated rich-result eligibility remain separate Phase 3 approvals.

## References

[DO pricing/SQLite Free](https://developers.cloudflare.com/durable-objects/platform/pricing/), [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [Pages retention](https://developers.cloudflare.com/pages/platform/limits/). Provider facts, account evidence and estimates are separated in the capacity document. Existing Phase 1/2A/2B search guidance and crawler policies are preserved; no ranking/indexing/citation guarantee is made.
