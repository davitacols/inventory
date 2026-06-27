/* store.js — tiny localStorage-backed data layer shared by user + admin pages */
(function (global) {
  "use strict";

  const KEY = "inventory.products.v1";
  const ADMIN_KEY = "inventory.admin.v1";
  const DEFAULT_PASSWORD = "admin123"; // prototype only — not real security

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      console.error("Failed to load products", e);
      return [];
    }
  }

  function save(products) {
    localStorage.setItem(KEY, JSON.stringify(products));
  }

  function uid() {
    return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  // Generates a human-readable authenticity code, e.g. "AUTH-7K2P-9QX4"
  function generateCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
    const block = () =>
      Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return "AUTH-" + block() + "-" + block();
  }

  const DAY = 86400000;

  // A standard journey template; offsets are days before the reference time.
  const JOURNEY_TEMPLATE = [
    { status: "Manufactured", location: "Lagos, NG", note: "Batch produced", offset: 30 },
    { status: "Quality checked", location: "Lagos, NG", note: "Passed QA", offset: 28 },
    { status: "Shipped", location: "Lagos → Abuja", note: "Dispatched to DC", offset: 22 },
    { status: "In warehouse", location: "Abuja DC", note: "Received & stored", offset: 18 },
    { status: "On shelf", location: "Abuja Store", note: "Available for sale", offset: 10 },
  ];

  function buildJourney(refTs) {
    return JOURNEY_TEMPLATE.map((j, i) => ({
      id: "e_seed_" + i + "_" + Math.random().toString(36).slice(2, 6),
      status: j.status,
      location: j.location,
      note: j.note,
      date: refTs - j.offset * DAY,
    }));
  }

  // Backfill newer fields (image/events/movements) onto products saved by an
  // older version, so features like tracking show up without clearing storage.
  function migrate() {
    const products = load();
    let changed = false;
    products.forEach((p) => {
      const ref = p.createdAt || Date.now();
      if (!("image" in p)) { p.image = ""; changed = true; }
      if (!Array.isArray(p.events) || p.events.length === 0) {
        p.events = buildJourney(ref);
        changed = true;
      }
      if (!Array.isArray(p.movements) || p.movements.length === 0) {
        const qty = Number(p.quantity) || 0;
        p.movements = [
          {
            id: "m_seed_" + Math.random().toString(36).slice(2, 6),
            type: "in",
            qty,
            reason: "Opening stock",
            balance: qty,
            date: ref - 18 * DAY,
          },
        ];
        changed = true;
      }
    });
    if (changed) save(products);
  }

  function seedIfEmpty() {
    if (load().length > 0) {
      migrate();
      return;
    }
    const samples = [
      {
        name: "Aurora Wireless Headphones", sku: "AWH-100", category: "Audio", quantity: 24, price: 89000,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80&auto=format&fit=crop",
      },
      {
        name: "Nimbus Smartwatch", sku: "NSW-220", category: "Wearables", quantity: 12, price: 145000,
        image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&q=80&auto=format&fit=crop",
      },
      {
        name: "Terra Travel Mug", sku: "TTM-045", category: "Home", quantity: 80, price: 12500,
        image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&q=80&auto=format&fit=crop",
      },
    ];
    const now = Date.now();
    const products = samples.map((s) => ({
      id: uid(),
      name: s.name,
      sku: s.sku,
      category: s.category,
      quantity: s.quantity,
      price: s.price,
      code: generateCode(),
      image: s.image || "",
      authentic: true,
      events: buildJourney(now),
      movements: [
        {
          id: "m_seed_" + Math.random().toString(36).slice(2, 6),
          type: "in",
          qty: s.quantity,
          reason: "Opening stock",
          balance: s.quantity,
          date: now - 18 * DAY,
        },
      ],
      createdAt: now,
    }));
    save(products);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  const IMG = (id) => "https://images.unsplash.com/photo-" + id + "?w=600&q=80&auto=format&fit=crop";

  // Keyword → default stock photo, so every product shows a relevant image.
  const DEFAULT_IMAGES = [
    [["audio", "headphone", "earbud", "speaker", "sound"], IMG("1505740420928-5e560c06d30e")],
    [["watch", "wearable", "band", "fitness"], IMG("1546868871-7041f2a55e12")],
    [["mug", "cup", "bottle", "kitchen", "home", "drink"], IMG("1556228720-195a672e8a03")],
    [["phone", "mobile", "smartphone"], IMG("1511707171634-5f897ff02aa9")],
    [["shoe", "sneaker", "fashion", "wear", "cloth", "apparel"], IMG("1542291026-7eec264c27ff")],
    [["sunglass", "glasses", "accessor"], IMG("1572635196237-14b3f281503f")],
    [["camera", "electronic", "gadget", "tech", "laptop", "computer"], IMG("1560343090-f0409e92791a")],
    [["beauty", "cosmetic", "skincare", "makeup"], IMG("1526170375885-4d8ecf77b99f")],
  ];
  const GENERIC_IMAGE = IMG("1607082348824-0a96f2a4b9da"); // neutral product/package

  function defaultImage(product) {
    const hay = ((product.category || "") + " " + (product.name || "")).toLowerCase();
    for (const [keywords, url] of DEFAULT_IMAGES) {
      if (keywords.some((k) => hay.includes(k))) return url;
    }
    return GENERIC_IMAGE;
  }

  // Returns HTML for a product thumbnail. Uses the product's own image when set,
  // otherwise a category-appropriate stock photo so every product has one.
  function thumbHTML(product) {
    const src = product.image || defaultImage(product);
    return (
      "<img class='thumb' src='" + esc(src) + "' alt='" + esc(product.name) +
      "' loading='lazy' onerror=\"this.onerror=null;this.src='" + GENERIC_IMAGE + "'\" />"
    );
  }

  const Store = {
    seedIfEmpty,
    generateCode,
    thumbHTML,

    all() {
      return load().sort((a, b) => b.createdAt - a.createdAt);
    },

    get(id) {
      return load().find((p) => p.id === id) || null;
    },

    add(data) {
      const products = load();
      const product = {
        id: uid(),
        name: data.name || "Untitled product",
        sku: data.sku || "",
        category: data.category || "",
        quantity: Number(data.quantity) || 0,
        price: Number(data.price) || 0,
        code: data.code || generateCode(),
        image: data.image || "",
        authentic: data.authentic !== false,
        events: Array.isArray(data.events) ? data.events : [],
        movements: Array.isArray(data.movements) ? data.movements : [],
        createdAt: Date.now(),
      };
      products.push(product);
      save(products);
      return product;
    },

    update(id, data) {
      const products = load();
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      products[idx] = {
        ...products[idx],
        name: data.name,
        sku: data.sku,
        category: data.category,
        quantity: Number(data.quantity) || 0,
        price: Number(data.price) || 0,
        code: data.code,
        image: data.image || "",
        authentic: data.authentic !== false,
      };
      save(products);
      return products[idx];
    },

    remove(id) {
      save(load().filter((p) => p.id !== id));
    },

    // ---------- provenance / journey tracking ----------
    EVENT_STATUSES: [
      "Manufactured",
      "Quality checked",
      "Shipped",
      "In transit",
      "In warehouse",
      "On shelf",
      "Sold",
      "Delivered",
    ],

    // events sorted oldest → newest (timeline order)
    events(productId) {
      const p = load().find((x) => x.id === productId);
      if (!p) return [];
      return (p.events || []).slice().sort((a, b) => a.date - b.date);
    },

    addEvent(productId, data) {
      const products = load();
      const p = products.find((x) => x.id === productId);
      if (!p) return null;
      p.events = p.events || [];
      const ev = {
        id: "e_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        status: data.status || "Manufactured",
        location: (data.location || "").trim(),
        note: (data.note || "").trim(),
        date: data.date ? new Date(data.date).getTime() : Date.now(),
      };
      p.events.push(ev);
      save(products);
      return ev;
    },

    removeEvent(productId, eventId) {
      const products = load();
      const p = products.find((x) => x.id === productId);
      if (!p || !p.events) return;
      p.events = p.events.filter((e) => e.id !== eventId);
      save(products);
    },

    // ---------- stock movement log ----------
    // movements newest → oldest
    movements(productId) {
      const p = load().find((x) => x.id === productId);
      if (!p) return [];
      return (p.movements || []).slice().sort((a, b) => b.date - a.date);
    },

    // type: "in" | "out" — adjusts quantity and records balance after.
    addMovement(productId, data) {
      const products = load();
      const p = products.find((x) => x.id === productId);
      if (!p) return null;
      p.movements = p.movements || [];
      const type = data.type === "out" ? "out" : "in";
      const qty = Math.abs(Number(data.qty) || 0);
      if (qty === 0) return null;
      const delta = type === "in" ? qty : -qty;
      p.quantity = Math.max(0, (Number(p.quantity) || 0) + delta);
      const mv = {
        id: "m_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        type,
        qty,
        reason: (data.reason || "").trim(),
        balance: p.quantity,
        date: Date.now(),
      };
      p.movements.push(mv);
      save(products);
      return mv;
    },

    // Core authenticity check: look up a product by its code.
    verify(rawCode) {
      const code = (rawCode || "").trim().toUpperCase();
      if (!code) return { status: "empty" };
      const product = load().find((p) => p.code.toUpperCase() === code);
      if (!product) return { status: "not_found", code };
      if (!product.authentic) return { status: "flagged", product };
      return { status: "authentic", product };
    },

    // --- prototype admin gate ---
    getPassword() {
      return localStorage.getItem(ADMIN_KEY) || DEFAULT_PASSWORD;
    },
    checkPassword(pw) {
      return pw === this.getPassword();
    },
  };

  global.Store = Store;
})(window);
