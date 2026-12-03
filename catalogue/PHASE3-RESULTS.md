# Phase 3 — working SEO, GEO and AEO staging delivery

3 December 2026, Asia/Kolkata. Evidence timestamps are UTC. This is a reviewable implementation, not a production release or a claim of new rankings/indexing/citations.

**Preview:** https://seo-phase3-growth.nailsbydivya-staging.pages.dev/

**Branch:** `seo/phase-3-growth`. Implementation commits: `aecb2e1607b8b1429777542c143144bd518775a1` and `b0aff60f68aff4f84502a5c643a8b19677179e9c`. The latter is the deployed runtime. Subsequent evidence/test/documentation commits do not change deployed application bytes.

**Verified Pages preview:** `44df6405-6422-4007-8651-5218b0208dba`, https://44df6405.nailsbydivya-staging.pages.dev/. Provider reports preview/success at that exact runtime commit; hosted content, prices, images and noindex were independently tested. Existing staging project/canonical deployment was preserved. No new hosting project or service.

**Backend:** no source change or deployment this phase; current checkout remains `b21ab228318e717a780271b1af742400da644abb`, compatible with the existing staging API. No production branch, DNS, schema, catalogue, price, promotion, account, service or authentication setting was modified. Remote production main remains frontend `f6bd7849a985642ed1bf136d04038aaf94248b08`, backend `6e51664f014d43711b75184ec8b679710d54b910`; read-only live homepage returned 200 without the experimental publication seed.

## Separate verdicts

| Area | Verdict | Practical limit |
| --- | --- | --- |
| Technical SEO implementation | **READY FOR STAGING REVIEW** | Thirty-six useful canonical public pages, 20 genuine product identities, crawlable links, sitemap and initial HTML verified. Production conversion is separate. |
| GEO/AEO content | **READY FOR OWNER CONTENT REVIEW** | Six supported guides and real-category landing pages implemented. Adhesive-specific application/removal instructions and unverified policies are deliberately not invented. |
| Responsive performance | **LAYOUT / LAB LCP AND CLS GATES PASSED; BLOCKING WORK REMAINS** | Seven widths pass. Representative final isolated lab LCP is below 2.5 s and CLS below 0.1. Mobile TBT is variable; field INP is unmeasured. |
| Existing application regression safety | **ISOLATED REGRESSIONS AND HOSTED GUEST FLOWS PASSED; HOSTED AUTH/PROVIDER ACCEPTANCE INCOMPLETE** | Synthetic database tests pass. Approved isolated hosted email/AI-provider credentials are unavailable; no customer or owner identity was substituted. |
| Merchant eligibility | **DEFERRED / NOT CLAIMED** | Evergreen pages intentionally have no initial Offer markup. Made-to-order availability, identifiers, variants, shipping and returns require separate approval. No feed submitted. |
| Production deployment readiness | **NOT AUTHORIZED; RELEASE GATES REMAIN** | Approve evergreen pricing presentation, publishing ownership/retirement response, production routing/configuration conversion and hosted isolated auth/provider checks. This does not negate completed staging SEO work. |

Phase 2C's operational NO-GO and its protected withdrawal/revision/recovery implementation remain preserved. Its ~139 ms lookup is not used here. No continuous five-minute polling, new coordinator, scheduler, database, credential installation, billing or paid service was activated. No 48–72-hour wait was imposed on these independent deliverables.

## Implemented website improvements

