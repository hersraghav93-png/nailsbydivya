# Phase 2C operator, security and activation runbook

**Staging experiment only; no sustained scheduler is active.** Performance and free-capacity gates must be resolved before operational activation. No production merge, DNS change, catalogue edit, migration, authentication change or billing increase is authorized by this runbook.

## Isolation inventory

- Frontend/backend source branch: `seo/phase-2c-publication` in their existing repositories. Backend integration: `seo/phase-2c-staging`, fast-forwarded only to the existing staging deployment branch.
- Existing Pages project: `nailsbydivya-staging`; experimental branch alias `https://seo-phase2c-publication.nailsbydivya-staging.pages.dev`. Its main/canonical deployment is not changed.
- Isolated control Worker: `nbd-catalogue-phase2c-staging`, Workers Free. One new SQLite DO namespace; no production namespace/DNS/route. No cron. Compatibility date is 2026-12-02 UTC (3 December IST was still 2 December UTC when created).
- Only the existing staging Pages **preview** environment gains the `NBD_CONTROL` namespace binding. Existing production bindings, Firebase, environment variables and configuration are preserved. A comparison encountered API defaults/order differences; follow-up verified preview date/flags/env names and production configuration, rather than treating serialization equality as proof.
- Authoritative collector and dispatch repository targets are fixed in source. Caller cannot supply a backend URL, repository, branch, product payload or price.

## Credentials and security matrix

| Principal | Minimum privilege / storage | Current state / rotation |
| --- | --- | --- |
| Staging acceptance publisher | Ed25519 signing only: acquire/export/reconcile/event/activate/release on fixed staging coordinator | Seven-day private key encrypted with current Windows user's DPAPI and restricted Windows ACL, inside ignored project verification directory. Public key only in Worker. No account/provider authority. Replace public key to revoke; outstanding signatures last at most 60 seconds and nonces cannot replay. |
| Operator | Separate Ed25519 key: private status, withdrawal/resume, bounded observation | Same local protection; not available to publisher/CI. Withdrawal revokes outstanding leases using epoch. Replace public key to rotate/revoke. No production authority. |
| Backend hint sender | Random HMAC secret, only staging Render secret + control Worker secret | **Not provisioned.** Existing post-commit hints support exact staging endpoint. Provision through dashboards/secret stores, never chat, connectors' credential export or source. Rotate both endpoints together; pending events recover by reconciliation. |
| Automation dispatch app | Short-lived installation token if possible, limited to dedicated staging repository `Contents: write` for repository_dispatch; no workflows/admin/organization permission | **Not provisioned; repository not created.** Must verify GitHub's dispatch permission for selected app. Keep only in control Worker secret. Install solely on staging automation repo, protect default branch against this principal and enforce environment approval. Revoke app installation/token to stop dispatch. |
| Publisher Pages credential | Account-scoped Cloudflare Pages Write, existing staging account/project only where provider supports it; no DNS/Workers/account billing permission | **Not provisioned or copied.** Pages tokens are account-scoped rather than a demonstrated project-only boundary. If same account contains additional Pages projects, acknowledge residual scope and require protected environment/short-lived credentials or a separately approved isolation mechanism. A script branch check alone is not credential isolation. |
| Workflow source access | Read-only public checkout of exact reviewed frontend SHA; persist-credentials false | Inactive template pins official action SHAs and uses no caller ref/code/payload. No PR/pull_request_target trigger. |
| Customer / public reader | Sanitized read-only commercial status, no private metrics/history/errors | no-store + noindex; no credentials or unpublished records. Cannot mutate coordinator. Pages DO RPC exposes safe status and signed command only; private transitions tested inaccessible. |

The publisher role cannot withdraw/resume or change keys. A compromised Pages credential can still replace its allowed resources, so it is withheld until proper environment protection and scope review. Backend hints never confer deployment/operator privilege. Secrets may be installed only by the owner/authorized operator using protected provider interfaces. Never print signatures, private keys or provider credentials in evidence.

## Status and monitoring

Run `node catalogue/control/status-cli.mjs` from the frontend checkout with the protected local operator key. This is a read, not freshness renewal. It compares coordinator and hosted manifest; optional `CATALOGUE_JOURNAL_FILE` compares local journal. Exit 2 means warnings; exit 0 means none. Public `/commercial-status` exposes only eligibility, revision/artifact, epoch and timestamps; private failure reasons stay protected.

Warnings include: less than 15 minutes until expiry, less than five minutes until expiry, no reconciliation attempt in 35 minutes, repeated collection failures, pending hint beyond five minutes, dispatch failures, deployment-verification failures, missing/mismatched hosted manifest, journal mismatch and expired/withdrawn state. The remaining-time warning also respects an earlier promotion boundary. This is operator-visible monitoring and logs; **no unattended alert destination or delivery is claimed**. Existing customer mail systems are not used for operational alerts. Approve an existing non-customer notification destination before enabling delivery.

## Safe acceptance controls

Local requests use `control/client.mjs`: fixed staging audience, signed method/path/body hash, timestamp +/-60 seconds, random replay-protected nonce and role-specific key. HMAC backend hints have a five-minute signed window and bounded body. Invalid/replayed input cannot renew a catalogue.

