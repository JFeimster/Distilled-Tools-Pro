// Capital Stack Builder — Distilled Tools Pro (Stage 13)
// Educational rules engine: deal + fundability -> stack + fix-first plan.
(function(){
  const DF = window.DF || {};
  const qs = (s, r=document) => r.querySelector(s);

  function money(n){
    try { return "$" + Math.round(n).toLocaleString(); } catch(e){ return "$" + n; }
  }
  function clamp(n,a,b){ return Math.max(a, Math.min(b,n)); }
  function parseMoney(x){
    if (x === null || x === undefined) return 0;
    const s = String(x).replace(/[$,\s]/g,"").trim();
    const n = Number(s);
    return isFinite(n) ? n : 0;
  }
  function parseIntLoose(x){
    if (x === null || x === undefined) return 0;
    const s = String(x).replace(/[^0-9]/g,"").trim();
    const n = parseInt(s||"0",10);
    return isFinite(n) ? n : 0;
  }

  function productTags(dealType){
    const map = {
      acquisition: ["sba","term loan","line of credit"],
      working_capital: ["line of credit","term loan","revenue based financing","mca","invoice factoring"],
      inventory: ["revenue based financing","term loan","line of credit"],
      equipment: ["equipment financing","equipment loan","term loan"]
    };
    return map[dealType] || ["line of credit","term loan"];
  }

  function fundabilityTier(inp){
    // crude tiers
    let score = 0;
    if (inp.fico >= 720) score += 3;
    else if (inp.fico >= 680) score += 2;
    else if (inp.fico >= 620) score += 1;

    if (inp.rev >= 80000) score += 3;
    else if (inp.rev >= 45000) score += 2;
    else if (inp.rev >= 20000) score += 1;

    if (inp.tib >= 24) score += 2;
    else if (inp.tib >= 12) score += 1;

    if (inp.bal >= 75000) score += 2;
    else if (inp.bal >= 25000) score += 1;

    if (score >= 9) return "A";
    if (score >= 6) return "B";
    if (score >= 3) return "C";
    return "D";
  }

  function buildStack(inp){
    const amount = Math.max(0, inp.amount);
    const tier = fundabilityTier(inp);

    // Base component percentages by deal type & tier
    // Aim: best pricing -> SBA/term/LOC, fast -> RBF/MCA/factoring
    let sba=0, term=0, loc=0, rbf=0, factoring=0, equip=0;

    if (inp.dealType === "equipment"){
      equip = (tier === "A" || tier === "B") ? 0.70 : 0.50;
      loc = (tier === "A") ? 0.15 : 0.10;
      rbf = (tier === "C") ? 0.20 : 0.10;
    } else if (inp.dealType === "acquisition"){
      if (inp.urgency === "best"){
        sba = (tier === "A") ? 0.75 : (tier === "B") ? 0.65 : 0.50;
        term = (tier === "C") ? 0.20 : 0.10;
        loc = 0.10;
      } else if (inp.urgency === "fast"){
        term = (tier === "A" || tier === "B") ? 0.55 : 0.40;
        loc = 0.15;
        rbf = 0.20;
      } else {
        sba = (tier === "A") ? 0.65 : (tier === "B") ? 0.55 : 0.40;
        term = 0.15;
        loc = 0.15;
      }
    } else { // working capital / inventory
      if (inp.urgency === "fast"){
        rbf = (tier === "A" || tier === "B") ? 0.55 : 0.60;
        factoring = (inp.use === "bridge") ? 0.20 : 0.10;
        loc = (tier === "A") ? 0.20 : 0.15;
      } else if (inp.urgency === "best"){
        loc = (tier === "A") ? 0.55 : (tier === "B") ? 0.45 : 0.30;
        term = (tier === "A" || tier === "B") ? 0.25 : 0.20;
        rbf = 0.10;
      } else {
        loc = (tier === "A") ? 0.45 : (tier === "B") ? 0.35 : 0.25;
        term = 0.20;
        rbf = 0.25;
        factoring = (inp.use === "bridge") ? 0.10 : 0.05;
      }
    }

    // Normalize to <= 100%
    let total = sba+term+loc+rbf+factoring+equip;
    if (total > 1){
      sba/=total; term/=total; loc/=total; rbf/=total; factoring/=total; equip/=total;
      total = 1;
    }

    // If tier D, force more "fix-first" and show smaller stack coverage
    const coverage = (tier === "D") ? 0.55 : (tier === "C") ? 0.75 : 0.95;

    const components = [
      { key:"sba", label:"SBA / bank-style term", pct:sba },
      { key:"term", label:"Term loan", pct:term },
      { key:"loc", label:"Line of credit", pct:loc },
      { key:"rbf", label:"Revenue-based / MCA", pct:rbf },
      { key:"factoring", label:"Invoice factoring", pct:factoring },
      { key:"equip", label:"Equipment financing", pct:equip },
      { key:"gap", label:"Gap / seller note / cash", pct: Math.max(0, 1 - total) }
    ].filter(x => x.pct > 0.01);

    // Apply coverage shrink (show that not all may be fundable yet)
    components.forEach(c => c.pct = c.pct * coverage);

    // Re-add remainder as "Gap"
    let sum = components.reduce((a,c)=>a+c.pct,0);
    const gap = Math.max(0, 1 - sum);
    components.push({ key:"gap2", label:"Remaining gap (fix-first)", pct:gap });

    return { tier, coverage, components };
  }

  function fixPlan(inp, tier){
    const fixes = [];

    if (inp.fico < 660){
      fixes.push({
        title:"Raise owner credit score",
        bullets:[
          "Pay down revolving utilization (target < 30%, ideally < 10%).",
          "Clean up any obvious derogatories and verify reporting accuracy.",
          "Stop random hard pulls for 30–60 days while you prep."
        ]
      });
    }

    if (inp.rev < 25000){
      fixes.push({
        title:"Increase and stabilize revenue",
        bullets:[
          "Show consistent deposits (lenders love boring consistency).",
          "Reduce refund/chargeback spikes if you’re ecom.",
          "Document contracts / invoices if you’ll use factoring."
        ]
      });
    }

    if (inp.tib < 12){
      fixes.push({
        title:"Time-in-business is thin",
        bullets:[
          "Consider a smaller request now + a bigger request after 3–6 months of statements.",
          "If acquisition: lean on seller note + earnout structures to reduce lender risk."
        ]
      });
    }

    if (inp.bal < 15000){
      fixes.push({
        title:"Strengthen bank balances",
        bullets:[
          "Avoid overdrafts/NSFs like they’re radioactive.",
          "Build a buffer: 1–2 months of operating expenses.",
          "Keep your deposits clean and readable (no cash chaos)."
        ]
      });
    }

    if (!fixes.length){
      fixes.push({
        title:"You’re in decent shape",
        bullets:[
          "Your numbers support better-priced options. Optimize structure and documentation.",
          "Get a clean package: P&L, balance sheet, bank statements, ID, and a clear use-of-funds story."
        ]
      });
    }

    // If Tier D, add blunt note
    if (tier === "D"){
      fixes.unshift({
        title:"Reality check (Tier D)",
        bullets:[
          "You’ll likely need a smaller request, stronger co-signer, or a structure like seller note/earnout.",
          "Treat this as a 30–90 day prep sprint, not a Hail Mary button."
        ]
      });
    }

    return fixes.slice(0, 4);
  }

  function buildDirectoryLink(inp){
    const usp = new URLSearchParams();
    usp.set("embed","1");
    usp.set("min_fico", String(inp.fico));
    usp.set("min_rev", String(inp.rev));
    usp.set("min_tib", String(inp.tib));
    if (String(inp.knownOnly) === "1") usp.set("known_only","1");
    productTags(inp.dealType).slice(0,4).forEach(t => usp.append("tag", t));
    return "/directory/?" + usp.toString();
  }

  function getInputs(){
    return {
      dealType: qs("#cs_deal_type").value,
      urgency: qs("#cs_urgency").value,
      amount: parseMoney(qs("#cs_amount").value),
      use: qs("#cs_use").value,
      tib: parseIntLoose(qs("#cs_tib").value),
      rev: parseMoney(qs("#cs_rev").value),
      bal: parseMoney(qs("#cs_bal").value),
      fico: parseIntLoose(qs("#cs_fico").value),
      strict: qs("#cs_strict").value,
      knownOnly: qs("#cs_known_only").value
    };
  }

  function renderStack(out, inp){
    const wrap = qs("#cs_stack");
    const rows = out.components.map(c => {
      const amt = inp.amount * c.pct;
      return `<tr>
        <td style="padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06);">${c.label}</td>
        <td style="padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06); text-align:right;">${Math.round(c.pct*100)}%</td>
        <td style="padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06); text-align:right;">${money(amt)}</td>
      </tr>`;
    }).join("");

    wrap.innerHTML = `
      <div class="card" style="margin:0;">
        <div class="tag-row">
          <span class="pill" data-state="${out.tier==='A'?'good':out.tier==='B'?'good':out.tier==='C'?'warn':'bad'}">Fundability tier: ${out.tier}</span>
          <span class="tag">Coverage estimate: ${Math.round(out.coverage*100)}%</span>
          <span class="tag">Amount: ${money(inp.amount)}</span>
        </div>
        <div style="overflow:auto; margin-top:10px;">
          <table style="width:100%; border-collapse:collapse;">
            <thead>
              <tr>
                <th style="text-align:left; padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06);">Component</th>
                <th style="text-align:right; padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06);">%</th>
                <th style="text-align:right; padding:10px 8px; border-bottom:1px solid rgba(255,255,255,.06);">Est. $</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>

        <div class="cta-row" style="gap:10px; flex-wrap:wrap; margin-top:12px;">
          <a class="btn btn-small btn-primary" href="/match-me/">Match Me</a>
          <a class="btn btn-small" href="${buildDirectoryLink(inp)}">Browse matching partners</a>
          <a class="btn btn-small" href="/deal-calculator/">Run deal math</a>
        </div>
      </div>
    `;

    const a = qs("#cs_open_dir");
    a.href = buildDirectoryLink(inp);

    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function renderFixes(fixes){
    const wrap = qs("#cs_fix");
    wrap.innerHTML = fixes.map(f => `
      <div class="card" style="margin:0 0 10px 0;">
        <div class="card-title">${f.title}</div>
        <div class="muted" style="margin-top:0;">
          ${f.bullets.map(b => "• " + b).join("<br/>")}
        </div>
      </div>
    `).join("");
    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function run(){
    const inp = getInputs();
    const out = buildStack(inp);
    renderStack(out, inp);
    renderFixes(fixPlan(inp, out.tier), inp);
  }

  function wire(){
    qs("#cs_run").addEventListener("click", run);
    qs("#cs_reset").addEventListener("click", () => {
      qs("#cs_deal_type").value = "acquisition";
      qs("#cs_urgency").value = "balanced";
      qs("#cs_amount").value = 250000;
      qs("#cs_use").value = "buyout";
      qs("#cs_tib").value = 18;
      qs("#cs_rev").value = 45000;
      qs("#cs_bal").value = 25000;
      qs("#cs_fico").value = 680;
      qs("#cs_strict").value = "balanced";
      qs("#cs_known_only").value = "0";
      run();
    });
  }

  window.addEventListener("load", () => { wire(); run(); });
})();