- **Evergreen product discovery:** all 20 current catalogue identities supply names, descriptions, real photographs, breadcrumbs, related designs, unique metadata and descriptive Product/Breadcrumb JSON-LD in the first response. No unverified price, discount, availability, Offer or hidden commercial catalogue field is embedded. JavaScript-disabled pages remain useful.
- **Shopping on intent:** the existing anonymous public product API verifies the exact SKU when a customer checks a price, opens a quick view or receives a Divv recommendation. Purchases remain disabled until valid current data arrives. Forced verification before adding detects changed prices and requires review. The existing server remains payment/orderability authority.
- **One-hour protection:** in-memory per-SKU verification is deduplicated, generation-fenced and expires at one hour or a backwards clock. Page restoration/visibility rechecks expired records. API failure, unavailable/retired sets, malformed responses and superseded responses cannot enable purchases. A retry recovers using the real API. Phase 2B static-commercial mode remains separate.
- **Six actual guides:** measuring; shape/length/size; kit/preparation/application decisions; care/removal planning; press-ons versus extensions; ordering versus appointments. Each has a direct answer, supported steps or criteria, customer questions, contextual links and genuine imagery. Application/removal content explicitly stops short of unidentified adhesive timings or solvent recipes.
- **Three distinct collections:** everyday/office (actual office + casual categories), bridal/wedding, party/occasion. Genuine sets link to canonical product pages. No invented collection assignments, keyword city clones or doorway pages.
- **Existing pages improved:** homepage/navigation/footer discovery links, the established Press-On Nails India page, At-Home Nail Extensions and Custom Nail Art URLs. New About and Lookbook pages use existing portfolio evidence and documented workflow. Service-area appointments remain distinct from pan-India product delivery; no fictitious salon address.
- **SEO foundation:** unique descriptive titles/descriptions, one H1, semantic navigation/headings, self-canonicals, sharing images, accessible alternatives, breadcrumbs, active-only sitemap and semantic lastmod preservation. Account/admin remain noindex/out of sitemap. Index/legacy SKU links redirect; retired products return 410, unknown routes 404.
- **Durable genuine assets:** 104 source assets (103 raster sources plus preserved favicon), 393 non-upscaled/non-cropped WebP variants and six licensed self-hosted WOFF2 faces. `srcset`, `sizes`, intrinsic ratios and image priority are emitted. The old feature-preview asset dependency is removed. Encoded-space photography paths are packaged and redirected correctly. Assets bypass application routing.
- **Targeted usability:** wrapping breadcrumbs, balanced desktop product media, photographic related sets, guide links near sizing, and readable single-column checkout fields at narrow widths. The checkout remains opaque after animation. Reviews/remote portfolio refresh and initial bag-count reads are deferred until intent in this mode; existing static portfolio material remains present.
- **Measurement foundation:** reuses the existing privacy-filtered conversion bus and adds only a whitelisted referring hostname/public landing path, without query strings or personal identifiers. This is not a duplicate analytics tag or proof of completed conversions.

## Content authority and search-intent mapping

Product facts come from the validated staging publication export; customer kit, preset widths and fitting workflow from the existing product/sizing markup; services, coverage and appointment policy from approved existing sources. Guides do not invent wear durations, reuse counts, guaranteed deadlines, curing/removal instructions or return terms. No fake author review, rating, certification, customer count or portfolio image was added.

| Actual search intent | Implemented destination |
| --- | --- |
| Handmade/custom-sized soft-gel press-ons India | Existing `/press-on-nails-india.html`, linked to all 20 actual product pages |
| Everyday / office press-ons | `/collections/everyday-press-ons/` |
| Bridal / wedding press-ons | `/collections/bridal-press-ons/` |
| Party / occasion press-ons | `/collections/party-press-ons/` |
| French press-ons | Real Classic Micro French and Leopard French product URLs; no duplicate generic French page |
| Measuring / choosing a nail fit | Measuring and shape/length/size guides |
| At-home nail artist, extensions, overlay, gel polish in actual Delhi NCR coverage | Existing `/nail-extensions.html`, service menu and ordering/appointments guide |
| Custom nail art / outfit reference | Existing `/nail-art.html`, About and genuine Lookbook |

This is an intent map, not a search-volume estimate. Search Console/Bing account data was not available. Useful answers, stable links and original photography serve people and crawlers equally. No AI-only pages, `llms.txt` work, prompt injections, unsupported AI schema, mass articles or training-policy changes.

## Before / after page loading

Same Lighthouse 13.7 / Chrome, simulated mobile (390 px, 150 ms RTT, 1,638.4 Kbps, 4× CPU) and desktop (1440 px, 40 ms, 10 Mbps, 1× CPU). Backend and analytics endpoints blocked consistently. One baseline sample per page and one final isolated sample per page; not population statistics or field CWV. An earlier repeat and a focused diagnostic are retained locally rather than selecting only the fastest runs.

