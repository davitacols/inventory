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

export interface GeoPoint {
  lat: number;
  lng: number;
  ts: number;
  label?: string;
}

export type TrackerStatus = "active" | "lost" | "recovered";

export type AlertType = "left_home" | "returned" | "found_report";

export interface TrackerAlert {
  id: string;
  type: AlertType;
  message: string;
  ts: number;
  read: boolean;
}

export interface Tracker {
  deviceId: string;
  status: TrackerStatus;
  lat: number;
  lng: number;
  lastSeen: number;
  battery: number; // 0–100
  history: GeoPoint[];
  home: { lat: number; lng: number } | null;
  geofenceKm: number;
  alerts: TrackerAlert[];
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
  tracker: Tracker | null;
  ownerEmail: string | null; // buyer who claimed this device
  protectUntil: number; // ms timestamp; >now === active Protect subscription
  warrantyStart: number; // ms timestamp of registration; 0 === not registered
  createdAt: number;
}

export interface ScanEvent {
  code: string;
  status: "authentic" | "counterfeit" | "flagged";
  ts: number;
}

export interface Analytics {
  scans: number;
  authentic: number;
  counterfeit: number;
  flagged: number;
  recent: ScanEvent[];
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

// ---------- tracker helpers ----------
// Default region the simulated trackers start around (Abuja, Nigeria).
const BASE_LOCATION = { lat: 9.0765, lng: 7.3986 };

function genDeviceId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return "TRK-" + block;
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function mapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

const DEFAULT_GEOFENCE_KM = 2;

// Haversine distance between two lat/lng points, in kilometres.
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function makeAlert(type: AlertType, message: string): TrackerAlert {
  return { id: genDeviceId().replace("TRK", "AL"), type, message, ts: Date.now(), read: false };
}

// Compares an old vs new position against the tracker's home geofence and
// appends a "left home" / "returned" alert when the boundary is crossed.
function checkGeofence(t: Tracker, oldLat: number, oldLng: number) {
  if (!t.home) return;
  const r = t.geofenceKm || DEFAULT_GEOFENCE_KM;
  const wasInside = distanceKm(oldLat, oldLng, t.home.lat, t.home.lng) <= r;
  const nowInside = distanceKm(t.lat, t.lng, t.home.lat, t.home.lng) <= r;
  if (wasInside && !nowInside) {
    t.alerts.push(makeAlert("left_home", `Device left its home area (${r} km).`));
  } else if (!wasInside && nowInside) {
    t.alerts.push(makeAlert("returned", "Device returned to its home area."));
  }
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
    if (p.ownerEmail === undefined) {
      p.ownerEmail = null;
      changed = true;
    }
    if (p.protectUntil === undefined) {
      p.protectUntil = 0;
      changed = true;
    }
    if (p.warrantyStart === undefined) {
      p.warrantyStart = 0;
      changed = true;
    }
    if (p.tracker) {
      if (p.tracker.home === undefined) {
        p.tracker.home = { lat: p.tracker.lat, lng: p.tracker.lng };
        changed = true;
      }
      if (p.tracker.geofenceKm === undefined) {
        p.tracker.geofenceKm = DEFAULT_GEOFENCE_KM;
        changed = true;
      }
      if (!Array.isArray(p.tracker.alerts)) {
        p.tracker.alerts = [];
        changed = true;
      }
    }
  });
  if (changed) save(products);
}

