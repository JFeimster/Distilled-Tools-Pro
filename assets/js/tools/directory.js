// Directory (Lender/Product Finder) — Distilled Tools Pro (Stage 5)
// Loads /assets/data/partners.json and renders searchable, filterable cards.
(function(){
  const DF = window.DF || {};
  const qs = (s, r=document) => r.querySelector(s);
  const qsa = (s, r=document) => Array.from(r.querySelectorAll(s));

  let PARTNERS = [];
  let PAGE_MAP = null;
  let SLUG_MAP = null;

  function normalizeTag(t){
    return String(t||"").trim().toLowerCase();
  }

  function tagsForPartner(p){
    return (p.type_tags||[]).map(normalizeTag);
  }

  function partnerSlug(p){
    if (!SLUG_MAP) return null;
    return SLUG_MAP.get(String(p.name||"").toLowerCase()) || null;
  }

  function buildInternalLinks(p){
    if (!PAGE_MAP) return [];
    const partnerTags = tagsForPartner(p);
    const expanded = new Set(partnerTags);

    const aliasMap = PAGE_MAP.tag_aliases || {};
    Object.keys(aliasMap).forEach(key => {
      const syn = (aliasMap[key] || []).map(normalizeTag);
      if (partnerTags.some(t => syn.includes(t))) expanded.add(String(key).toLowerCase());
    });

    const pages = PAGE_MAP.pages || [];
    const matched = [];

    pages.forEach(pg => {
      const pgTags = (pg.tags || []).map(normalizeTag);
      const hit = Array.from(expanded).some(t => pgTags.includes(t));
      if (hit) matched.push({ label: pg.label, url: pg.url });
    });

    const seen = new Set();
    const out = [];
    matched.forEach(x => {
      if (!x.url || seen.has(x.url)) return;
      seen.add(x.url);
      out.push({ label: x.label || "Learn more", url: x.url });
    });

    if (!out.length && Array.isArray(PAGE_MAP.default_internal_links)) {
      return PAGE_MAP.default_internal_links;
    }
    return out.slice(0, 3);
  }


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

  function uniq(arr){
    return Array.from(new Set(arr.filter(Boolean)));
  }

  function esc(s){
    return String(s||"")
      .replaceAll("&","&amp;")
      .replaceAll("<","&lt;")
      .replaceAll(">","&gt;")
      .replaceAll('"',"&quot;")
      .replaceAll("'","&#39;");
  }

  function pill(text){
    return `<span class="tag">${esc(text)}</span>`;
  }

  function buildCard(p){
    const tags = (p.type_tags||[]).slice(0, 8).map(pill).join("");
    const status = p.status ? `<span class="tag">${esc(p.status)}</span>` : "";
    const startup = (p.accepts_startups === true) ? `<span class="tag">Startups OK</span>` : "";
    const sole = (p.accepts_sole_props === true) ? `<span class="tag">Sole props OK</span>` : "";

    const commission = p.commission ? `<div class="muted" style="margin-top:8px;"><strong>Commission:</strong> ${esc(p.commission)}</div>` : "";
    const states = p.states ? `<div class="muted" style="margin-top:6px;"><strong>States:</strong> ${esc(p.states)}</div>` : "";

    const link = p.affiliate_url
      ? `<a class="btn btn-small btn-primary" href="${esc(p.affiliate_url)}" target="_blank" rel="noopener">Apply / Learn more</a>`
      : `<a class="btn btn-small" href="https://www.distilledfunding.com/marketplace" target="_blank" rel="noopener">View Marketplace</a>`;

    // Internal links (Wix product pages) — driven by /assets/data/product-pages.json
    const internalLinks = buildInternalLinks(p);
    const internal = internalLinks.length
      ? `
        <div class="muted" style="margin-top:10px;">
          <strong>Learn more:</strong> ${internalLinks.map(a => `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.label)}</a>`).join(" • ")}
        </div>
      `
      : "";

    return `
      <div class="card dir-card">
        <div style="display:flex; align-items:flex-start; gap:10px; justify-content:space-between;">
          <div>
            <div class="card-title">${esc(p.name)}</div>
            <div class="tag-row">${status}${startup}${sole}${tags}</div>
          </div>
        </div>

        ${commission}
        ${states}
        ${p.notes ? `<div class="muted" style="margin-top:6px;">${esc(p.notes)}</div>` : ""}

        <div class="cta-row" style="margin-top:12px; gap:10px; align-items:center;">
          ${link}
          ${partnerSlug(p) ? `<a class="btn btn-small" href="/partners/${partnerSlug(p)}/">View details</a>` : ""}
        </div>

        ${internal}
      </div>
    `;
  }

  function matches(p, q){
    if (!q) return true;
    const hay = [
      p.name,
      p.status,
      (p.type_tags||[]).join(" "),
      p.commission,
      p.states,
      p.notes
    ].join(" ").toLowerCase();
    return hay.includes(q.toLowerCase());
  }

  function matchesTags(p, selectedTags){
    if (!selectedTags.length) return true;
    const set = new Set((p.type_tags||[]).map(t => String(t).toLowerCase()));
    // AND match: must include all selected tags
    return selectedTags.every(t => set.has(String(t).toLowerCase()));
  }

  
  function matchesNumeric(p){
    const fico = parseIntLoose(qs("#f_fico")?.value);
    const rev = parseMoney(qs("#f_rev")?.value);
    const tib = parseIntLoose(qs("#f_tib")?.value);
    const knownOnly = qs("#f_known_only")?.checked;

    const minFico = parseIntLoose(p.min_credit_score);
    const minRev = parseMoney(p.min_monthly_rev);
    const minTib = parseIntLoose(p.time_in_business_months);

    // If user didn't enter a value, don't filter on it.
    // If partner doesn't have a minimum and knownOnly is checked, exclude it.
    if (fico !== null){
      if (minFico !== null){
        if (fico < minFico) return false;
      } else if (knownOnly) return false;
    }

    if (rev !== null){
      if (minRev !== null){
        if (rev < minRev) return false;
      } else if (knownOnly) return false;
    }

    if (tib !== null){
      if (minTib !== null){
        if (tib < minTib) return false;
      } else if (knownOnly) return false;
    }

    return true;
  }

