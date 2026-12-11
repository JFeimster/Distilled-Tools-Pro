# AI Loan Broker Automation ROI Calculator

Route: https://distilled-tools-pro.vercel.app/ai-loan-broker-roi/

Free, local-only estimates across seven loan broker workflows. All data are illustrative, not measured benchmarks. The initial five enabled workflows reproduce the approved article example: 25.333 hours/month, $1,900 gross monthly capacity, $1,650 net monthly capacity, $18,300 net first-year capacity, 406.67% first-year ROI, 0.91 months payback. A zero setup cost is displayed as no upfront cost; zero total cost yields N/A ROI. Negative monthly net means no payback for a positive initial investment.

Calculation engine: assets/js/tools/roi-engine.mjs. Workflow data: assets/data/ai-loan-broker-workflows.json. Run `node --test tests/roi-engine.test.mjs` from the repository root. Serve the repository root with any static web server to exercise browser features. No dependencies, AI service or backend required. Inputs are not transmitted. The OG metadata uses the existing approved article cover PNG; a calculator-specific reusable SVG is included.

Primary CTA: https://www.distilledfunding.com/post/ai-tools-for-loan-brokers (verified public AI tools guide, interim stack destination). Secondary CTA: https://www.distilledfunding.com/partners (verified partner recruitment page). Recovered capacity is not guaranteed actual cash savings or revenue. Measure net savings after oversight and avoid overlapping tasks.
