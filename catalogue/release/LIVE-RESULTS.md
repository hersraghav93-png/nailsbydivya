# Production release — 4 December 2026 IST

**LIVE:** https://nailsbydivya.store/ — the approved 36-page SEO/GEO/AEO website. Search Console/Bing submissions remain outstanding because their authorized accounts are unavailable to the current tools. No indexing, ranking or AI-citation result is claimed.

## Actual deployments

- Frontend artifact source: `dcf3961b42c065fc985a6e88b97464fa2d8648fd`; application runtime: `2ccf379b6211b52351421749dbf33479c00a04ca`.
- Existing production Pages project: `nailsbydivya-production`; deployment `0630d2e9-a43a-4e47-ac79-028862c8a049`. Both apex/www domains are active.
- Backend: `717e3fd395654e598b44260bf0908f1c661dabd1`; Render deployment `dep-dc8vjtuc6qcc73a6o190`, independently read back live.
- A fresh atomic production export matched approved discovery revision `c4698201d2a57de82dbd2e3d0095cb5e2876332f47cb97c5565424003b8eeaa4`. Upload manifest SHA-256: `403a0875ee0ea564f31e7a515827c2714911daa696076f72ad526a547145823f`.
- Default staging noindex fix: `585522225ddf3f96d77d4928ee4ca9d779737979`; deployment `d8dcb191-d1c0-441d-adf7-474dd523a1b2`. Only two `_headers` lines changed; its application source was preserved.

## Actual acceptance

- All 36 public canonical URLs passed initial-HTML, H1, metadata, sitemap and indexability checks. All 20 product identities, six guides and three collections are present. Product HTML contains no unverified price/Offer or enabled purchase control. Googlebot, Bingbot and OAI-SearchBot received equivalent product HTML.
- All 20 live product prices matched their API responses after shopping intent, including correct original/promotion presentation. Desktop/mobile synthetic guest bag and checkout review passed; test bags were cleared. Both retired products return 410, unknown URLs 404, and legacy/index/trailing-slash routes 308. Power Polish remains ₹499 with ₹1,199 original.
- Widths 320/360/390/430/768/1024/1440 passed the home/product/guide browser checks: no overflow, broken visible images, page errors or initial Render requests. Gallery, preset/custom sizing, Divv return context and all six service dialogs passed. Four intercepted commercial-failure cases kept purchases disabled. Screenshots were refreshed after scrolling to load genuine lazy photographs.
- One fresh authorized production alias received its actual Resend email and signed in. Exact backend identity, production Firebase, reload/new-tab restoration, empty order history and confirmed logout passed. Subsequent history access returned 401 and reload remained signed out. Read-only database corroboration found one verified synthetic customer and zero orders. The synthetic account is retained; no existing customer was reused.
- The relevant test email passed DKIM, SPF and DMARC. Resend reports its authentication domain verified and sending enabled. Resend CNAMEs remain DNS-only. No inbound forwarding capability is claimed.
- Production account/admin, production pages.dev and immutable preview, release preview, default staging and staging custom hostname return noindex. Public apex pages do not. Seven principal application/config/style assets matched the built artifact byte-for-byte.
- No order, booking, payment or Gemini request was submitted. No migration, seed, environment/Firebase/provider change, paid plan or recurring polling was introduced.

## DNS, TLS and recovery

The Free Cloudflare zone `18ae09877ebe8bf744bce56f27d69605` is active on `collins.ns.cloudflare.com` / `randy.ns.cloudflare.com`. Apex/www are proxied CNAMEs to `nailsbydivya-production.pages.dev`. Replacing four apex A records and the old www CNAME leaves 14 records; all 12 non-web dependencies are unchanged. HTTPS and www→apex 308 passed with normal certificate verification.

The first web switch reached Cloudflare before certificate issuance completed. Web-only rollback restored GitHub while retaining delegation/mail records. After the free Universal SSL certificate became active, Pages routing and domain/TLS validation passed. Some local ISP caches still returned GitHub during acceptance. Google and Cloudflare DoH returned the new public production addresses; tests used those addresses for the actual production hostname with normal TLS. Global propagation and zero downtime are not claimed.

GitHub fallback main remains `f6bd7849a985642ed1bf136d04038aaf94248b08`, with CNAME, `.nojekyll`, publishing source and deployment preserved. Web-only rollback: keep Cloudflare delegation/mail records; replace the apex Pages CNAME with DNS-only A records 185.199.108.153/109.153/110.153/111.153 and set DNS-only www→hersraghav93-png.github.io. This rollback was exercised. Never restore retired/private content. Backend rollback reference: Render `dep-dc4rcn6i0phs73bbc59g`, source `eafdce726dd8f252532905fb6dbeb78c68b49452`; no database rollback/migration is involved. Full delegation/mail reversal is separate.

## Remaining actions and accepted limits

1. In owner-controlled Google Search Console, select the existing production property and submit `https://nailsbydivya.store/sitemap.xml`. Inspect home, `/nail-extensions.html`, `/products/classic-micro-french/`, `/collections/bridal-press-ons/` and `/guides/measure-press-on-nails/`; request indexing where appropriate. Record actual impressions/clicks and canonical coverage. No submission or baseline is claimed here.
2. In owner-controlled Bing Webmaster Tools, verify/import the existing property, submit the same sitemap and inspect those canonical URLs. Never submit staging.
3. Existing Gemini unavailability remains accepted. The deployed UI preserved messages, retry and WhatsApp handoff under two intercepted 503 responses; zero real provider calls. This is not successful live AI acceptance.
4. Raghav remains sole publication operator: 24h routine publication, 15min urgent withdrawal after acknowledgement, immediate server retirement. No backup is designated. Existing manual publication/withdrawal tools remain unchanged. Merchant Center, GBP changes and Divv recovery are separate.

See [LIVE-EVIDENCE.json](LIVE-EVIDENCE.json) for sanitized results and [RUNBOOK.md](RUNBOOK.md) for publication/recovery. Screenshots, private DNS inventory and rollback archives remain local/ignored. No magic link, token, mailbox body, DNS verification value or private credential was committed.
