// Distilled Tools Pro — iframe embed mode + auto height messaging
(function(){
  const DF = window.DF || (window.DF = {});
  const EMBED = DF.getParam ? DF.getParam("embed") : new URLSearchParams(location.search).get("embed");

  if (EMBED === "1" || EMBED === "true") {
    document.body.classList.add("embed");
    // Hide any element marked for embed-hide
    document.querySelectorAll("[data-embed-hide]").forEach(el => el.style.display = "none");
    // Tighten some spacing if desired
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
  }

  // Post height to parent for auto-resize (Wix can use custom code listener, or other hosts)
  function postHeight(){
    // ScrollHeight can be off by a few px due to margins; add a cushion
    const h = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    ) + 8;

    // Only post if framed
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: "DF_EMBED_HEIGHT", height: h, path: location.pathname, ts: Date.now() },
        "*"
      );
    }
  }

  const debounced = (DF.debounce ? DF.debounce(postHeight, 120) : postHeight);

  // Observe size changes
  window.addEventListener("load", postHeight);
  window.addEventListener("resize", debounced);

  // Mutation observer catches dynamic content changes
  try{
    const mo = new MutationObserver(debounced);
    mo.observe(document.documentElement, { childList:true, subtree:true, attributes:true, characterData:true });
  } catch(e){ /* ignore */ }

  // Also ping occasionally for late-loading fonts/images
  setTimeout(postHeight, 400);
  setTimeout(postHeight, 1200);

  // Expose for tools to call after rendering
  DF.postEmbedHeight = postHeight;
})();