| Page/device | LCP before → after | CLS before → after | TBT before → after | Transfer before → after |
| --- | --- | --- | --- | --- |
| Home/mobile | 2.448 → **2.143 s** | .0213 → **0** | 225.5 → 239 ms | 3.48 → **0.90 MB** |
| Product/mobile | 5.818 → **2.115 s** | 0 → **0** | 13.5 → 190.5 ms | 1.12 → **0.55 MB** |
| Service/mobile | 2.965 → **2.292 s** | 0 → **0** | 11.5 → 78 ms | 3.05 → **0.56 MB** |
| Home/desktop | .583 → **.536 s** | .0025 → .0006 | 0 → 0 ms | 2.86 → **0.93 MB** |
| Product/desktop | 1.303 → **.604 s** | .0093 → .0028 | 0 → 4.5 ms | 1.12 → **0.55 MB** |
| Service/desktop | .639 → .642 s | .0110 → **0** | 0 → 0 ms | 3.05 → **0.56 MB** |

Bytes fell approximately 74% on mobile home, 51% on product and 82% on service. Not every blocking-time number improved. A separate product diagnostic measured 13 ms TBT and observed style/layout work plus existing Google/Firebase auth script tasks (gapi ~83 ms CPU, Firebase Auth ~70 ms CPU). This variability is not field INP. Safely deferring more authentication work would need its own focused authentication regressions; it was not changed speculatively. No field INP, rankings or indexing improvement is claimed.

Twelve raw final HTTP samples: first connection 242 ms; subsequent complete-response range 31–71 ms, median 37.3 ms, with 101,096-byte product HTML. The historical Phase 2B 13.15 ms benchmark is a different artifact/probe and is not asserted to match this measurement. Router source and browser request logs verify **no request-time Render/DB/freshness lookup** for discovery HTML.

## Actual checks

| Gate | Result |
| --- | --- |
| Existing frontend suites, including headless browser | **21/21 passed**, final source |
| Catalogue generation/publication/control suite | **43/43 passed** in the full run; new encoded-asset regression **1/1 passed** separately. Final targeted cache/assets run **5/5 passed**. These are not mislabeled as a single new 44-test run. |
| Disposable backend harness | **13/13 suites passed**: publication, migration approval, backend, catalogue pricing, checkout ownership, commerce, storefront, customer email auth, email delivery, payment verification, booking, communications, account switching/session isolation |
| Firebase isolation / booking schedule / provider recovery | **9/9 passed** with isolated fixtures |
| Build | Fresh authoritative export → **20 products / 36 public pages / 462 files**. Backend existing `npm run build` exited 0; it is an echo/no-op, not a compiled-build claim. |
| Raw no-JS HTTP | **36 pages**: H1, title, description, canonical, noindex, schema syntax; **20 products** match authoritative names/descriptions and contain no commercial initial fields. Retired 410, unknown 404, index/query/slash 308. |
| Discovery | All generated internal links/anchors resolve; **86 distinct referenced images HTTP 200 with image MIME**. **68 JSON-LD objects** parse; product values match visible text. Internal validation only, not external Google approval. |
| Crawler parity | Ordinary browser, Googlebot, Bingbot and OAI-SearchBot receive identical product HTML |
| Seven-width initial browser matrix | Home/product/guide at **320, 360, 390, 430, 768, 1024, 1440 px**; no overflow, broken visible image, uncaught page error or initial backend request |
| Additional page matrix | **70 page/width checks** across account shell, three existing landings, three collections, About, Lookbook and guide hub; no overflow or uncaught page errors |
| JavaScript disabled browser | Product, guide, collection, About and Lookbook at 390/1440: **10 checks passed**, informative content and disabled product purchase controls |
| Live catalogue prices | **20/20 real API/display comparisons passed**, including original/effective price and actual promotion flag. No frontend price list. |
| Shopping | Seven widths: photo/design reference, selected image, custom/preset sizing and retained Divv fixture conversation pass. Anonymous staging bag and server-price checkout review pass at 390/1440; own bags cleared; **no order submitted**. |
| Failure/expiry | Hosted intercepted 503, malformed response, unavailable and retired responses fail safely. Real API retry recovers. Clock-accelerated one-hour expiry + persisted-page restoration disables buying and hides price; a new authoritative check recovers. **Not a claim of one hour elapsed observation.** |
| Services | All **six dialogs at 390/1440** open and fit; no booking submitted |
| Staging indexing | Alias checks pass; immutable preview **38 pages including account/admin** independently return noindex. Sitemap contains only the 36 informative public URLs. |
| Visual inspection | Actual hosted product/guide desktop/mobile screenshots inspected; final checkout screenshots show opaque surface and narrow single-column fields. Impeccable detector returned no findings in its bounded check. |

