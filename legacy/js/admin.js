/* admin.js — product management + simple auth gate */
(function () {
  "use strict";
  Store.seedIfEmpty();

  const $ = (id) => document.getElementById(id);

  // --- elements ---
  const gate = $("gate");
  const app = $("app");
  const modal = $("modal");
  const rows = $("rows");
  const search = $("search");

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }
  const money = (n) => "₦" + Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 });

  // ---------- login gate ----------
  const SESSION_KEY = "inventory.session.v1";

  function unlock() {
    gate.style.display = "none";
    app.style.display = "block";
    render();
  }

  if (sessionStorage.getItem(SESSION_KEY) === "1") {
    unlock();
  }

  $("loginBtn").addEventListener("click", () => {
    if (Store.checkPassword($("pw").value)) {
      sessionStorage.setItem(SESSION_KEY, "1");
      unlock();
    } else {
      $("loginErr").style.display = "block";
    }
  });
  $("pw").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("loginBtn").click();
  });

  // ---------- stats ----------
  function renderStats(products) {
    $("statProducts").textContent = products.length;
    $("statUnits").textContent = products.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
    const value = products.reduce((s, p) => s + p.price * p.quantity, 0);
    $("statValue").textContent = money(value);
    $("statFlagged").textContent = products.filter((p) => !p.authentic).length;
  }

  // ---------- table ----------
  function render() {
    const q = (search.value || "").toLowerCase().trim();
    const all = Store.all();
    renderStats(all);

    const products = all.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
      );
    });

    $("emptyState").style.display = products.length ? "none" : "block";

    rows.innerHTML = products
      .map((p) => {
        const tick =
          "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>";
        const status = p.authentic
          ? "<span class='badge ok'>" + tick + "Authentic</span>"
          : "<span class='badge flag'>Flagged</span>";
        const qtyBadge =
          p.quantity <= 0 ? " <span class='badge low'>0</span>" : "";
        return (
          "<tr>" +
          "<td><div class='cell-product'>" + Store.thumbHTML(p) + "<b>" + escapeHtml(p.name) + "</b></div></td>" +
          "<td>" + escapeHtml(p.sku || "—") + "</td>" +
          "<td>" + escapeHtml(p.category || "—") + "</td>" +
          "<td>" + p.quantity + qtyBadge + "</td>" +
          "<td>" + money(p.price) + "</td>" +
          "<td class='code-cell'>" + escapeHtml(p.code) + "</td>" +
          "<td>" + status + "</td>" +
          "<td><div class='row-actions'>" +
          "<button class='btn secondary small' data-track='" + p.id + "'>Track</button>" +
          "<button class='btn secondary small' data-edit='" + p.id + "'>Edit</button>" +
          "<button class='btn danger small' data-del='" + p.id + "'>Delete</button>" +
          "</div></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  // ---------- modal ----------
  function openModal(product) {
    $("modalTitle").textContent = product ? "Edit product" : "Add product";
    $("f_id").value = product ? product.id : "";
    $("f_name").value = product ? product.name : "";
    $("f_sku").value = product ? product.sku : "";
    $("f_category").value = product ? product.category : "";
    $("f_quantity").value = product ? product.quantity : 0;
    $("f_price").value = product ? product.price : 0;
    $("f_code").value = product ? product.code : Store.generateCode();
    $("f_image").value = product ? product.image || "" : "";
    $("f_authentic").checked = product ? product.authentic : true;
    updateImgPreview();
    modal.classList.add("show");
    $("f_name").focus();
  }

  function updateImgPreview() {
    const url = $("f_image").value.trim();
    const box = $("imgPreview");
    if (!url) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }
    box.style.display = "block";
    box.innerHTML =
      "<img src='" + url.replace(/'/g, "&#39;") +
      "' alt='preview' style='height:80px;border-radius:6px;border:1px solid var(--line);object-fit:cover' />";
  }

  function closeModal() {
    modal.classList.remove("show");
  }

  function saveFromModal() {
    const name = $("f_name").value.trim();
    if (!name) {
      $("f_name").focus();
      return;
    }
    const data = {
      name,
      sku: $("f_sku").value.trim(),
      category: $("f_category").value.trim(),
      quantity: $("f_quantity").value,
      price: $("f_price").value,
      code: ($("f_code").value.trim() || Store.generateCode()).toUpperCase(),
      image: $("f_image").value.trim(),
      authentic: $("f_authentic").checked,
    };
    const id = $("f_id").value;
    if (id) Store.update(id, data);
    else Store.add(data);
    closeModal();
    render();
  }

  // ---------- events ----------
  $("addBtn").addEventListener("click", () => openModal(null));
  $("genCode").addEventListener("click", () => {
    $("f_code").value = Store.generateCode();
  });
  $("f_image").addEventListener("input", updateImgPreview);
  $("uploadBtn").addEventListener("click", () => $("f_file").click());
  $("f_file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      alert("Image is too large for this prototype (max ~1.5 MB). Try a smaller file or paste a URL.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      $("f_image").value = reader.result; // data URL stored in localStorage
      updateImgPreview();
    };
    reader.readAsDataURL(file);
  });
  $("saveBtn").addEventListener("click", saveFromModal);
  $("cancelBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  search.addEventListener("input", render);

  rows.addEventListener("click", (e) => {
    const editId = e.target.getAttribute("data-edit");
    const delId = e.target.getAttribute("data-del");
    const trackId = e.target.getAttribute("data-track");
    if (editId) openModal(Store.get(editId));
    if (trackId) openTrack(trackId);
    if (delId) {
      const p = Store.get(delId);
      if (p && confirm('Delete "' + p.name + '"?')) {
        Store.remove(delId);
        render();
      }
    }
  });

  // ---------- tracking modal ----------
  const trackModal = $("trackModal");

  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function populateStatusSelect() {
    if ($("t_status").options.length) return;
    $("t_status").innerHTML = Store.EVENT_STATUSES.map(
      (s) => "<option value='" + s + "'>" + s + "</option>"
    ).join("");
  }

  function renderTimeline(id) {
    const events = Store.events(id);
    const ul = $("t_timeline");
    if (!events.length) {
      ul.innerHTML = "<li style='border:none'><span class='tl-meta'>No events yet.</span></li>";
      return;
    }
    ul.innerHTML = events
      .map((ev, i) => {
        const current = i === events.length - 1 ? " current" : "";
        return (
          "<li class='" + current.trim() + "'>" +
          "<button class='tl-del' title='Delete' data-delevent='" + ev.id + "'>&times;</button>" +
          "<div class='tl-status'>" + escapeHtml(ev.status) + "</div>" +
          "<div class='tl-meta'>" + fmtDate(ev.date) +
          (ev.location ? " · <span class='loc'>" + escapeHtml(ev.location) + "</span>" : "") +
          (ev.note ? "<br/>" + escapeHtml(ev.note) : "") +
          "</div></li>"
        );
      })
      .join("");
  }

  function renderMoves(id) {
    const moves = Store.movements(id);
    const tb = $("t_moves");
    if (!moves.length) {
      tb.innerHTML = "<tr><td colspan='5' style='color:var(--ink-soft)'>No movements yet.</td></tr>";
      return;
    }
    tb.innerHTML = moves
      .map((m) => {
        const cls = m.type === "in" ? "in" : "out";
        const sign = m.type === "in" ? "+" : "−";
        return (
          "<tr>" +
          "<td>" + fmtDate(m.date) + "</td>" +
          "<td class='" + cls + "'>" + (m.type === "in" ? "Stock in" : "Stock out") + "</td>" +
          "<td class='num " + cls + "'>" + sign + m.qty + "</td>" +
          "<td class='num'>" + m.balance + "</td>" +
          "<td>" + escapeHtml(m.reason || "—") + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function refreshTrack(id) {
    renderTimeline(id);
    renderMoves(id);
  }

  function openTrack(id) {
    const p = Store.get(id);
    if (!p) return;
    populateStatusSelect();
    $("t_id").value = id;
    $("trackTitle").textContent = "Track · " + p.name;
    $("t_location").value = "";
    $("t_note").value = "";
    $("t_date").value = new Date().toISOString().slice(0, 10);
    $("m_qty").value = 1;
    $("m_reason").value = "";
    refreshTrack(id);
    trackModal.classList.add("show");
  }

  $("addEventBtn").addEventListener("click", () => {
    const id = $("t_id").value;
    Store.addEvent(id, {
      status: $("t_status").value,
      location: $("t_location").value,
      note: $("t_note").value,
      date: $("t_date").value,
    });
    $("t_location").value = "";
    $("t_note").value = "";
    refreshTrack(id);
  });

  $("addMoveBtn").addEventListener("click", () => {
    const id = $("t_id").value;
    const qty = Number($("m_qty").value);
    if (!qty || qty < 1) {
      $("m_qty").focus();
      return;
    }
    Store.addMovement(id, { type: $("m_type").value, qty, reason: $("m_reason").value });
    $("m_reason").value = "";
    refreshTrack(id);
    render(); // quantity changed → refresh table + stats
  });

  $("t_timeline").addEventListener("click", (e) => {
    const evId = e.target.getAttribute("data-delevent");
    if (evId) {
      Store.removeEvent($("t_id").value, evId);
      refreshTrack($("t_id").value);
    }
  });

  $("trackCloseBtn").addEventListener("click", () => trackModal.classList.remove("show"));
  trackModal.addEventListener("click", (e) => {
    if (e.target === trackModal) trackModal.classList.remove("show");
  });
})();