export function seedIfEmpty() {
  if (!hasWindow()) return;
  if (load().length > 0) {
    migrate();
    ensureAnalytics();
    return;
  }
  const now = Date.now();
  const HOUR = 3600000;
  // Build a small location trail ending at (lat,lng); the last point is "now".
  const trail = (lat: number, lng: number, status: TrackerStatus): Tracker => {
    const pts: GeoPoint[] = [
      { lat: lat - 0.018, lng: lng - 0.012, ts: now - 6 * HOUR, label: "Tracker activated" },
      { lat: lat - 0.009, lng: lng - 0.004, ts: now - 3 * HOUR, label: "Tracker ping" },
      { lat, lng, ts: now - 20 * 60000, label: status === "lost" ? "Last known location" : "Tracker ping" },
    ];
    const home = { lat: pts[0].lat, lng: pts[0].lng };
    return {
      deviceId: genDeviceId(),
      status,
      lat,
      lng,
      lastSeen: pts[pts.length - 1].ts,
      battery: status === "lost" ? 62 : 94,
      history: pts,
      home,
      geofenceKm: DEFAULT_GEOFENCE_KM,
      alerts:
        status === "lost"
          ? [
              {
                id: "AL_seed_" + Math.random().toString(36).slice(2, 6),
                type: "left_home" as const,
                message: `Device left its home area (${DEFAULT_GEOFENCE_KM} km).`,
                ts: now - 3 * HOUR,
                read: false,
              },
            ]
          : [],
    };
  };

  const samples = [
    {
      name: "Aurora Wireless Headphones", sku: "AWH-100", category: "Audio", quantity: 24, price: 89000,
      image: IMG("1505740420928-5e560c06d30e"),
      tracker: trail(9.0579, 7.4951, "active"), // Abuja
    },
    {
      name: "Nimbus Smartwatch", sku: "NSW-220", category: "Wearables", quantity: 12, price: 145000,
      image: IMG("1546868871-7041f2a55e12"),
      tracker: trail(6.4281, 3.4216, "lost"), // Lagos — demo lost device
    },
    {
      name: "Terra Travel Mug", sku: "TTM-045", category: "Home", quantity: 80, price: 12500,
      image: IMG("1556228720-195a672e8a03"),
      tracker: null,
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
    tracker: s.tracker,
    ownerEmail: null,
    protectUntil: 0,
    warrantyStart: 0,
    createdAt: now,
  }));
  save(products);
  ensureAnalytics();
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
    tracker: null,
    ownerEmail: null,
    protectUntil: 0,
    warrantyStart: 0,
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

// ---------- tracker ----------
export function productTracker(id: string): Tracker | null {
  const p = load().find((x) => x.id === id);
  return p?.tracker ?? null;
}

function newTracker(): Tracker {
  const now = Date.now();
  // start near the base region with a small random offset
  const lat = BASE_LOCATION.lat + (Math.random() - 0.5) * 0.05;
  const lng = BASE_LOCATION.lng + (Math.random() - 0.5) * 0.05;
  return {
    deviceId: genDeviceId(),
    status: "active",
    lat,
    lng,
    lastSeen: now,
    battery: 100,
    history: [{ lat, lng, ts: now, label: "Tracker activated" }],
    home: { lat, lng },
    geofenceKm: DEFAULT_GEOFENCE_KM,
    alerts: [],
  };
}

export function attachTracker(id: string): Tracker | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  if (p.tracker) return p.tracker;
  p.tracker = newTracker();
  save(products);
  return p.tracker;
}

export function removeTracker(id: string) {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return;
  p.tracker = null;
  save(products);
}

export function setTrackerStatus(id: string, status: TrackerStatus): Tracker | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.tracker) return null;
  p.tracker.status = status;
  p.tracker.lastSeen = Date.now();
  save(products);
  return p.tracker;
}

// Manually set a location (from the coordinate inputs).
export function setLocation(id: string, lat: number, lng: number, label = "Location updated"): Tracker | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.tracker) return null;
  if (!isFinite(lat) || !isFinite(lng)) return p.tracker;
  const now = Date.now();
  const oldLat = p.tracker.lat;
  const oldLng = p.tracker.lng;
  p.tracker.lat = lat;
  p.tracker.lng = lng;
  p.tracker.lastSeen = now;
  p.tracker.history.push({ lat, lng, ts: now, label });
  checkGeofence(p.tracker, oldLat, oldLng);
  save(products);
  return p.tracker;
}