Uncaught page errors were absent in the tested matrices. Intentional blocked writes and injected 503s are expected network failures in negative tests, not a claim of universally error-free external providers.

## Findings corrected during implementation

Initial evergreen rendering still woke the backend through the bag badge, reviews and remote portfolio refresh. Those calls now require intent; fresh browser evidence shows zero initial backend requests. Product pages preserve real initial content during failure.

The asset scanner initially missed the genuine `assets/custom%20sets/CUSTOM-SETS/spider-man-custom.png` source because of URI-encoded whitespace. Packaging now decodes/validates paths, outputs genuine responsive variants and emits encoded compatibility redirects; all referenced images pass. An automated regression protects this case.

An early service-dialog test asserted visibility before the asynchronous service fetch finished. The test now waits for actual visible state and closing completion; all twelve dialog checks pass. Hidden uninitialized modal images are excluded from visible-image assertions. Nested legacy navigation is normalized to root-relative links.

One authoritative export returned non-OK during preparation. The build stopped without replacing the last valid output. The initial error did not record the status, so no provider-specific cause is asserted. Subsequent actual export was 200 and the successful final build used a newly validated export; future errors include the status. No empty or invented catalogue was published.

## Owner review and remaining release gates

Use the single consolidated [owner checklist](phase3/OWNER-REVIEW.md): actual adhesive instructions/removal, care/wear guidance, fulfilment/shipping, commercial policies, optional lengths/bio, search/profile ownership, evergreen presentation approval and publishing/release responsibility. Missing safety-critical or merchant facts remain out of the new content rather than guessed.

[Production preparation](phase3/PRODUCTION-CHECKLIST.md) covers hosting/status compatibility, canonical/SDK conversion, preserved training policy, private noindex, actual final release verification and rollback. Do **not** promote this staging directory unchanged. Existing GitHub Pages alone does not implement the tested 410/308 routing. No DNS or host migration was performed.

Hosted synthetic email sign-in/account switching and real isolated Divv-provider acceptance remain untested because suitable approved hosted credentials are unavailable. Their disposable fixture coverage passed; it is not represented as hosted acceptance. No external Search Console, Bing, GBP or Merchant account was created, verified or submitted. No real orders, bookings, payments or customer emails were generated; only our anonymous staging bags were written/cleared and disposable fixture databases were used.

The smallest later follow-up is owner-approved adhesive/policy detail, isolated hosted authentication/provider acceptance, a bounded initial-auth JavaScript optimization, and a separately authorized production publishing/routing conversion. Merchant and automation remain decoupled from the completed ordinary SEO/content implementation.

## Changed source inventory and evidence

- Runtime: `script.js`, `account-api.js`, `growth-commerce.js`, `growth-referral.js`, `growth.css`.
- Generator/presentation/assets: `phase3/build.mjs`, `assets.mjs`, `content.mjs`, `router.mjs`, `pack.mjs`.
- Tools/tests: `phase3/lab.mjs`, `measure-http.mjs`, `verify-http.mjs`, `verify-browser.cjs`, `verify-discovery.mjs`, `verify-commercial.cjs`, `shopping.cjs`; `test/growth-commerce.test.mjs`, `test/phase3-assets.test.mjs`; `package.json`/lock (development tooling only).
- Documentation: this report, `phase3/README.md`, `OWNER-REVIEW.md`, `PRODUCTION-CHECKLIST.md`, `EVIDENCE.json`.
- No backend file, production config, `.nojekyll`, GitHub Pages publishing source, source photograph or database migration changed.

The [machine-readable evidence](phase3/EVIDENCE.json) contains sanitized counts, actual URL/metadata inventory, measurements and acceptance results. Raw HTML/allowlisted headers, public price comparisons, network/console results and screenshots are retained under ignored `.cleanup-verification/phase3/`; no credentials or customer records are committed. Screenshot files include `hosted-product-1440.png`, `hosted-product-390.png`, `hosted-guide-1440.png`, `hosted-guide-390.png`, `hosted-checkout-390.png`, `hosted-checkout-1440.png` and concise viewport captures.

