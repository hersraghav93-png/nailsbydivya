# Phase 2C capacity and cost gate

As of 3 December 2026 IST. **NO-GO for sustained five-minute polling at ₹0 additional recurring cost.** No billing limits were increased. No paid subscription was enabled. Short acceptance trials are not long-term sustainability evidence.

## Evidence classification

| Resource | Current official documentation | Account evidence / limits of visibility |
| --- | --- | --- |
| Workers Free | 100,000 requests/day; 10 ms CPU/request; 128 MB memory. Pages Functions consume Workers resources. | Owner explicitly confirmed Workers Free. Billing endpoint denied current connector; not independently verified through subscription API. CPU distribution/traffic headroom still needs account monitoring. |
| SQLite Durable Objects Free | 100,000 requests/day; 13,000 GB-s/day; 5 million rows read/day; 100,000 rows written/day; 5 GB total storage. Quota exhaustion errors rather than paid overage on Free. | One isolated staging namespace, one logical coordinator; bounded 100-entry history/nonces and 200-entry event journal. No production namespace. SQL JSON row updates write one bounded state row; exact provider billing includes platform activity and must be observed. |
| Pages Free | 500 Git builds/month, one concurrent build; 20,000 files; retention 30 days except latest 100 and current production. | Existing direct-upload staging project reused. These are direct uploads, not Git builds. No documented unlimited direct-upload allowance is assumed. 89 existing project deployments at the observed list query; no retention cleanup performed. |
| GitHub Actions | Standard public-repository runners free. Artifact/cache storage separate; schedule may be delayed/dropped and only default branch runs schedules; public inactive schedules may stop after 60 days. | Frontend public. Existing OAuth lacks workflow-upload scope. Dedicated automation repo not created. No verified account storage/billing headroom; no large artifacts scheduled. |
| Render Free | 750 instance-hours per workspace per month; idle spin-down after 15 minutes. | Production and staging services both Free in the same workspace. Instance-count metric query returned no samples: **not proof of zero usage or spare hours**. No sustained polling activated. |
| Neon Free | 100 CU-hours/project/month, 0.5 GB storage/project, 5 GB public transfer. Free autosuspend policy applies. | Organization API returned Free. Staging endpoint min/max 0.25 CU; API initially idle. Observed month-to-date project counters: compute 1,110 seconds, active 4,392 seconds, transfer 1,275,888 bytes. Counter interpretation and shared project/endpoints must be checked in billing UI before activation; these do not establish month-end headroom. |

## Monthly scenarios (30 days; estimates, not measured invoices)

Five-minute reconciliation: 288 exports/day = 8,640/month. Unchanged content creates **zero** uploads with the prototype. One changed catalogue/day creates approximately 30 uploads/month; ten/day approximately 300. Each completed changed publication normally requires export at reconciliation, publisher preparation and activation: allow up to two extra exports/change. Duplicate events coalesce; burst edits can still trigger additional failed candidates, so these are planning estimates, not hard maxima.

| Scenario | Exports / month, approximate | Uploads / month | Failure implication |
| --- | --- | --- | --- |
| No change, five-minute polling | 8,640 | 0 | Keeps application/database warm; capacity conflict below. |
| One change/day | 8,700 | 30 | Same continuous baseline plus build/activation overhead. |
| Ten changes/day | 9,240 | 300 | More export/build CPU; direct-upload capacity and retention need observation. |
| Burst 100 edits | Baseline + up to 300 before coalescing | Up to 100 before coalescing | Single writer/fences prevent overlapping activation; pending hints retry; enforce operator retry budget. |
| Backend unavailable | At most scheduled attempts; no successful renewal | 0 successful replacements | Retain useful HTML; commercial expiry at one hour. Never replace with empty export. Bounded acceptance scheduler stops. |
| Build/deploy failure | Initial + activation exports only when reached | One attempted candidate/job | Old known-changed content is commercially blocked. No endless upload loop. Operator stop after three failed attempts in 30 minutes. |

At 0.25 CU continuously active, **0.25 × 720 = 180 CU-hours/month**, exceeding Neon's documented 100 CU-hours for a free project even before normal traffic. Five-minute exports are close to/inside autosuspend timing and cannot safely be assumed to permit sleeping. Continuously awake staging also uses 720 Render hours (744 in a 31-day month), leaving only 30 (or six) of the shared 750 hours for production. Existing production traffic can consume that remaining pool. Thus zero-cost sustainability of the proposed cadence is rejected; total production load has not been modeled as zero.

Potential alternative for review: event-led publication with a 30-minute fallback. With 15 awake minutes/30-minute Render cycle, staging baseline is roughly 360 hours/month; with five active database minutes/cycle at 0.25 CU, database baseline is roughly 30 CU-hours/month, plus wake latency, edits, concurrent traffic and retries. These assumptions need a 48–72-hour trial and quota headroom. A missed event could delay publication beyond the five-minute target; **this alternative is not activated or silently substituted for the approved policy**. One-hour hard expiry remains unchanged.

At a modeled 10,000 commercial page/status requests/day, the prototype uses approximately 10,000 DO reads plus command/alarm sessions. This fits documented request limits before other workloads, but its measured latency fails the architecture gate. Assuming 150 ms active time at 128 MB gives about 188 GB-s/day, below 13,000; this is a conservative traffic example, not measured duration billing. At 100,000 reads/day quota is consumed with no headroom. No cache is used to conceal stale positive leases. Full-state writes/event bounds and actual CPU/storage billing need observed account metrics.

**Count asset requests as well as DO reads.** A fresh 390px hosted product load actually produced 14 same-origin responses (HTML, three CSS files, six JavaScript files and image/icon responses). All currently traverse the advanced-mode Worker, so an illustrative 1,000 first product loads/day is about 14,000 Workers requests/day, while 10,000 is about 140,000 and exceeds the 100,000 Free request allowance even though DO reads alone fit. Browser cache reuse changes this ratio; it is an observed cold-page example, not a traffic forecast. Keep static assets out of metered application routing in a future reviewed asset deployment. If the Pages/Workers request quota itself exhausts, the informative fallback cannot execute either; the tested coordinator-outage fallback assumes the Pages runtime remains available. Do not claim guaranteed HTTP 200 under account quota exhaustion.

Changed-job runner estimate: 1–3 minutes × 30 or 300 jobs = 30–90 or 300–900 minutes/month. Public standard runners can be free, but storage and queue delays remain separate. Keep only small redacted journals/results for one day, not full image libraries/browser traces per reconciliation. Proposed artifact <1 MB/job gives roughly 10 MB/day at ten changes; account artifact allowance is **unverified**. Catalogue snapshots/build output stay ignored locally; no repeated generated catalogue commits. Candidate retention follows existing provider retention; preserve selected rollback artifacts by an explicitly bounded operator process, not unbounded Git growth.

## Activation gates

1. Resolve the direct freshness-lookup latency regression while retaining strict revision and withdrawal semantics.
2. Approve an event/reconciliation design that meets the five-minute target and hard expiry under a demonstrated free budget, or explicitly revisit conflicting requirements. Do not increase billing silently.
3. Obtain actual shared Render usage, Neon billing counters, Workers/DO CPU+duration+rows and GitHub storage headroom. Record normal and failure/retry overhead during at least 48–72 hours.
4. Confirm direct-upload limits with account/provider evidence for the selected change rate. No claim of unlimited uploads.

Official sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Pages limits/retention](https://developers.cloudflare.com/pages/platform/limits/), [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [Render Free](https://render.com/docs/free), [Neon plans](https://neon.com/docs/introduction/plans). Account-specific observations are not promises that these allowances remain unused.
