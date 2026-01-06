// Fundability Quick Check (Tool Module) — Distilled Tools Pro
// Educational scoring only. Not a credit decision.
(function(){
  const DF = window.DF || {};
  const $ = (id)=>document.getElementById(id);

  function val(id, fallback=""){
    return (($(id)?.value ?? fallback) + "").trim();
  }
  function num(id, fallback=0){
    const v = +val(id, fallback);
    return isFinite(v) ? v : fallback;
  }

  function setText(id, t){
    const el = $(id); if (el) el.textContent = t;
  }
  function badge(state, msg){
    const el = $("fq_status");
    if (!el) return;
    el.dataset.state = state || "neutral";
    el.textContent = msg || "Ready";
  }

  function score(){
    const months = num("in_months", 0);
    const revenue = num("in_rev", 0);         // monthly
    const avgBal = num("in_bal", 0);          // average bank balance
    const fico = val("in_fico", "unknown");   // bucket
    const profit = val("in_profit", "unknown");
    const taxes = val("in_taxes", "unknown");
    const b2b = val("in_b2b", "unknown");
    const liens = val("in_liens", "unknown");
    const purpose = val("in_purpose", "working_capital");

    let pts = 0;

    // Time in business
    if (months >= 24) pts += 25;
    else if (months >= 12) pts += 18;
    else if (months >= 6) pts += 10;
    else pts += 3;

    // Revenue
    if (revenue >= 100000) pts += 25;
    else if (revenue >= 50000) pts += 18;
    else if (revenue >= 20000) pts += 12;
    else if (revenue >= 10000) pts += 6;
    else pts += 2;

    // Bank balance
    if (avgBal >= 75000) pts += 15;
    else if (avgBal >= 30000) pts += 10;
    else if (avgBal >= 10000) pts += 6;
    else pts += 2;

    // Credit
    if (fico === "720_plus") pts += 20;
    else if (fico === "680_719") pts += 15;
    else if (fico === "620_679") pts += 10;
    else if (fico === "580_619") pts += 5;
    else if (fico === "below_580") pts += 2;
    else pts += 6; // unknown

    // Profitability / taxes
    if (profit === "profitable") pts += 8;
    else if (profit === "break_even") pts += 4;
    else if (profit === "loss") pts += 1;
    else pts += 3;

    if (taxes === "filed_clean") pts += 5;
    else if (taxes === "filed_messy") pts += 2;
    else if (taxes === "not_filed") pts += 0;
    else pts += 2;

    // B2B tends to underwrite smoother
    if (b2b === "b2b") pts += 2;
    else if (b2b === "b2c") pts += 1;

    // Liens / defaults
    if (liens === "none") pts += 5;
    else if (liens === "minor") pts += 2;
    else if (liens === "major") pts -= 8;
    else pts += 0;

    pts = Math.max(0, Math.min(100, pts));

    // Banding
    let tier = "Borderline";
    let state = "warn";
    if (pts >= 75) { tier = "Strong"; state = "good"; }
    else if (pts < 55) { tier = "Not Ready"; state = "bad"; }

    // Recommendations (high level)
    const recs = [];

    const sbaLikely = (months >= 24 && revenue >= 25000 && (fico === "680_719" || fico === "720_plus") && liens !== "major");
    const bankTermLikely = (months >= 12 && revenue >= 30000 && (fico === "680_719" || fico === "720_plus") && liens !== "major");
    const altTerm = (months >= 6 && revenue >= 15000 && liens !== "major");
    const mcaRbf = (revenue >= 10000 && liens !== "major");

    if (sbaLikely) recs.push("SBA 7(a) / bank-backed term loan (best pricing, more paperwork)");
    if (bankTermLikely) recs.push("Conventional term loan / LOC (faster than SBA if you qualify)");
    if (altTerm) recs.push("Alt term loan (speed > price, lighter docs)");
    if (mcaRbf) recs.push("Revenue-based advance (for speed; watch factor rates)");
    if (recs.length === 0) recs.push("Prep phase (clean up docs + stabilize revenue before applying)");

    // Next steps checklist
    const next = [];
    next.push("Last 4–6 months business bank statements (clean PDFs).");
    if (taxes !== "filed_clean") next.push("Get taxes filed/organized (lenders will ask).");
    if (fico === "below_580") next.push("Credit improvement sprint (utilization + disputes + payment history).");
    if (liens === "major") next.push("Resolve liens/judgments or be ready to explain + document a plan.");
    if (months < 12) next.push("If you’re new: focus on revenue stability + bank deposits before shopping “cheap money.”");

    // Purpose-based nuance
    const purposeNote = {
      working_capital: "Working capital: lenders focus on deposits, cash flow, and bank behavior.",
      acquisition: "Acquisition: expect deeper diligence (financials, add-backs, DSCR, seller note, down payment).",
      inventory: "Inventory: show velocity, margins, and tight cash conversion cycle.",
      refinance: "Refi: you’ll need payoff letters + proof the refi improves cash flow."
    }[purpose] || "";

    setText("out_score", pts.toFixed(0) + "/100");
    setText("out_tier", tier);
    setText("out_recs", recs.map(r => "• " + r).join("\n"));
    setText("out_next", next.map(n => "• " + n).join("\n"));
    setText("out_note", purposeNote);

    badge(state, tier + " • " + pts.toFixed(0) + "/100");

    // Attach to lead form hidden field if present (for Attach Results button)
    const payload = {
      score: pts,
      tier,
      inputs: {
        months_in_business: months,
        monthly_revenue: revenue,
        avg_bank_balance: avgBal,
        credit_bucket: fico,
        profitability: profit,
        taxes,
        liens,
        customer_type: b2b,
        purpose
      },
      recommendations: recs,
      next_steps: next
    };
    window.DF_FUNDABILITY_RESULTS = payload;

    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function reset(){
    const defaults = {
      in_months: 18,
      in_rev: 45000,
      in_bal: 25000,
      in_fico: "680_719",
      in_profit: "profitable",
      in_taxes: "filed_clean",
      in_b2b: "b2b",
      in_liens: "none",
      in_purpose: "acquisition"
    };
    Object.keys(defaults).forEach(k => { const el = $(k); if (el) el.value = defaults[k]; });
    score();
  }

  function wire(){
    const ids = ["in_months","in_rev","in_bal","in_fico","in_profit","in_taxes","in_b2b","in_liens","in_purpose"];
    const handler = DF.debounce ? DF.debounce(score, 120) : score;
    ids.forEach(id => { const el = $(id); if (el) el.addEventListener("input", handler); });

    $("fq_calc")?.addEventListener("click", score);
    $("fq_reset")?.addEventListener("click", reset);

    score();
  }

  window.addEventListener("load", wire);
})();
