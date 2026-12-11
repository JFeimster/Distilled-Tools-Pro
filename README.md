<img width="1774" height="887" alt="social-preview-v1" src="https://github.com/user-attachments/assets/ddd8acff-8590-4a9b-9f8f-706c3c7be4b0" />

# Distilled Tools Pro (Foundation)

This project is designed to be:
- Hosted on Vercel (static or Next.js-compatible structure)
- Embedded into Wix via iframe (with an optional embed mode)

## Embed Mode
Add `?embed=1` to any page URL to:
- Hide elements tagged with `data-embed-hide`
- Tighten spacing / remove outer chrome
- Post the content height to the parent window via `postMessage`

Example iframe:
```html
<iframe
  src="https://YOUR-VERCEL-DOMAIN/deal-calculator/?embed=1"
  style="width:100%; height:900px; border:0;"
  loading="lazy"
  title="Deal Calculator"
></iframe>
```

## Auto-height (Pro)
Pages send:
```js
{ type: "DF_EMBED_HEIGHT", height: <px>, path: "/deal-calculator/", ts: 123 }
```
Your parent page can listen for that message and adjust iframe height.

## Deploy
- Put this repo on GitHub
- Import to Vercel (Framework preset: Other / Static)
- Vercel will deploy `/index.html`

## Next stages
- Stage 2: /deal-calculator tool page + logic file
- Stage 3: lead capture + /api/lead integration + consent UX


## Stage 3 — Lead Capture
- Reusable component: /components/lead-form.html
- Client script: /assets/js/lead.js
- API endpoint: /api/lead.js

### Configure forwarding (recommended)
Set environment variables in Vercel:
- LEAD_WEBHOOK_URL
- LEAD_WEBHOOK_SECRET (optional)

The API will forward the full JSON payload to your webhook with header:
- X-Lead-Secret: <your secret> (if set)

If LEAD_WEBHOOK_URL is not set, the API returns OK so you can test UX without wiring.

- Stage 4: Fundability Quick Check added at /fundability-check/ with tool module at /assets/js/tools/fundability-check.js

- Stage 5: Funding Directory added at /directory/ with data at /assets/data/partners.json and module at /assets/js/tools/directory.js


## Stage 6 — Directory Product Pages Mapping
Directory internal links are driven by:
- /assets/data/product-pages.json

Edit that file to map your tags (from the partner database) to your Wix product pages.
- Update each page.url to the correct Wix page (e.g., /marketplace/<product-slug>)
- Add/adjust tag_aliases to catch variants ("LOC" vs "Line of Credit", etc.)

The directory will show up to 3 internal "Learn more" links per partner card.
If nothing matches, it falls back to default_internal_links.

## Stage 7 — Partner Detail Pages
- Index: /partners/
- Detail pages: /partners/<slug>/
- Slug map: /assets/data/partner-slugs.json (used by the Directory to link to detail pages)

Detail pages include:
- Apply CTA (affiliate link if present)
- Internal Wix product links (from product-pages.json)
- Eligibility snapshot (if present in dataset)
- Lead capture form (posts to /api/lead)


## Stage 8 — Match Me Wizard
- Page: /match-me/
- Module: /assets/js/tools/match-me.js

What it does:
- Takes basic inputs (time in business, revenue, avg bank balance, credit score, startup/sole prop, product lane, priority)
- Scores all partners using available minimums (when present) + tag-fit heuristics
- Shows top 3 recommendations with Apply CTA + internal product links + optional detail-page link
- Builds a pre-filtered directory link using URL params:
  - startups=1
  - sole=1
  - tag=... (repeatable)

- Stage 9: Match Me strictness slider (Aggressive/Balanced/Conservative) + confidence toggle (rough/verified) affects scoring sensitivity.


## Stage 10 — Directory Scoring Filters (Match-engine behavior)
Directory (/directory/) now supports user-profile filters:
- Your FICO (f_fico)
- Your monthly revenue (f_rev)
- Your time in business months (f_tib)
- Exclude unknown minimums (f_known_only)

Filter logic:
- If you enter a value, partners with a higher minimum are filtered out.
- If a partner has no minimum for that field:
  - It remains visible by default
  - If "Exclude unknown minimums" is on, it is filtered out

URL params supported:
- min_fico=680
- min_rev=45000
- min_tib=18
- known_only=1
- startups=1
- sole=1
- tag=Line%20of%20Credit (repeatable)
- q=searchterm


## Stage 13 — Capital Stack Builder
- Page: /capital-stack/
- Module: /assets/js/tools/capital-stack.js

What it does:
- Deal + fundability inputs -> suggested stack components with estimated % and $
- Generates a "what to fix first" plan based on weak spots (credit, revenue, TIB, bank balance)
- Builds a Directory link with numeric params + lane tags:
  - min_fico, min_rev, min_tib, known_only
  - tag=... (lane tags)

## AI Loan Broker Automation ROI Calculator
- Page: /ai-loan-broker-roi/
- Embed: /ai-loan-broker-roi/?embed=1
- Tests: `node --test tests/roi-engine.test.mjs`
- See docs/AI-LOAN-BROKER-ROI.md and docs/EMBED-INTEGRATION.md.
