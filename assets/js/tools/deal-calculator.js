// Deal Calculator (Tool Module) — Distilled Tools Pro
// Depends on window.DF helpers from /assets/js/core.js
(function(){
  const DF = window.DF || {};
  const $ = (id) => document.getElementById(id);

  function num(id, fallback=0){
    const v = +($(id)?.value ?? fallback);
    return isFinite(v) ? v : fallback;
  }

  function monthlyPayment(principal, annualRatePct, years){
    principal = Math.max(0, principal);
    const r = (Math.max(0, annualRatePct) / 100) / 12;
    const n = Math.max(1, Math.round(years * 12));
    if (principal === 0) return 0;
    if (r === 0) return principal / n;
    return principal * (r * Math.pow(1+r, n)) / (Math.pow(1+r, n) - 1);
  }

  function setText(id, text){
    const el = $(id);
    if (el) el.textContent = text;
  }

  function badge(state, msg){
    const el = $("healthTag");
    if (!el) return;

    el.textContent = msg;

    // Default neutral
    el.dataset.state = state || "neutral";
  }

  function calculate(){
    const price = num("p_price", 0);

    const downPct = DF.clamp ? DF.clamp(num("p_down_pct", 0), 0, 100) : Math.max(0, Math.min(100, num("p_down_pct", 0)));
    const sellerPct = DF.clamp ? DF.clamp(num("p_seller_pct", 0), 0, 100) : Math.max(0, Math.min(100, num("p_seller_pct", 0)));

    const bankPct = 100 - downPct - sellerPct;

    const downAmt   = price * (downPct/100);
    const sellerAmt = price * (sellerPct/100);
    const bankAmt   = price * (bankPct/100);

    const sellerRate = num("p_seller_rate", 0);
    const sellerYrs  = Math.max(1, num("p_seller_years", 5));

    const bankRate = num("p_bank_rate", 0);
    const bankYrs  = Math.max(1, num("p_bank_years", 10));

    const sellerPmtM = monthlyPayment(sellerAmt, sellerRate, sellerYrs);
    const bankPmtM   = monthlyPayment(bankAmt, bankRate, bankYrs);
    const totalPmtM  = sellerPmtM + bankPmtM;
    const totalPmtY  = totalPmtM * 12;

    const ebitda = num("p_ebitda", 0);
    const salary = num("p_owner_salary", 0);
    const capex  = num("p_capex", 0);
    const wc     = num("p_wc", 0);
    const otherDebt = num("p_other_debt", 0);

    const cashAvail = Math.max(0, (ebitda - salary - capex - wc - otherDebt));
    const dscr = totalPmtY > 0 ? (cashAvail / totalPmtY) : Infinity;

    const money = DF.money || ((n)=>String(n));
    setText("out_down", money(downAmt));
    setText("out_bank_pct", isFinite(bankPct) ? bankPct.toFixed(1) + "%" : "—");

    setText("out_monthly", money(totalPmtM) + " / mo");
    setText("out_breakdown", "Seller: " + money(sellerPmtM) + " • Bank/SBA: " + money(bankPmtM));

    setText("out_dscr", isFinite(dscr) ? dscr.toFixed(2) + "x" : "—");
    setText("out_cash", "Cash available: " + money(cashAvail) + " • Annual debt: " + money(totalPmtY));

    // Guidance bands
    if (bankPct < 0) {
      badge("bad", "Fix % totals (over 100%)");
    } else if (dscr >= 1.35) {
      badge("good", "Strong (DSCR ≥ 1.35x)");
    } else if (dscr >= 1.20) {
      badge("warn", "Borderline (DSCR 1.20–1.34x)");
    } else if (isFinite(dscr)) {
      badge("bad", "Risky (DSCR < 1.20x)");
    } else {
      badge("neutral", "Ready");
    }

    // Nudge embed height recalculation
    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function reset(){
    const defaults = {
      p_price: 500000,
      p_down_pct: 15,
      p_seller_pct: 25,
      p_seller_rate: 8.5,
      p_seller_years: 5,
      p_bank_rate: 11.25,
      p_bank_years: 10,
      p_ebitda: 175000,
      p_owner_salary: 80000,
      p_capex: 15000,
      p_wc: 10000,
      p_other_debt: 0
    };
    Object.keys(defaults).forEach(k => { const el = $(k); if (el) el.value = defaults[k]; });
    calculate();
  }

  function wire(){
    const calcBtn = $("calcBtn");
    const resetBtn = $("resetBtn");

    if (calcBtn) calcBtn.addEventListener("click", calculate);
    if (resetBtn) resetBtn.addEventListener("click", reset);

    const ids = [
      "p_price","p_down_pct","p_seller_pct","p_seller_rate","p_seller_years",
      "p_bank_rate","p_bank_years","p_ebitda","p_owner_salary","p_capex","p_wc","p_other_debt"
    ];

    const handler = DF.debounce ? DF.debounce(calculate, 120) : calculate;
    ids.forEach(id => {
      const el = $(id);
      if (el) el.addEventListener("input", handler);
    });

    calculate();
  }

  window.addEventListener("load", wire);
})();