function matchesToggles(p){
    const startupsOnly = qs("#f_startups").checked;
    const soleOnly = qs("#f_sole").checked;

    if (startupsOnly && p.accepts_startups !== true) return false;
    if (soleOnly && p.accepts_sole_props !== true) return false;
    return true;
  }

  function render(){
    const q = (qs("#q")?.value || "").trim();
    const selectedTags = qsa('input[name="tag"]:checked').map(i => i.value);

    const list = qs("#list");
    if (!list) return;

    const filtered = PARTNERS
      .filter(p => matches(p, q))
      .filter(p => matchesTags(p, selectedTags))
      .filter(p => matchesNumeric(p))
      .filter(() => matchesToggles(p));

    qs("#count").textContent = String(filtered.length);

    list.innerHTML = filtered.map(buildCard).join("") || `
      <div class="card">
        <div class="card-title">No matches</div>
        <p class="muted">Try removing filters or searching by a broader term (e.g., “MCA”, “Marketplace”, “Line of Credit”).</p>
      </div>
    `;

    if (typeof DF.postEmbedHeight === "function") DF.postEmbedHeight();
  }

  function buildTagFilters(){
    const allTags = uniq(PARTNERS.flatMap(p => p.type_tags || []))
      .sort((a,b)=>String(a).localeCompare(String(b)));

    const wrap = qs("#tagFilters");
    if (!wrap) return;

    wrap.innerHTML = allTags.map(t => {
      const id = "tag_" + t.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      return `
        <label class="tag-check" for="${esc(id)}">
          <input id="${esc(id)}" type="checkbox" name="tag" value="${esc(t)}" />
          <span>${esc(t)}</span>
        </label>
      `;
    }).join("");

    qsa('input[name="tag"]', wrap).forEach(i => i.addEventListener("change", render));
  }

  
  function applyParams(){
    const usp = new URLSearchParams(window.location.search || "");
    const q = usp.get("q");
    const startups = usp.get("startups");
    const sole = usp.get("sole");
    const tags = usp.getAll("tag");
    const minFico = usp.get("min_fico");
    const minRev = usp.get("min_rev");
    const minTib = usp.get("min_tib");
    const knownOnly = usp.get("known_only");

    if (q !== null && qs("#q")) qs("#q").value = q;

    if (startups === "1") qs("#f_startups").checked = true;
    if (sole === "1") qs("#f_sole").checked = true;

    if (minFico !== null && qs("#f_fico")) qs("#f_fico").value = minFico;
    if (minRev !== null && qs("#f_rev")) qs("#f_rev").value = minRev;
    if (minTib !== null && qs("#f_tib")) qs("#f_tib").value = minTib;
    if (knownOnly === "1" && qs("#f_known_only")) qs("#f_known_only").checked = true;

    if (tags && tags.length){
      // Tag checkboxes are built dynamically; delay until after buildTagFilters()
      window.__DF_TAG_PARAMS = tags;
    }
  }

  async function load(){
    const [partnersRes, mapRes, slugsRes] = await Promise.all([
      fetch("/assets/data/partners.json", { cache: "no-store" }),
      fetch("/assets/data/product-pages.json", { cache: "no-store" }).catch(() => null),
      fetch("/assets/data/partner-slugs.json", { cache: "no-store" }).catch(() => null)
    ]);

    const partnersData = await partnersRes.json().catch(() => ({}));
    PARTNERS = (partnersData && partnersData.partners) ? partnersData.partners : [];

    if (mapRes && mapRes.ok){
      PAGE_MAP = await mapRes.json().catch(() => null);
    } else {
      PAGE_MAP = null;
    }

    if (slugsRes && slugsRes.ok){
      const sdata = await slugsRes.json().catch(() => null);
      const arr = (sdata && sdata.slugs) ? sdata.slugs : [];
      SLUG_MAP = new Map(arr.map(x => [String(x.name||"").toLowerCase(), x.slug]));
    } else {
      SLUG_MAP = null;
    }

    buildTagFilters();

    if (window.__DF_TAG_PARAMS && window.__DF_TAG_PARAMS.length){
      const want = window.__DF_TAG_PARAMS.map(t => String(t||"").toLowerCase());
      qsa('input[name="tag"]').forEach(i => {
        if (want.includes(String(i.value||"").toLowerCase())) i.checked = true;
      });
      window.__DF_TAG_PARAMS = null;
    }
    render();
  }

  function wire(){
    qs("#q")?.addEventListener("input", (DF.debounce ? DF.debounce(render, 120) : render));
    qs("#clear")?.addEventListener("click", () => {
      qs("#q").value = "";
      qsa('input[name="tag"]:checked').forEach(i => i.checked = false);
      qs("#f_startups").checked = false;
      qs("#f_sole").checked = false;
      if (qs("#f_fico")) qs("#f_fico").value = "";
      if (qs("#f_rev")) qs("#f_rev").value = "";
      if (qs("#f_tib")) qs("#f_tib").value = "";
      if (qs("#f_known_only")) qs("#f_known_only").checked = false;
      render();
    });
    qs("#f_startups")?.addEventListener("change", render);
    qs("#f_sole")?.addEventListener("change", render);
  }

  window.addEventListener("load", () => { applyParams(); wire(); load(); });
})();
