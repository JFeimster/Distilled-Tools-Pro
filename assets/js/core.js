// Distilled Tools Pro — shared helpers
(function(){
  const DF = window.DF || (window.DF = {});

  DF.qs = (sel, root=document) => root.querySelector(sel);
  DF.qsa = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  DF.getParam = (key) => new URLSearchParams(location.search).get(key);

  DF.money = (n) => {
    if (!isFinite(n)) return "—";
    return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  };

  DF.percent = (n, digits=1) => {
    if (!isFinite(n)) return "—";
    return (n*100).toFixed(digits) + "%";
  };

  DF.clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  DF.debounce = (fn, wait=150) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };
})();