// Simulate the device moving a little (a "ping" from the tracker).
export function simulateMovement(id: string): Tracker | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.tracker) return null;
  const now = Date.now();
  const oldLat = p.tracker.lat;
  const oldLng = p.tracker.lng;
  const lat = oldLat + (Math.random() - 0.5) * 0.03; // up to ~1.6 km
  const lng = oldLng + (Math.random() - 0.5) * 0.03;
  p.tracker.lat = lat;
  p.tracker.lng = lng;
  p.tracker.lastSeen = now;
  p.tracker.battery = Math.max(0, p.tracker.battery - 1);
  p.tracker.history.push({ lat, lng, ts: now, label: "Tracker ping" });
  checkGeofence(p.tracker, oldLat, oldLng);
  save(products);
  return p.tracker;
}

// Set the current position as the device's "home" for geofence alerts.
export function setHome(id: string): Tracker | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.tracker) return null;
  p.tracker.home = { lat: p.tracker.lat, lng: p.tracker.lng };
  save(products);
  return p.tracker;
}

export function clearAlerts(id: string) {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || !p.tracker) return;
  p.tracker.alerts = [];
  save(products);
}

export function lostDevices(): Product[] {
  return load().filter((p) => p.tracker?.status === "lost");
}

// Masks an email for public display, e.g. "ja***@gmail.com".
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return "an owner";
  const shown = name.slice(0, 2);
  return `${shown}${"*".repeat(Math.max(1, name.length - 2))}@${domain}`;
}

export type RecoverLookup =
  | { status: "not_found" }
  | { status: "not_lost"; product: Product }
  | { status: "lost"; product: Product; owner: string | null };

// Public lookup used by finders on the recovery page — never exposes history.
export function lookupForRecovery(rawCode: string): RecoverLookup {
  const code = (rawCode || "").trim().toUpperCase();
  const p = load().find((x) => x.code.toUpperCase() === code);
  if (!p) return { status: "not_found" };
  if (p.tracker?.status !== "lost") return { status: "not_lost", product: p };
  return { status: "lost", product: p, owner: p.ownerEmail ? maskEmail(p.ownerEmail) : null };
}

// A finder reports the item found — notifies the owner via a tracker alert.
export function reportFound(rawCode: string, note: string): boolean {
  const products = load();
  const code = (rawCode || "").trim().toUpperCase();
  const p = products.find((x) => x.code.toUpperCase() === code);
  if (!p || !p.tracker) return false;
  const msg = note.trim()
    ? `A finder reported this item found: “${note.trim()}”`
    : "A finder reported this item found.";
  p.tracker.alerts.push(makeAlert("found_report", msg));
  save(products);
  return true;
}

// ---------- user accounts (lightweight, mock) ----------
const USER_SESSION_KEY = "inventory.user.v1";

export function currentUser(): string | null {
  if (!hasWindow()) return null;
  return localStorage.getItem(USER_SESSION_KEY);
}

export function signIn(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (hasWindow()) localStorage.setItem(USER_SESSION_KEY, normalized);
  return normalized;
}

export function signOut() {
  if (hasWindow()) localStorage.removeItem(USER_SESSION_KEY);
}

export function myDevices(email: string): Product[] {
  return load()
    .filter((p) => p.ownerEmail === email)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export type ClaimResult =
  | { status: "not_found" }
  | { status: "already_yours"; product: Product }
  | { status: "taken" }
  | { status: "claimed"; product: Product };

// A buyer claims ownership by entering the product's authenticity code.
// Claiming also ensures the built-in tracker is active on the device.
export function claimDevice(rawCode: string, email: string): ClaimResult {
  const products = load();
  const code = (rawCode || "").trim().toUpperCase();
  const p = products.find((x) => x.code.toUpperCase() === code);
  if (!p) return { status: "not_found" };
  if (p.ownerEmail === email) return { status: "already_yours", product: p };
  if (p.ownerEmail && p.ownerEmail !== email) return { status: "taken" };
  p.ownerEmail = email;
  if (!p.warrantyStart) p.warrantyStart = Date.now(); // warranty activates on registration
  if (!p.tracker) p.tracker = newTracker();
  save(products);
  return { status: "claimed", product: p };
}

export function unclaimDevice(id: string, email: string) {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p || p.ownerEmail !== email) return;
  p.ownerEmail = null;
  p.protectUntil = 0;
  p.warrantyStart = 0;
  save(products);
}

// ---------- warranty ----------
export const WARRANTY_MONTHS = 24;

