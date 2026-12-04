> **4 December production update:** Cutover is authorized and executed. See [LIVE-RESULTS.md](LIVE-RESULTS.md) and [LIVE-EVIDENCE.json](LIVE-EVIDENCE.json) for actual deployments, acceptance and outstanding Search Console/Bing submissions. The preparation record below is retained for history.

# Prepared cutover package — 4 December 2026 IST

**Final master decisions:** Divv's pre-existing provider failure and the absence of a backup operator are explicitly accepted, not pending approval. Make no further provider calls. Hosted authentication is now accepted using owner-assisted Customer A checks and direct replacement-B checks; two distinct verified staging identities were independently corroborated. The original B discrepancy and authorized replacement are documented below. Final content confirmation and production cutover authorization have not been granted.

**Preparation completed; live cutover not executed.** Runtime remains frontend `2ccf379b6211b52351421749dbf33479c00a04ca` and backend candidate `717e3fd395654e598b44260bf0908f1c661dabd1`. All 36 pages and evergreen commercial verification are unchanged. No comprehensive suites were repeated.

Review the [complete working preview](https://release-seo-candidate.nailsbydivya-staging.pages.dev/) for final content accuracy. The protected production-configuration preview remains separate; never publish its noindex headers as the live artifact.

## Actual Cloudflare resources

| Resource | Independently read back |
| --- | --- |
| Existing account | `ed04101f3036b1f36eaec03face01b89` |
| DNS zone | `nailsbydivya.store`, ID `18ae09877ebe8bf744bce56f27d69605` |
| Plan/status | **Free Website / pending**; not authoritative |
| Assigned nameservers | **`collins.ns.cloudflare.com`**, **`randy.ns.cloudflare.com`** |
| Production Pages project | `nailsbydivya-production`, ID `c783a0d7-d194-4ee7-9faa-0ffbc4db7f58` |
| Actual Pages hostname | **`nailsbydivya-production.pages.dev`** |
| Deployment state | Empty; no canonical deployment, no Git source/automatic deployment, no custom domain bound |
| Prepared DNS | **17/17 records match** the verified inventory, including MX priorities and TXT contents; all records DNS-only |

All three Resend authentication records were compared exactly and preserved. No Email Routing, alias, catch-all, scheduler, paid plan, billing increase or other resource was created. Public DNS still delegates to Namecheap and retains GitHub's four A records. No live mail setting changed. Raw inventory stays in ignored private files.

## Exact final DNS changes — require separate authorization

The pending zone currently mirrors Namecheap. At authorized cutover:

| Location | Before | Approved candidate change |
| --- | --- | --- |
| Namecheap registrar nameservers | `dns1.registrar-servers.com`, `dns2.registrar-servers.com` | Replace with **`collins.ns.cloudflare.com`, `randy.ns.cloudflare.com`** only after the prepared-zone and application gates pass. Registrar remains Namecheap. |
| Cloudflare `@` | Four DNS-only A records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` | Remove those four conflicting web records; bind the Pages apex custom domain and use **CNAME `@` → `nailsbydivya-production.pages.dev`**, flattened/proxied, TTL Auto. |
| Cloudflare `www` | DNS-only CNAME → `hersraghav93-png.github.io` | Bind www to Pages; CNAME → **`nailsbydivya-production.pages.dev`**, proxied, TTL Auto. Existing candidate router provides permanent www→apex redirect. |
| Cloudflare `staging` | CNAME → `nailsbydivya-staging.pages.dev` | **No change**, DNS-only; previews remain noindex. |
| Cloudflare `rsend.auth` | CNAME → `rsend-apne1.forge.rmta.net` | **No change; DNS-only.** |
| Cloudflare `send.auth` | CNAME → `send.forge.rmta.net` | **No change; DNS-only.** |
| Cloudflare `resend._domainkey.auth` | Verified Resend DKIM TXT | **No change**; exact original key already copied and compared privately. |
| Cloudflare `_dmarc` | TXT `v=DMARC1; p=none;` | **No change.** |
| Cloudflare apex Google verification | Original TXT | **No change**; exact original value already copied and compared privately. |
| Cloudflare apex SPF | TXT `v=spf1 include:spf.efwd.registrar-servers.com ~all` | **No change** in this release. Resend's auth-subdomain records remain separate. |
| Cloudflare apex MX | 10: `eforward1`, `eforward2`, `eforward3`; 15: `eforward4`; 20: `eforward5`, all `.registrar-servers.com` | **No change**; no new inbound service activated. Existing Namecheap forwarding is not guaranteed after delegation, but no aliases/catch-all exist to migrate. No inbound delivery claim is made. |
| DNSSEC/DS | Registrar DNSSEC off; no DS observed | Leave unchanged during cutover. No new DS/CAA/email policy introduced. |

Cloudflare domain binding must precede relying on the web CNAME. Do not manually guess certificate readiness. Do not alter unrelated records or proxy Resend CNAMEs. Old/new resolvers may route differently during propagation; mail continuity and TLS must be checked rather than promised.

## Actual hosted authentication acceptance — completed with stated evidence limits

Customer A's delivery, sign-in, restoration, guest-to-authenticated bag behaviour, logout, switching and empty history were reported by the owner through the manual regular-Chrome workflow. These remain **owner-assisted**, not independently automated claims.

The originally designated Customer B was not present in the confirmed staging database despite its reported UI result. With explicit owner authorization, B was replaced by a fresh staging-only alias of the connected **Primary** mailbox, suffix **+nbdlaunchb20261204**. The full address remains in the private test correspondence, not committed here. A pre-test query confirmed no existing customer record for that alias.

The replacement email was received in the authorized mailbox and its one-time link privately consumed on the exact hosted candidate. Direct checks confirmed the real staging server identity, correct staging API/Firebase project and clean URL, restoration after reload and in a new tab, empty initial bag/history, an owned Milky Almond Cloud bag persisting after reload, and rejection of access to A's actual cart with **404 CART_NOT_FOUND**. Explicit logout confirmation signed out both tabs; subsequent order-history access returned **401 AUTH_REQUIRED**, the guest bag was empty, and reload remained signed out. No application change was needed. The initial browser harness omitted the existing logout confirmation; that harness issue was corrected. A second necessary authentication email restored the reset test browser for the remaining logout checks.

Final read-only corroboration at **2026-12-03T20:20:46.230Z** (4 December IST), on the same endpoint/branch/database used by the hosted staging API: **two verified users, two distinct customer IDs, two distinct Firebase IDs, zero test orders and zero remaining owned bag items**. No alias normalization or identity protection change was made. No unrelated mail, owner/customer account or production identity was accessed. No raw link, token or private mailbox content was printed or committed. Google rejected the controlled Google login; no restriction was bypassed, and that browser was closed. The authorized Primary connector supplied only relevant replacement-B emails. Temporary private link handoff material was encrypted and released; it is not application code.

The combined owner-assisted and direct checks complete the release acceptance gate. Actual foreign live order contents were not created; history checks covered empty authenticated lists and unauthenticated denial, supplemented by the previously passed disposable order-ownership suites. No comprehensive suite was rerun.

## Single authorized Divv retest

Before the retest, Google's public Cloud status page reported no broad severe incident; AI Studio's status page did not expose usable incident details to the available HTTP reader. This does not establish per-model/key availability. The one additional ordinary production consultation again returned **503 on its first turn**, in **29,160ms**, including application wake-up/interaction time. No manual retry or follow-up provider call was made in this retest.

User message retention and retry visibility passed; the actual failure screenshot also shows **Consult Divya on WhatsApp**. A separate candidate UI failure test intercepted503 locally: send + retry made two intercepted requests, preserved exactly one original user message, and exposed the verified business WhatsApp URL. It made no provider requests and supplied no fake successful answer. No WhatsApp message was sent. Conversation logging may have occurred for the real production consultation. No successful response, recommendation, context or navigation acceptance is claimed. Previous production logs established upstream Gemini503 and the candidate request/history integration is unchanged apart from diagnostic logging. The existing failure therefore predates the candidate; a new global outage or exact provider-internal cause has not been proven.

**Owner decision: accepted.** Existing external-provider unavailability is a known release limitation. Preserve retry/WhatsApp fallback and the supported guides; do not make more provider calls during launch. Live AI acceptance has not passed. No keys, model, regional restrictions, provider configuration or services were changed.

## Execution sequence after final authorization

1. Record the completed mixed owner-assisted/direct hosted acceptance above. Obtain supported-content confirmation and one final cutover authorization. Divv unavailability and the unassigned backup are already accepted limitations; do not ask again.
2. Record then-current main/runtime SHAs and preserve GitHub Pages/custom domain/TLS. Release only the reviewed minimal backend candidate to the existing Render service after explicit approval; preserve env/Firebase/database. No migration or seed.
3. Verify `/api/products/publication`, then run `review-catalogue.mjs --target production`, `phase3/build.mjs --target production`, `release/verify-artifact.mjs --target production` and `phase3/pack.mjs --target production`. See RUNBOOK.md for exact commands. This must be a fresh atomic production export; stop for a changed discovery revision or incomplete data. Do not promote staging output.
4. Publish the reviewed production artifact to the now-existing `nailsbydivya-production` project, then bind apex/www and apply only the separately authorized DNS changes above. No automatic source deployment or paid plan is needed.
5. Delegate the actual assigned nameservers only after approved zone preparation, TLS/domain prerequisites and mail preservation checks. Keep GitHub available during propagation. Verify the live canonical domain, public/private indexability, all canonical routes, shopping/account/service entry points and authorized synthetic auth email delivery. Do not create real transactions.
6. After live verification, use owner-authorized Search Console/Bing access to submit **`https://nailsbydivya.store/sitemap.xml`**, inspect representative home/service/product/collection/guide URLs and record search/conversion baselines. Never submit previews; no Merchant feed submission or ranking guarantee.

**Web-only rollback:** retain Cloudflare delegation and all mail/TXT records; restore the four old apex GitHub A records and `www`→GitHub CNAME (DNS-only), remove conflicting Pages web CNAME, and verify old storefront/TLS. **Delegation/mail rollback:** independently restore the saved complete Namecheap zone and original registrar nameservers; account for cached NS/MX. Do not blindly combine the two or restore retired/private content. Backend rollback uses the last-good recorded Render deployment; no database rollback is needed.

## Remaining consolidated decision

**READY FOR FINAL CUTOVER AUTHORIZATION.** Confirm the supported 36-page preview content and authorize the exact backend/frontend release and staged DNS transition above. Divv's existing limitation, no backup, manual 24-hour/15-minute targets and immediate server disablement are already accepted. No further provider calls, repeated broad tests, new infrastructure or development phase are needed. Production synthetic authentication is not included by the staging authorization; if a real post-cutover login smoke is requested, obtain explicit approval for one separate fresh production-only Primary alias and email, without orders or payments. Search Console/Bing access gaps will be reported after live verification and will not postpone a safe website launch.
