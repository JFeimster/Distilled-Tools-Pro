// Lead Capture — Distilled Tools Pro (Stage 3)
// - Attaches to forms marked with [data-df-lead-form="1"]
// - Posts JSON to /api/lead
// - Optional: attaches calculator results (from known output fields) when user clicks button
(function(){
  const DF = window.DF || {};
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function setStatus(form, state, msg){
    const el = form.querySelector('[data-df-status="1"]');
    if (!el) return;
    el.dataset.state = state || "neutral";
    el.textContent = msg || "Ready";
  }

  function normalizePhone(p){
    if (!p) return "";
    return String(p).replace(/[^0-9+]/g, "").slice(0, 20);
  }

  function collectCalculatorResults(){
    // Supports Deal Calculator fields if present
    const get = (id) => document.getElementById(id)?.textContent?.trim() || "";
    const fundability = window.DF_FUNDABILITY_RESULTS || null;
    const results = {
      down_payment: get("out_down"),
      bank_pct: get("out_bank_pct"),
      monthly_payment: get("out_monthly"),
      payment_breakdown: get("out_breakdown"),
      dscr: get("out_dscr"),
      cash_summary: get("out_cash"),
      health: document.getElementById("healthTag")?.textContent?.trim() || ""
    };
    // Return only if we have at least something meaningful
    const hasAny = Object.values(results).some(v => v && v !== "—");
    if (fundability) return { ...results, fundability };
    return hasAny ? results : null;
  }

  async function postLead(payload){
    const res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.message || "Submission failed.";
      throw new Error(msg);
    }
    return data;
  }

  function wireForm(form){
    const statusPill = form.querySelector('[data-df-status="1"]');
    if (statusPill) statusPill.dataset.state = "neutral";

    const attachBtn = form.querySelector('[data-df-fill-results="1"]');
    if (attachBtn){
      attachBtn.addEventListener("click", () => {
        const results = collectCalculatorResults();
        const hidden = form.querySelector('input[name="tool_results"]');
        if (!results || !hidden){
          setStatus(form, "warn", "No results found");
          return;
        }
        hidden.value = JSON.stringify(results);
        setStatus(form, "good", "Results attached");
        if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      setStatus(form, "neutral", "Sending…");

      const fd = new FormData(form);

      // Bot trap: if honeypot has value, silently succeed
      if ((fd.get("company") || "").toString().trim().length > 0){
        setStatus(form, "good", "Sent");
        form.reset();
        return;
      }

      const consent = (fd.get("consent") || "").toString() === "on";
      if (!consent){
        setStatus(form, "bad", "Consent required");
        return;
      }

      const payload = {
        source: "distilled-tools-pro",
        tool_path: location.pathname,
        embed: (new URLSearchParams(location.search).get("embed") || "") ? true : false,
        ts: Date.now(),
        lead: {
          name: (fd.get("name") || "").toString().trim(),
          email: (fd.get("email") || "").toString().trim(),
          phone: normalizePhone(fd.get("phone") || ""),
          role: (fd.get("role") || "buyer").toString(),
          message: (fd.get("message") || "").toString().trim(),
          purchase_price: (fd.get("purchase_price") || "").toString(),
          cash_down: (fd.get("cash_down") || "").toString(),
          tool_results: (fd.get("tool_results") || "").toString()
        },
        meta: {
          user_agent: navigator.userAgent,
          referrer: document.referrer || ""
        }
      };

      // Basic validation
      if (!payload.lead.name || !payload.lead.email || !payload.lead.message){
        setStatus(form, "bad", "Fill required fields");
        return;
      }

      try{
        const data = await postLead(payload);
        setStatus(form, "good", data?.message || "Sent");
        form.reset();
      } catch(err){
        setStatus(form, "bad", err.message || "Submission failed");
      } finally {
        if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
      }
    });
  }

  window.addEventListener("load", () => {
    $$('form[data-df-lead-form="1"]').forEach(wireForm);
  });
})();