function addMonths(ts: number, months: number): number {
  const d = new Date(ts);
  d.setMonth(d.getMonth() + months);
  return d.getTime();
}

export interface WarrantyInfo {
  registered: boolean;
  start: number;
  until: number;
  active: boolean;
}

export function warrantyInfo(p: Pick<Product, "warrantyStart">): WarrantyInfo {
  if (!p.warrantyStart) return { registered: false, start: 0, until: 0, active: false };
  const until = addMonths(p.warrantyStart, WARRANTY_MONTHS);
  return { registered: true, start: p.warrantyStart, until, active: until > Date.now() };
}

// ---------- Protect subscription (mock payment) ----------
export const PROTECT_PRICE = 6000; // ₦ per year
export const PROTECT_DAYS = 365;

export function isProtected(p: Pick<Product, "protectUntil">): boolean {
  return (p.protectUntil || 0) > Date.now();
}

// Simulates a successful payment: extends Protect by one year.
export function subscribeProtect(id: string): Product | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  const base = Math.max(p.protectUntil || 0, Date.now());
  p.protectUntil = base + PROTECT_DAYS * DAY;
  save(products);
  return p;
}

export function cancelProtect(id: string): Product | null {
  const products = load();
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  p.protectUntil = 0;
  save(products);
  return p;
}

// ---------- scan analytics ----------
const ANALYTICS_KEY = "inventory.analytics.v1";

function loadAnalytics(): Analytics {
  if (!hasWindow()) return { scans: 0, authentic: 0, counterfeit: 0, flagged: 0, recent: [] };
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    if (raw) return JSON.parse(raw) as Analytics;
  } catch {
    /* ignore */
  }
  return { scans: 0, authentic: 0, counterfeit: 0, flagged: 0, recent: [] };
}

function saveAnalytics(a: Analytics) {
  if (hasWindow()) localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a));
}

// Seed a credible baseline once, so the brand dashboard isn't empty in a demo.
function ensureAnalytics() {
  if (!hasWindow()) return;
  if (localStorage.getItem(ANALYTICS_KEY)) return;
  saveAnalytics({ scans: 1240, authentic: 1187, counterfeit: 41, flagged: 12, recent: [] });
}

export function getAnalytics(): Analytics {
  return loadAnalytics();
}

export function logScan(status: ScanEvent["status"], code: string) {
  const a = loadAnalytics();
  a.scans += 1;
  if (status === "authentic") a.authentic += 1;
  else if (status === "counterfeit") a.counterfeit += 1;
  else a.flagged += 1;
  a.recent.unshift({ code, status, ts: Date.now() });
  a.recent = a.recent.slice(0, 12);
  saveAnalytics(a);
}

export interface BrandMetrics {
  scans: number;
  counterfeit: number;
  registered: number; // devices claimed by a buyer
  owners: number; // distinct customers captured
  warranties: number; // active warranties
  protectedCount: number;
  protectMrr: number; // monthly recurring revenue from Protect
  lost: number;
  recovered: number;
  recent: ScanEvent[];
}

// Rolls up the numbers a manufacturer cares about for the brand dashboard.
export function brandMetrics(): BrandMetrics {
  const products = load();
  const a = loadAnalytics();
  const owners = new Set<string>();
  let registered = 0;
  let warranties = 0;
  let protectedCount = 0;
  let lost = 0;
  let recovered = 0;
  products.forEach((p) => {
    if (p.ownerEmail) {
      registered += 1;
      owners.add(p.ownerEmail);
    }
    if (warrantyInfo(p).active) warranties += 1;
    if (isProtected(p)) protectedCount += 1;
    if (p.tracker?.status === "lost") lost += 1;
    if (p.tracker?.status === "recovered") recovered += 1;
  });
  return {
    scans: a.scans,
    counterfeit: a.counterfeit,
    registered,
    owners: owners.size,
    warranties,
    protectedCount,
    protectMrr: Math.round((protectedCount * PROTECT_PRICE) / 12),
    lost,
    recovered,
    recent: a.recent,
  };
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

export function fmtDateTime(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