## Complete public staging URL inventory

These 36 URLs are the verified sitemap inventory. For a future approved production release, use the same canonical paths under `https://nailsbydivya.store` after the production conversion; submit the production sitemap, never these preview URLs.

| Page | Canonical path |
| --- | --- |
| [Silver Petal ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/silver-petal/) | `/products/silver-petal/` |
| [Celestial Opal 3D ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/celestial-opal-3d/) | `/products/celestial-opal-3d/` |
| [Glazed Aura Chrome ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/glazed-aura-chrome/) | `/products/glazed-aura-chrome/` |
| [Starlight Metallic ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/starlight-metallic/) | `/products/starlight-metallic/` |
| [Leopard French ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/leopard-french/) | `/products/leopard-french/` |
| [Bordeaux Veil ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/bordeaux-veil/) | `/products/bordeaux-veil/` |
| [Midnight Chrome ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/midnight-chrome/) | `/products/midnight-chrome/` |
| [Crimson Glaze ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/crimson-glaze/) | `/products/crimson-glaze/` |
| [Pearl Blossom ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/pearl-blossom/) | `/products/pearl-blossom/` |
| [Golden Empress ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/golden-empress/) | `/products/golden-empress/` |
| [Rosewood Bloom ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/rosewood-bloom/) | `/products/rosewood-bloom/` |
| [Blush Lace Symphony ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/blush-lace-symphony/) | `/products/blush-lace-symphony/` |
| [Champagne Aura ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/champagne-aura/) | `/products/champagne-aura/` |
| [Maharaja Velvet ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/maharaja-velvet/) | `/products/maharaja-velvet/` |
| [Ivory Diamond Veil ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/ivory-diamond-veil/) | `/products/ivory-diamond-veil/` |
| [Classic Micro French ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/classic-micro-french/) | `/products/classic-micro-french/` |
| [Milky Almond Cloud ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/milky-almond-cloud/) | `/products/milky-almond-cloud/` |
| [Velvet Pearl ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/velvet-pearl/) | `/products/velvet-pearl/` |
| [Rose Quartz Polish ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/rose-quartz-polish/) | `/products/rose-quartz-polish/` |
| [Soft Mauve Silk ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/soft-mauve-silk/) | `/products/soft-mauve-silk/` |
| [Nails by Divya ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/) | `/` |
| [Custom Nail Art ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/nail-art.html) | `/nail-art.html` |
| [At-Home Nail Extensions ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/nail-extensions.html) | `/nail-extensions.html` |
| [Handmade Press-On Nails ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/press-on-nails-india.html) | `/press-on-nails-india.html` |
| [How to Measure Nails for Custom Press-Ons ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/measure-press-on-nails/) | `/guides/measure-press-on-nails/` |
| [Choose Your Nail Shape, Length and Size ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/choose-nail-shape-length-size/) | `/guides/choose-nail-shape-length-size/` |
| [Prepare and Apply Your Handmade Press-Ons ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/prepare-and-apply-press-ons/) | `/guides/prepare-and-apply-press-ons/` |
| [Care for Your Press-Ons and Plan Their Removal ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/care-and-remove-press-ons/) | `/guides/care-and-remove-press-ons/` |
| [Press-On Nails or At-Home Extensions? ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/press-ons-versus-extensions/) | `/guides/press-ons-versus-extensions/` |
| [How Press-On Orders and At-Home Appointments Work ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/ordering-and-appointments/) | `/guides/ordering-and-appointments/` |
| [A little guidance for your next set ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/guides/) | `/guides/` |
| [Everyday & Office Press-Ons ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/collections/everyday-press-ons/) | `/collections/everyday-press-ons/` |
| [Bridal & Wedding Press-Ons ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/collections/bridal-press-ons/) | `/collections/bridal-press-ons/` |
| [Party & Occasion Press-Ons ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/collections/party-press-ons/) | `/collections/party-press-ons/` |
| [Nail art with a personal touch ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/about/) | `/about/` |
| [From Divya’s lookbook ](https://seo-phase3-growth.nailsbydivya-staging.pages.dev/lookbook/) | `/lookbook/` |