- Publisher `/publish/reconcile`: full authoritative export; unchanged exact revision renews, changed revision blocks old commercial data and needs publisher dispatch.
- Publisher `/publish/event`: authenticated event-ID hint; complete duplicate is a no-op; failed attempt remains pending with a 30-second retry cooldown, so replaying a failed signed hint cannot create an immediate export loop. HMAC `/backend/hint` is 503 until explicitly configured.
- Operator `/ops/schedule`: exactly three five-minute acceptance checks, bounded end time; cannot start an unbounded keep-alive. Stop after test.
- Operator `/ops/recovery-observation`: exactly one future acceptance reconciliation after real expiry, maximum 65 minutes ahead. Not a sustained scheduler. Withdrawal/resume cancels it.
- Operator `/ops/withdraw` and `/ops/resume`: require the current expected epoch. Resume requires a subsequent fresh authoritative verification before commercial recovery.

## Emergency withdrawal and recovery

1. Read protected status; retain its revision/artifact/epoch and current hosted manifest.
2. Send signed operator `/ops/withdraw` with `expectedEpoch`. Verify public status ineligible; product page HTTP 200 informative, no Offer, no active purchase controls; feed 503; active sitemap product URLs retained. Existing bag/checkout continue server validation independently.
3. Revoke compromised signing/deployment credentials if appropriate. Disable dedicated workflow/app installation and alarms. Provider account quota/outage is not permission to restore offers from stale bytes.
4. Correct source/publication issue. Resume with current epoch, obtain a new authoritative export, verify matching revision/artifact and activate/renew through the normal fenced process. Verify all 20 pages/feed/retired routes and browser purchase guard. A reload/new eligible page is required for a previously latched expired browser.

## Publication failure and rollback

- Export timeout/malformed/empty response: record failure; never overwrite valid informative content. Last-good commercial data expires normally, or immediately fails if a newer change is known.
- Build/upload failure: stop after at most three operator attempts in 30 minutes; inspect source, candidate and quota. No infinite retry job. A failed changed-catalogue activation cannot renew old content.
- Alias switched but activation uncertain: compare immutable deployment manifest, alias and coordinator. Serve informative mode until the candidate is verified; never assume local journal means hosted success.
- Rollback: retain the previous immutable deployment and manifest. Restore its bytes to **staging only**, then independently export current source. If semantic data matches, validate old candidate route history and activate with the current fence/epoch; otherwise leave offers withdrawn and rebuild current data. Redeployment alone is not verification. Do not recycle retired routes or erase tombstones.
- Coordinator/storage outage: informative pages, suppressed offers/feed and static sitemap. Never serve a cached positive lease. Do not delete the namespace as a recovery shortcut; that loses route/fence history. Restore from provider-supported state procedure or reconstruct an explicitly verified closed state before enabling offers.

## Exact owner activation checklist (not yet executable as production approval)

1. Review `PHASE2C-ADR.md` and capacity conflict. Resolve latency and schedule-policy gates first; no default approval is assumed from this implementation.
2. If selected, create **one dedicated staging automation repository** at `hersraghav93-png/nailsbydivya-staging-publication`, using standard public runners only. Protect its default branch, restrict workflow modification to reviewed maintainers, and create protected `catalogue-staging` environment with required reviewer and trusted default-branch deployment restriction.
3. Owner installs the inactive `catalogue/workflows/phase2c-automation.yml` there on its default branch, pinned to the reviewed source SHA. Set actor-ID allowlist, exact account ID and reviewed SHA variables. Keep `STAGING_PUBLICATION_APPROVED` and `CONTROL_EXPERIMENT_APPROVED` false until gates pass. Do not install the legacy Phase 2B five-minute template.
4. Provision separate publisher signing key, backend HMAC, app dispatch and scoped Pages credential through protected stores. Set expiry and rotation calendar; do not reuse operator key. Verify repository-only app scope and residual account-wide Pages scope before granting access.
5. Add an independently approved sustainable reconciliation trigger and failure alert destination. Current template has no schedule. GitHub best-effort scheduling cannot be called a five-minute SLA.
6. Prove actual authenticated backend hint -> coordinator -> dispatch -> protected job -> new candidate -> activation, three no-change cycles, missed-event reconciliation, outage, real expiry, automatic recovery, withdrawal and safe rollback. Current partial acceptance is not this end-to-end proof.
7. Collect account-level usage for **48–72 elapsed hours** across ordinary and failure operation. Check shared Render/Neon quotas and preview retention. Only then request operational acceptance and a separate production/DNS review.

## Production/DNS checklist (preparation only)

No DNS inventory/migration was applied. Preserve GitHub Pages and existing Render production. Before any future Worker-domain migration: inventory A/AAAA/CNAME, MX, SPF/DKIM/DMARC, email forwarding, verification TXT/CAA, nameservers, TLS and redirect/canonical rules; verify email requirements with owner; capture reversible records/TTLs. Select durable assets and exact production-only bindings, review crawler/WAF policy without trusting user-agent alone, keep search discovery separate from training permissions, and test immutable noindex previews. Migration, merchant submission and production activation require separate approval.
