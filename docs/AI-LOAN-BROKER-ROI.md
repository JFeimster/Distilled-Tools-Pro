# AI Loan Broker Automation ROI Calculator

Route: https://distilled-tools-pro.vercel.app/ai-loan-broker-roi/

Free, local-only estimates across seven loan broker workflows. All data are illustrative, not measured benchmarks. The initial five enabled workflows reproduce the approved article example: 25.333 hours/month, $1,900 gross monthly capacity, $1,650 net monthly capacity, $18,300 net first-year capacity, 406.67% first-year ROI, 0.91 months payback. A zero setup cost is displayed as no upfront cost; zero total cost yields N/A ROI. Negative monthly net means no payback for a positive initial investment.

Calculation engine: assets/js/tools/roi-engine.mjs. Workflow data: assets/data/ai-loan-broker-workflows.json. Run `node --test tests/roi-engine.test.mjs` from the repository root. Serve the repository root with any static web server to exercise browser features. No dependencies, AI service or backend required. Inputs are not transmitted. The OG metadata uses the existing approved article cover PNG; a calculator-specific reusable SVG is included.

Primary CTA: https://www.distilledfunding.com/post/ai-tools-for-loan-brokers (verified public AI tools guide, interim stack destination). Secondary CTA: https://www.distilledfunding.com/partners (verified partner recruitment page). Recovered capacity is not guaranteed actual cash savings or revenue. Measure net savings after oversight and avoid overlapping tasks.

## Phase 3 planner

Standalone-only advanced team scenarios (team totals by default, optional per-operator multiplication), 50/75/100% sensitivity cases, four illustrative software stack budgets with editable costs and workflow coverage, personalized four-week roadmap, local PDF download, fragment-based scenario sharing, and existing partner/playbook links. No inputs are submitted to any server. The original calculator and its embed mode retain their defaults; embeds link to the standalone planner. Run `node --test tests/roi-engine.test.mjs tests/roi-planner.test.mjs`. PDF generation uses a dependency-free text PDF writer. Vendor budgets are hypothetical, not verified subscription prices.
