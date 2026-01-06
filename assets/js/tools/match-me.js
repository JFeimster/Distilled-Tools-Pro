// Match Me Wizard — Distilled Tools Pro (Stage 8)
// Inputs -> recommend top 3 partners + link to filtered directory.
// Educational only. Not an approval or offer.
(function(){
  const DF = window.DF || {};
  const qs = (s, r=document) => r.querySelector(s);
  const qsa = (s, r=document) => Array.from(r.querySelectorAll(s));

  let PARTNERS = [];
  let PAGE_MAP = null;
  let SLUG_MAP = null;

  function normalizeTag(t){ return String(t||"").trim().toLowerCase(); }

  function parseMoney(x){
    if (x === null || x === undefined) return null;
    const s = String(x).replace(/[$,\s]/g,"").trim();
    const n = Number(s);
    return isFinite(n) ? n : null;
  }

  function parseIntLoose(x){
    if (x === null || x === undefined) return null;
    const s = String(x).replace(/[^0-9]/g,"").trim();
    if (!s) return null;
    const n = parseInt(s, 10);
    return isFinite(n) ? n : null;
  }

  function partnerSlug(name){
    if (!SLUG_MAP) return null;
    return SLUG_MAP.get(String(name||"").toLowerCase()) || null;
  }

  function buildInternalLinks(p){
    if (!PAGE_MAP) return [];
    const partnerTags = (p.type_tags||[]).map(normalizeTag);
    const expanded = new Set(partnerTags);

    const aliasMap = PAGE_MAP.tag_aliases || {};
    Object.keys(aliasMap).forEach(key => {
      const syn = (aliasMap[key] || []).map(normalizeTag);
      if (partnerTags.some(t => syn.includes(t))) expanded.add(normalizeTag(key));
    });

    const pages = PAGE_MAP.pages || [];
    const matched = [];
    pages.forEach(pg => {
      const pgTags = (pg.tags || []).map(normalizeTag);
      if (Array.from(expanded).some(t => pgTags.includes(t))) {
        matched.push({ label: pg.label || "Learn more", url: pg.url });
      }
    });

    // de-dupe by url
    const seen = new Set();
    const out = [];
    matched.forEach(x => {
      if (!x.url || seen.has(x.url)) return;
      seen.add(x.url);
      out.push(x);
    });

    if (!out.length && Array.isArray(PAGE_MAP.default_internal_links)) return PAGE_MAP.default_internal_links;
    return out.slice(0, 2);
  }

  function getInputs(){
    return {
      months: parseIntLoose(qs("#mm_months").value) || 0,
      revenue: parseMoney(qs("#mm_rev").value) || 0,
      avgBal: parseMoney(qs("#mm_bal").value) || 0,
      fico: parseIntLoose(qs("#mm_fico").value) || 0,
      startups: qs("#mm_startup").value === "yes",
      sole: qs("#mm_sole").value === "yes",
      product: qs("#mm_product").value,
      urgency: qs("#mm_urgency").value,
      strict: qs("#mm_strict") ? qs("#mm_strict").value : "balanced",
      conf: qs("#mm_conf") ? qs("#mm_conf").value : "normal"
    };
  }

  function productToTags(product){
    const map = {
      acquisition: ["term loan","sba","line of credit","revenue based financing"],
      working_capital: ["line of credit","term loan","revenue based financing","mca","invoice factoring"],
      inventory: ["revenue based financing","term loan","line of credit"],
      real_estate: ["hard money","bridge loan","fix & flip","commercial mortgage"],
      equipment: ["equipment financing","equipment loan"],
      personal: ["personal loan","home equity","heloc"]
    };
    return map[product] || [];
  }

  function scorePartner(p, inp){
    let score = 50;

    const strict = inp.strict || "balanced";
    const conf = inp.conf || "normal";
    // Strictness controls how hard we punish being under minimums.
    const penaltyMult = (strict === "conservative") ? 1.25 : (strict === "aggressive") ? 0.75 : 1.0;
    // Confidence controls how much we trust the input numbers (rough estimates should be less decisive).
    const confMult = (conf === "rough") ? 0.85 : (conf === "verified") ? 1.05 : 1.0;

    // Hard eligibility checks (soft-fail, not disqualifying unless badly off)
    const minFico = parseIntLoose(p.min_credit_score);
    const minRev = parseMoney(p.min_monthly_rev);
    const tib = parseIntLoose(p.time_in_business_months);

    // Credit
    if (minFico){
      if (inp.fico >= minFico) score += 10;
      else score -= penaltyMult * Math.min(20, (minFico - inp.fico) / 10 * 2);
    } else {
      score += 2;
    }

    // Revenue
    if (minRev){
      if (inp.revenue >= minRev) score += 10;
      else score -= penaltyMult * Math.min(20, ((minRev - inp.revenue) / Math.max(1, minRev)) * 30);
    } else {
      score += 2;
    }

    // Time in business
    if (tib){
      if (inp.months >= tib) score += 8;
      else score -= penaltyMult * Math.min(18, ((tib - inp.months) / Math.max(1, tib)) * 24);
    } else {
      score += 1;
    }

    // Startups / sole props
    if (inp.startups){
      if (p.accepts_startups === true) score += 6;
      else if (p.accepts_startups === false) score -= penaltyMult * 12;
      else score -= penaltyMult * 3;
    }
    if (inp.sole){
      if (p.accepts_sole_props === true) score += 6;
      else if (p.accepts_sole_props === false) score -= 12;
      else score -= penaltyMult * 3;
    }

    // Product tag fit
    const desired = productToTags(inp.product).map(normalizeTag);
    const ptags = (p.type_tags||[]).map(normalizeTag);
    const matches = desired.filter(t => ptags.some(x => x.includes(t) || t.includes(x))).length;

    const productMult = (strict === "aggressive") ? 1.15 : (strict === "conservative") ? 0.90 : 1.0;

    if (desired.length){
      if (matches >= 2) score += productMult * 16;
      else if (matches === 1) score += productMult * 9;
      else score -= penaltyMult * 8;
    }

    // Urgency (speed vs price)
    // We'll bias "fast" to MCA/RBF/factoring tags, "best" to SBA/term/LOC
    const fastBias = ptags.join(" ");
    if (inp.urgency === "fast"){
      if (/(mca|cash advance|revenue|rbf|factoring)/.test(fastBias)) score += 6;
      if (/(sba)/.test(fastBias)) score -= 2;
    } else if (inp.urgency === "best"){
      if (/(sba|term loan|line of credit|loc)/.test(fastBias)) score += 6;
      if (/(mca|cash advance)/.test(fastBias)) score -= 3;
    }

    // Bank strength (small bump)
    if (inp.avgBal >= 25000) score += 2;
    if (inp.avgBal >= 75000) score += 2;

        // Confidence dampening/boosting around neutral (50)
    score = 50 + (score - 50) * confMult;

    // clamp
    score = Math.max(0, Math.min(100, score));
    return { score, matches, minFico, minRev, tib };
  }

  function badge(score){
    if (score >= 78) return { state: "good", label: "Strong fit" };
    if (score >= 60) return { state: "warn", label: "Decent fit" };
    return { state: "bad", label: "Long shot" };
  }

  function renderResults(results, inp){
    const wrap = qs("#mm_results");
    const top = results.slice(0, 3);

    qs("#mm_count").textContent = String(results.length);

    if (!top.length){
      wrap.innerHTML = `<div class="card"><div class="card-title">No matches</div><p class="muted">Try loosening filters or selecting a different product lane.</p></div>`;
      return;
    }

    wrap.innerHTML = top.map(r => {
      const p = r.partner;
      const b = badge(r.score);
      const slug = partnerSlug(p.name);
      const internal = buildInternalLinks(p);

      const internalHtml = internal.length
        ? `<div class="muted" style="margin-top:10px;"><strong>Learn more:</strong> ${internal.map(a => `<a href="${a.url}" target="_blank" rel="noopener">${a.label}</a>`).join(" • ")}</div>`
        : "";

      const apply = p.affiliate_url
        ? `<a class="btn btn-small btn-primary" href="${p.affiliate_url}" target="_blank" rel="noopener">Apply / Learn more</a>`
        : `<a class="btn btn-small btn-primary" href="https://www.distilledfunding.com/marketplace" target="_blank" rel="noopener">View Marketplace</a>`;

      const details = slug ? `<a class="btn btn-small" href="/partners/${slug}/">View details</a>` : "";

      const why = [];
      if (r.meta.minFico) why.push(`Min FICO: ${r.meta.minFico} (${inp.fico || "?"})`);
      if (r.meta.minRev) why.push(`Min rev: $${Math.round(r.meta.minRev).toLocaleString()}/mo (${Math.round(inp.revenue).toLocaleString()})`);
      if (r.meta.tib) why.push(`Time in biz: ${r.meta.tib}mo (${inp.months})`);
      if (r.matches) why.push(`Product match: ${r.matches} tag hit${r.matches===1?"":"s"}`);

      return `
        <div class="card">
          <div style="display:flex; gap:10px; align-items:flex-start; justify-content:space-between;">
            <div>
              <div class="card-title">${p.name}</div>
              <div class="tag-row">
                <span class="pill" data-state="${b.state}">${b.label} • ${Math.round(r.score)}/100</span>
                ${(p.status ? `<span class="tag">${p.status}</span>` : "")}
                ${(p.accepts_startups === true ? `<span class="tag">Startups OK</span>` : "")}
                ${(p.accepts_sole_props === true ? `<span class="tag">Sole props OK</span>` : "")}
              </div>
            </div>
          </div>

          <div class="muted" style="margin-top:10px;">
            <strong>Why this shows up:</strong><br/>
            ${why.length ? why.map(x => "• " + x).join("<br/>") : "• Based on your inputs and available partner data."}
          </div>

          <div class="cta-row" style="margin-top:12px; gap:10px; flex-wrap:wrap;">
            ${apply}
            ${details}
          </div>

          ${internalHtml}
        </div>
      `;
    }).join("");

    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function buildDirectoryLink(inp){
    const tags = productToTags(inp.product);
    const usp = new URLSearchParams();
    if (inp.startups) usp.set("startups","1");
    if (inp.sole) usp.set("sole","1");
    // Add multiple tag params
    tags.slice(0, 4).forEach(t => usp.append("tag", t));
    return "/directory/?" + usp.toString();
  }

  function run(){
    const inp = getInputs();

    const results = PARTNERS.map(p => {
      const meta = scorePartner(p, inp);
      return { partner: p, score: meta.score, matches: meta.matches, meta };
    }).sort((a,b)=> b.score - a.score);

    renderResults(results, inp);

    const dirLink = buildDirectoryLink(inp);
    const a = qs("#mm_open_dir");
    a.href = dirLink + (dirLink.includes("?") ? "&" : "?") + "embed=1";
  }

  async function load(){
    const [partnersRes, mapRes, slugsRes] = await Promise.all([
      fetch("/assets/data/partners.json", { cache: "no-store" }),
      fetch("/assets/data/product-pages.json", { cache: "no-store" }).catch(() => null),
      fetch("/assets/data/partner-slugs.json", { cache: "no-store" }).catch(() => null)
    ]);

    const pData = await partnersRes.json().catch(() => ({}));
    PARTNERS = (pData && pData.partners) ? pData.partners : [];

    if (mapRes && mapRes.ok) PAGE_MAP = await mapRes.json().catch(() => null);
    if (slugsRes && slugsRes.ok){
      const sData = await slugsRes.json().catch(() => null);
      const arr = (sData && sData.slugs) ? sData.slugs : [];
      SLUG_MAP = new Map(arr.map(x => [String(x.name||"").toLowerCase(), x.slug]));
    }

    run();
  }

  function wire(){
    const ids = ["mm_months","mm_rev","mm_bal","mm_fico","mm_startup","mm_sole","mm_product","mm_urgency","mm_strict","mm_conf"];
    const handler = DF.debounce ? DF.debounce(run, 160) : run;
    ids.forEach(id => qs("#"+id)?.addEventListener("input", handler));
    ids.forEach(id => qs("#"+id)?.addEventListener("change", handler));
    qs("#mm_reset")?.addEventListener("click", () => {
      qs("#mm_months").value = 18;
      qs("#mm_rev").value = 45000;
      qs("#mm_bal").value = 25000;
      qs("#mm_fico").value = 680;
      qs("#mm_startup").value = "no";
      qs("#mm_sole").value = "no";
      qs("#mm_product").value = "working_capital";
      qs("#mm_urgency").value = "balanced";
      if (qs("#mm_strict")) qs("#mm_strict").value = "balanced";
      if (qs("#mm_conf")) qs("#mm_conf").value = "normal";
      run();
    });
  }

  window.addEventListener("load", () => { wire(); load(); });
})();
