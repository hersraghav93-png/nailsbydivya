# One consolidated owner review

The staging pages contain only supported guidance. The following decisions are for completing the content and preparing a separate production release; they do not block reviewing the implemented SEO work.

| Review item | What is needed | What the preview currently does |
| --- | --- | --- |
| Adhesives, application and removal | Identify the actual glue/tabs, supplied directions, any prep/pressing/waiting times and appropriate removal method. Divya should approve the final steps. | Lists the verified kit, preparation decisions and a direct handoff; no invented curing, solvent or soak recipe. |
| Wear and reuse guidance | Confirm any product-specific care advice and whether any defensible wear/reuse guidance should be published. | Makes no fixed wear-time or reuse-count promise. |
| Made-to-order fulfilment | Confirm preparation/dispatch ranges, delivery destinations, charges and any exceptions. | Says timing and charges are confirmed separately before payment, following existing copy. |
| Commercial policies | Provide approved cancellation, return and refund terms, especially custom-sized orders. | Does not invent a return window or guarantee. These remain Merchant Center prerequisites. |
| Length and artist information | Optional exact finished lengths by shape; approved biography/qualifications and any authentic artist portrait. | Uses existing option names, documented workflow, role and genuine nail portfolio only. |
| Search and local profiles | Owner-controlled Search Console and Bing Webmaster access; confirm whether the existing Google review/profile link is the correct owned business profile. For a service-area profile, confirm actual coverage and hide the private address if customers are not served there. | Creates no account/profile and exposes no private street address. |
| Evergreen shopping policy | Approve checking current price in the product view rather than advertising an unverified price in initial product HTML. | This is an isolated staging alternative. No production price/promotion/policy change. |
| Publishing responsibility and release | Assign the content/retirement operator and response deadline. Approve production hosting/routing, canonical/configuration conversion and final isolated authentication/provider acceptance separately. | No unattended publication, five-minute polling or production rollout is claimed. |

## Merchant preparation, separate from ordinary discovery

Before a future feed or merchant-listing submission, resolve made-to-order availability mapping, actual public identifiers (do not invent GTIN/MPN), real variant identities/options, preparation/dispatch details, shipping charges/destinations and return/refund/cancellation policies. Agree how verified commercial data reaches page markup and feeds consistently. Price-less Product markup is useful descriptive data, **not** a Merchant Center eligibility claim. Nothing was submitted.

## Measurement to activate only with production approval

- Verify the `nailsbydivya.store` domain property in Google Search Console through owner-controlled access. Do not add a second analytics tag just for SEO.
- After the production canonical conversion and routing checks, submit `https://nailsbydivya.store/sitemap.xml`. Inspect the homepage, the three existing landing URLs, one product, one collection and one guide. Then request indexing for the canonical public pages listed in the results report. Do not request staging indexing.
- Verify Bing Webmaster Tools ownership (or use its owner-authorized Search Console import), submit the same production sitemap and inspect representative URLs. No indexing or citation outcome is guaranteed.
- Review search impressions/clicks, queries, canonical coverage and landing pages by service intent versus product intent. Record a launch baseline; do not label normal volatility a proven SEO effect.
- The existing privacy-filtered conversion event bus is reused. Phase 3 adds a whitelisted source hostname and public landing path without query strings or customer identifiers. Separate genuine product views, bag additions, checkout starts, completed orders, booking requests and WhatsApp clicks. Completed business outcomes require the existing authorized reporting layer; a click is not an order.
- ChatGPT, Bing/Copilot and Perplexity referrers are identifiable only when supplied. Google AI visits cannot reliably be separated from ordinary Google referrals here. Never attribute a direct visit to an AI answer without evidence.

## Official references used

- [Google's generative AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): ordinary SEO, accessible original content and a good page experience remain the foundation. No special AI-only pages or unsupported markup.
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots): OAI-SearchBot discovery and GPTBot training are distinct controls. Preserve the existing production training policy; verify crawler origins using provider-published ranges when configuring security rules.
- [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/bing-webmaster-guidelines-30fba23a): crawlability, canonical accuracy, accessible factual content and noindex apply to search and grounding. No user-agent-only trust or security bypass.
- [Google Business Profile guidelines](https://support.google.com/business/answer/3038177): represent the genuine service-area business and do not invent a walk-in salon.
- [Core Web Vitals](https://web.dev/articles/vitals): good field thresholds are LCP ≤2.5 s, CLS ≤0.1 and INP ≤200 ms. The measurements in this project are lab results; Lighthouse TBT is not field INP.
- [Cloudflare Pages routing](https://developers.cloudflare.com/pages/functions/routing/): static routes excluded from Functions retain direct static delivery. No new persistent service or recurring polling is introduced.
