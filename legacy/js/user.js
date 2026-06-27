/* user.js — verify + browse for the public page */
(function () {
  "use strict";
  Store.seedIfEmpty();

  const codeInput = document.getElementById("codeInput");
  const verifyBtn = document.getElementById("verifyBtn");
  const result = document.getElementById("result");
  const catalog = document.getElementById("catalog");
  const search = document.getElementById("search");

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function money(n) {
    return "₦" + Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 });
  }

  // inline SVG icons (24px viewBox, drawn at 22px)
  const ICONS = {
    check:
      "<svg class='icon' width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>",
    cross:
      "<svg class='icon' width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='9'/><path d='m15 9-6 6M9 9l6 6'/></svg>",
    alert:
      "<svg class='icon' width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'/><path d='M12 9v4M12 17h.01'/></svg>",
  };

  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function timelineHTML(productId) {
    const events = Store.events(productId);
    if (!events.length) return "";
    const items = events
      .map((ev, i) => {
        const current = i === events.length - 1 ? " class='current'" : "";
        return (
          "<li" + current + "><div class='tl-status'>" + escapeHtml(ev.status) + "</div>" +
          "<div class='tl-meta'>" + fmtDate(ev.date) +
          (ev.location ? " · <span class='loc'>" + escapeHtml(ev.location) + "</span>" : "") +
          "</div></li>"
        );
      })
      .join("");
    return (
      "<div class='meta' style='margin-top:14px'><b>Product journey</b></div>" +
      "<ul class='timeline'>" + items + "</ul>"
    );
  }

  function render(kind, title, meta, extra) {
    result.className = "result show " + kind;
    const icon =
      kind === "authentic" ? ICONS.check : kind === "not_found" ? ICONS.cross : ICONS.alert;
    result.innerHTML =
      icon + "<div><h3>" + title + "</h3><div class='meta'>" + meta + "</div>" + (extra || "") + "</div>";
  }

  function showResult() {
    const res = Store.verify(codeInput.value);

    if (res.status === "empty") {
      render("flagged", "Enter a code", "Type the authenticity code from your product.");
      return;
    }
    if (res.status === "not_found") {
      render(
        "not_found",
        "Not authentic",
        "No product matches code <b>" + escapeHtml(res.code) + "</b>. This item may be counterfeit."
      );
      return;
    }
    if (res.status === "flagged") {
      render(
        "flagged",
        "Flagged item",
        "<b>" + escapeHtml(res.product.name) + "</b> exists in our registry but is flagged as not authentic. Contact the seller."
      );
      return;
    }
    // authentic
    const p = res.product;
    render(
      "authentic",
      "Authentic",
      "<b>" + escapeHtml(p.name) + "</b>" +
        (p.sku ? " · SKU " + escapeHtml(p.sku) : "") +
        (p.category ? " · " + escapeHtml(p.category) : "") +
        "<br/>Verified as a genuine product.",
      timelineHTML(p.id)
    );
  }

  function renderCatalog() {
    const q = (search.value || "").toLowerCase().trim();
    const products = Store.all().filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });

    if (products.length === 0) {
      catalog.innerHTML = "<div class='empty'>No products found.</div>";
      return;
    }

    catalog.innerHTML = products
      .map((p) => {
        const tick =
          "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>";
        const badge = p.authentic
          ? "<span class='badge ok'>" + tick + "Authentic</span>"
          : "<span class='badge flag'>Flagged</span>";
        const stock =
          p.quantity > 0
            ? "<span class='sub'>" + p.quantity + " in stock</span>"
            : "<span class='badge low'>Out of stock</span>";
        return (
          "<article class='product'>" +
          Store.thumbHTML(p) +
          badge +
          "<div class='name'>" + escapeHtml(p.name) + "</div>" +
          "<div class='sub'>" + escapeHtml(p.category || "Uncategorized") +
          (p.sku ? " · " + escapeHtml(p.sku) : "") + "</div>" +
          "<div class='price'>" + money(p.price) + "</div>" +
          stock +
          "<div class='code'>" + escapeHtml(p.code) + "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  verifyBtn.addEventListener("click", showResult);
  codeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") showResult();
  });
  search.addEventListener("input", renderCatalog);

  renderCatalog();
})();
