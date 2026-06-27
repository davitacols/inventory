// store.ts — typed localStorage-backed data layer (client-side only).
// All reads/writes are guarded so importing this on the server is safe.

export interface TrackEvent {
  id: string;
  status: string;
  location: string;
  note: string;
  date: number;
}

export interface Movement {
  id: string;
  type: "in" | "out";
  qty: number;
  reason: string;
  balance: number;
  date: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  price: number;
  code: string;
  image: string;
  authentic: boolean;
  events: TrackEvent[];
  movements: Movement[];
  createdAt: number;
}

export type VerifyResult =
  | { status: "empty" }
  | { status: "not_found"; code: string }
  | { status: "flagged"; product: Product }
  | { status: "authentic"; product: Product };

export interface ProductInput {
  name: string;
  sku?: string;
  category?: string;
  quantity?: number | string;
  price?: number | string;
  code?: string;
  image?: string;
  authentic?: boolean;
}

const KEY = "inventory.products.v1";
const ADMIN_KEY = "inventory.admin.v1";
const DEFAULT_PASSWORD = "admin123"; // prototype only — not real security
const DAY = 86400000;

const hasWindow = () => typeof window !== "undefined";

function load(): Product[] {
  if (!hasWindow()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as Product[]) : [];
  } catch (e) {
    console.error("Failed to load products", e);
    return [];
  }
}

function save(products: Product[]) {
  if (!hasWindow()) return;
  localStorage.setItem(KEY, JSON.stringify(products));
}

function uid(prefix = "p"): string {
  return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

export const EVENT_STATUSES = [
  "Manufactured",
  "Quality checked",
  "Shipped",
  "In transit",
  "In warehouse",
  "On shelf",
  "Sold",
  "Delivered",
];

// Generates a readable authenticity code, e.g. "AUTH-7K2P-9QX4".
export function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  const block = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return "AUTH-" + block() + "-" + block();
}

// ---------- images ----------
const IMG = (id: string) =>
  "https://images.unsplash.com/photo-" + id + "?w=600&q=80&auto=format&fit=crop";

const DEFAULT_IMAGES: [string[], string][] = [
  [["audio", "headphone", "earbud", "speaker", "sound"], IMG("1505740420928-5e560c06d30e")],
  [["watch", "wearable", "band", "fitness"], IMG("1546868871-7041f2a55e12")],
  [["mug", "cup", "bottle", "kitchen", "home", "drink"], IMG("1556228720-195a672e8a03")],
  [["phone", "mobile", "smartphone"], IMG("1511707171634-5f897ff02aa9")],
  [["shoe", "sneaker", "fashion", "wear", "cloth", "apparel"], IMG("1542291026-7eec264c27ff")],
  [["sunglass", "glasses", "accessor"], IMG("1572635196237-14b3f281503f")],
  [["camera", "electronic", "gadget", "tech", "laptop", "computer"], IMG("1560343090-f0409e92791a")],
  [["beauty", "cosmetic", "skincare", "makeup"], IMG("1526170375885-4d8ecf77b99f")],
];
export const GENERIC_IMAGE = IMG("1607082348824-0a96f2a4b9da");

export function productImage(product: Pick<Product, "image" | "name" | "category">): string {
  if (product.image) return product.image;
  const hay = ((product.category || "") + " " + (product.name || "")).toLowerCase();
  for (const [keywords, url] of DEFAULT_IMAGES) {
    if (keywords.some((k) => hay.includes(k))) return url;
  }
  return GENERIC_IMAGE;
}

// ---------- seed + migration ----------
const JOURNEY_TEMPLATE = [
  { status: "Manufactured", location: "Lagos, NG", note: "Batch produced", offset: 30 },
  { status: "Quality checked", location: "Lagos, NG", note: "Passed QA", offset: 28 },
  { status: "Shipped", location: "Lagos → Abuja", note: "Dispatched to DC", offset: 22 },
  { status: "In warehouse", location: "Abuja DC", note: "Received & stored", offset: 18 },
  { status: "On shelf", location: "Abuja Store", note: "Available for sale", offset: 10 },
];

function buildJourney(refTs: number): TrackEvent[] {
  return JOURNEY_TEMPLATE.map((j, i) => ({
    id: "e_seed_" + i + "_" + Math.random().toString(36).slice(2, 6),
    status: j.status,
    location: j.location,
    note: j.note,
    date: refTs - j.offset * DAY,
  }));
}

