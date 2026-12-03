# Proposed Cloudflare cutover — read-only preparation

**Authorized pending-zone preparation is now complete:** [CUTOVER-PACKAGE.md](CUTOVER-PACKAGE.md) has the exact final change set. The Free zone is pending with `collins.ns.cloudflare.com` / `randy.ns.cloudflare.com`; `nailsbydivya-production.pages.dev` is allocated but empty. All 17 DNS records were recreated and verified while live Namecheap/GitHub routing remained intact. The historical inventory below remains preserved for rollback; no live delegation/mail change occurred.

**4 December reconciliation:** [FINAL-ACCEPTANCE.md](FINAL-ACCEPTANCE.md) records the complete expanded Namecheap inventory: ten host rows, locked verification TXT, DNSSEC off, no forwarding aliases/catch-all or domain redirects. Preserve verified outbound `rsend.auth` and `send.auth` CNAMEs and `resend._domainkey.auth` TXT for Resend. The raw inventory remains private/ignored. The earlier public-only table below is historical; no zone or replacement values have yet been provisioned.

**No zone, production Pages project, DNS/mail record, nameserver or TLS setting was created or changed.** Only the existing staging Pages project was used. Keep the current GitHub Pages deployment and publishing settings available.

## Observed public DNS

Public DoH observation: 3 December 2026, 12:30 UTC. Raw evidence is local and ignored: `.cleanup-verification/release/dns-public.json`. Public DNS is not a complete zone export.

| Owner/type | Current observed value | Proposed action after approval |
| --- | --- | --- |
| Registrar NS | `dns1.registrar-servers.com`, `dns2.registrar-servers.com` (TTL 1800) | Replace only with the two actually assigned Cloudflare nameservers after the full mail/zone plan is approved. Registrar remains Namecheap. |
| `@` A | `185.199.108.153`, `.109.153`, `.110.153`, `.111.153` (TTL about 1800) | Replace web routing with the Pages-created flattened apex CNAME to the approved production project's actual `pages.dev` name. Do not leave conflicting A records. |
| `@` AAAA | No answer observed | Do not invent an origin IPv6 record. Reconcile a complete zone export before cutover. |
| `www` CNAME | `hersraghav93-png.github.io` | After registering both custom domains in Pages, point to the actual production Pages hostname; Worker permanently redirects www to canonical apex. |
| `staging` CNAME | `nailsbydivya-staging.pages.dev` | Preserve, with existing noindex. |
| `@` MX | priority 10: `eforward1`, `eforward2`, `eforward3`; priority 15: `eforward4`; priority 20: `eforward5` — all under `registrar-servers.com` | **Do not simply copy and assume forwarding remains active.** Resolve forwarding provider dependency first. Replace only with actual approved provider-issued MX values and verified destination mappings. |
| `@` SPF TXT | `v=spf1 include:spf.efwd.registrar-servers.com ~all` | Preserve until the approved mail migration. Maintain one valid SPF record, combining only genuinely required senders; use the new provider's actual instructions. |
| `@` verification TXT | Existing Google site-verification record | Copy exact current value from the private inventory. No token is repeated here. |
| `_dmarc` TXT | `v=DMARC1; p=none;` | Preserve; do not silently change policy. |
| DKIM | Queried known selectors had no answers | Unknown selectors cannot be enumerated by public DNS. Obtain all from Advanced DNS and existing mail providers; preserve them. |
| CAA | No answer observed | Confirm complete zone state and certificate compatibility before adding restrictions. |
| DS/DNSSEC | No DS answer observed | Registrar DNSSEC UI is not verified. Confirm before delegation; do not leave a stale DS record. Enable a new DS only through a separately reviewed procedure. |
| Other subdomains/redirects | Not enumerable from these public queries | Export and preserve all unrelated records, URL redirects and service verifications. |

## Required owner inventory and permissions

An owner-controlled export/screenshare of Namecheap **Advanced DNS, Nameservers, DNSSEC and Email Forwarding** is required. Keep destination addresses, verification material and private configuration out of the public repository. Confirm current HTTPS/www behaviour and forwarding delivery with authorized test destinations. Public DNS alone cannot prove those settings or mail delivery.

Cloudflare apex Pages custom domains require a zone and Cloudflare nameservers. A future Free production Pages project (proposed name `nailsbydivya-production`, **not allocated**) avoids changing the existing staging project's canonical deployment. The owner must authorize project/zone creation and domain binding. A successful pre-cutover preview is not proof that apex TLS has been issued.

Namecheap documents free forwarding as dependent on its supported DNS service. Cloudflare Email Routing is a potential free replacement, subject to owner approval, destination verification and a tested transition. Its assigned MX/SPF values and the zone's assigned nameservers are not available before authorized provisioning. This document deliberately does not fabricate an executable final mail change set. Mail continuity/propagation must be checked before scheduling the switch; a zero-gap transition has not been demonstrated.

## Cutover and rollback

1. Approve and privately record the complete old zone, forwarding map, exact replacement records and TTLs. Do not lower live TTLs yet.
2. After explicit authorization, create the Free zone/project, register apex and www custom domains, recreate unrelated records, and configure/test approved mail destinations. Confirm DNSSEC, CAA and TLS. Do not enable billing upgrades.
3. Delegate only the reviewed nameservers and verify authoritative DNS, both old/new resolver paths, apex TLS, www redirect, production robots/canonicals and mail. During propagation some visitors may still reach GitHub Pages. The compatible backend must serve both.
4. If web rollback is needed, keep the working Cloudflare delegation and mail configuration intact; restore only apex's four old GitHub A records and `www`'s GitHub CNAME (DNS-only as needed), removing conflicting web CNAMEs. Keep GitHub Pages' existing custom domain/TLS/source intact. Do not blindly reverse nameservers and break migrated mail. A full delegation reversal requires a separate complete mail-aware plan.

Sources: [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [Namecheap free forwarding](https://www.namecheap.com/support/knowledgebase/article.aspx/308/2214/how-to-set-up-free-email-forwarding/), [Cloudflare Email Routing](https://developers.cloudflare.com/email-service/get-started/route-emails/).