function migrate() {
  const products = load();
  let changed = false;
  products.forEach((p) => {
    const ref = p.createdAt || Date.now();
    if (p.image == null) {
      p.image = "";
      changed = true;
    }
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

export function seedIfEmpty() {
  if (!hasWindow()) return;
  if (load().length > 0) {
    migrate();
    return;
  }
  const now = Date.now();
  const samples = [
    {
      name: "Aurora Wireless Headphones", sku: "AWH-100", category: "Audio", quantity: 24, price: 89000,
      image: IMG("1505740420928-5e560c06d30e"),
    },
    {
      name: "Nimbus Smartwatch", sku: "NSW-220", category: "Wearables", quantity: 12, price: 145000,
      image: IMG("1546868871-7041f2a55e12"),
    },
    {
      name: "Terra Travel Mug", sku: "TTM-045", category: "Home", quantity: 80, price: 12500,
      image: IMG("1556228720-195a672e8a03"),
    },
  ];
  const products: Product[] = samples.map((s) => ({
    id: uid(),
    name: s.name,
    sku: s.sku,
    category: s.category,
    quantity: s.quantity,
    price: s.price,
    code: generateCode(),
    image: s.image,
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

// ---------- queries ----------
export function allProducts(): Product[] {
  return load().sort((a, b) => b.createdAt - a.createdAt);
}

export function getProduct(id: string): Product | null {
  return load().find((p) => p.id === id) || null;
}

export function verify(rawCode: string): VerifyResult {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) return { status: "empty" };
  const product = load().find((p) => p.code.toUpperCase() === code);
  if (!product) return { status: "not_found", code };
  if (!product.authentic) return { status: "flagged", product };
  return { status: "authentic", product };
}

// ---------- mutations ----------
export function addProduct(data: ProductInput): Product {
  const products = load();
  const product: Product = {
    id: uid(),
    name: data.name || "Untitled product",
    sku: data.sku || "",
    category: data.category || "",
    quantity: Number(data.quantity) || 0,
    price: Number(data.price) || 0,
    code: data.code || generateCode(),
    image: data.image || "",
    authentic: data.authentic !== false,
    events: [],
    movements: [],
    createdAt: Date.now(),
  };
  products.push(product);
  save(products);
  return product;
}

export function updateProduct(id: string, data: ProductInput): Product | null {
  const products = load();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  products[idx] = {
    ...products[idx],
    name: data.name,
    sku: data.sku || "",
    category: data.category || "",
    quantity: Number(data.quantity) || 0,
    price: Number(data.price) || 0,
    code: data.code || products[idx].code,
    image: data.image || "",
    authentic: data.authentic !== false,
  };
  save(products);
  return products[idx];
}

export function removeProduct(id: string) {
  save(load().filter((p) => p.id !== id));
}

// ---------- tracking ----------
export function productEvents(id: string): TrackEvent[] {
  const p = load().find((x) => x.id === id);
  if (!p) return [];
  return (p.events || []).slice().sort((a, b) => a.date - b.date);
}

export function addEvent(
  id: string,
  data: { status: string; location?: string; note?: string; date?: string | number }
): TrackEvent | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  p.events = p.events || [];
  const ev: TrackEvent = {
    id: uid("e"),
    status: data.status || "Manufactured",
    location: (data.location || "").trim(),
    note: (data.note || "").trim(),
    date: data.date ? new Date(data.date).getTime() : Date.now(),
  };
  p.events.push(ev);
  save(products);
  return ev;
}

export function removeEvent(id: string, eventId: string) {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.events) return;
  p.events = p.events.filter((e) => e.id !== eventId);
  save(products);
}

export function productMovements(id: string): Movement[] {
  const p = load().find((x) => x.id === id);
  if (!p) return [];
  return (p.movements || []).slice().sort((a, b) => b.date - a.date);
}

export function addMovement(
  id: string,
  data: { type: "in" | "out"; qty: number | string; reason?: string }
): Movement | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  p.movements = p.movements || [];
  const type: "in" | "out" = data.type === "out" ? "out" : "in";
  const qty = Math.abs(Number(data.qty) || 0);
  if (qty === 0) return null;
  const delta = type === "in" ? qty : -qty;
  p.quantity = Math.max(0, (Number(p.quantity) || 0) + delta);
  const mv: Movement = {
    id: uid("m"),
    type,
    qty,
    reason: (data.reason || "").trim(),
    balance: p.quantity,
    date: Date.now(),
  };
  p.movements.push(mv);
  save(products);
  return mv;
}

// ---------- admin gate ----------
export function getPassword(): string {
  if (!hasWindow()) return DEFAULT_PASSWORD;
  return localStorage.getItem(ADMIN_KEY) || DEFAULT_PASSWORD;
}
export function checkPassword(pw: string): boolean {
  return pw === getPassword();
}

// ---------- formatting ----------
export function money(n: number): string {
  return "₦" + Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 });
}

export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
