"use client";

import { useEffect, useMemo, useState } from "react";
import {
  seedIfEmpty,
  allProducts,
  getProduct,
  removeProduct,
  checkPassword,
  brandMetrics,
  warrantyInfo,
  money,
  fmtDateTime,
  type Product,
} from "@/lib/store";
import Thumb from "@/components/Thumb";
import { TickIcon, PinIcon, AlertIcon } from "@/components/icons";
import ProductModal from "@/components/ProductModal";
import TrackModal from "@/components/TrackModal";
import TrackerModal from "@/components/TrackerModal";
import QRModal from "@/components/QRModal";

const SESSION_KEY = "inventory.session.v1";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [loginErr, setLoginErr] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");

  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [locateId, setLocateId] = useState<string | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY) === "1") setAuthed(true);
  }, []);

  function refresh() {
    seedIfEmpty();
    setProducts(allProducts());
  }

  useEffect(() => {
    if (authed) refresh();
  }, [authed]);

  function login() {
    if (checkPassword(pw)) {
      sessionStorage.setItem(SESSION_KEY, "1");
      setAuthed(true);
    } else {
      setLoginErr(true);
    }
  }

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
    );
  }, [products, query]);

  const metrics = useMemo(() => brandMetrics(), [products]);

  if (!authed) {
    return (
      <main className="container">
        <div className="card gate">
          <h2>Admin sign in</h2>
          <p className="sub">Manage products and authenticity codes.</p>
          <input
            className="search"
            type="password"
            placeholder="Password"
            style={{ width: "100%" }}
            value={pw}
            onChange={(e) => {
              setPw(e.target.value);
              setLoginErr(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && login()}
          />
          <button className="btn" onClick={login}>
            Sign in
          </button>
          {loginErr && (
            <p className="hint" style={{ color: "var(--danger)" }}>
              Wrong password.
            </p>
          )}
          <p className="hint">
            Prototype password: <code>admin123</code>
          </p>
        </div>
      </main>
    );
  }

  const trackProduct = trackId ? getProduct(trackId) : null;
  const locateProduct = locateId ? getProduct(locateId) : null;
  const qrProduct = qrId ? getProduct(qrId) : null;
  const lost = products.filter((p) => p.tracker?.status === "lost");

  return (
    <main className="container">
      {lost.length > 0 && (
        <div className="lost-alert">
          <AlertIcon />
          <div>
            <h3>
              {lost.length} device{lost.length > 1 ? "s" : ""} reported lost
            </h3>
            <div className="meta">Open a device to see its last-known location and history trail.</div>
            <ul className="lost-list">
              {lost.map((p) => (
                <li key={p.id}>
                  <b>{p.name}</b>
                  <span className="code-cell">{p.tracker!.deviceId}</span>
                  <button className="btn danger small" onClick={() => setLocateId(p.id)}>
                    <PinIcon /> Locate
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <h1 style={{ fontFamily: "var(--serif)", fontSize: 26, margin: "0 0 4px", fontWeight: 600 }}>
        Brand dashboard
      </h1>
      <p className="sub" style={{ margin: "0 0 18px" }}>
        Authenticity, warranty, and Protect performance across your products.
      </p>

      <div className="stats">
        <div className="stat">
          <div className="num">{metrics.scans.toLocaleString()}</div>
          <div className="label">Verification scans</div>
        </div>
        <div className="stat">
          <div className="num" style={{ color: "var(--danger)" }}>{metrics.counterfeit}</div>
          <div className="label">Counterfeit attempts</div>
        </div>
        <div className="stat">
          <div className="num">{metrics.owners}</div>
          <div className="label">Customers captured</div>
        </div>
        <div className="stat">
          <div className="num">{metrics.warranties}</div>
          <div className="label">Active warranties</div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="num">{metrics.registered}</div>
          <div className="label">Registered devices</div>
        </div>
        <div className="stat">
          <div className="num" style={{ color: "var(--accent)" }}>{metrics.protectedCount}</div>
          <div className="label">Protect subscribers</div>
        </div>
        <div className="stat">
          <div className="num" style={{ color: "var(--accent)" }}>{money(metrics.protectMrr)}</div>
          <div className="label">Protect MRR</div>
        </div>
        <div className="stat">
          <div className="num">
            {metrics.lost}
            <span style={{ fontSize: 15, color: "var(--ink-soft)" }}> / {metrics.recovered}</span>
          </div>
          <div className="label">Lost / recovered</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <p className="section-title">Recent verification activity</p>
        {metrics.recent.length === 0 ? (
          <p className="sub" style={{ margin: 0 }}>
            No scans yet in this session. Verify a product (or scan its QR) to see live activity here.
          </p>
        ) : (
          <ul className="geo-history">
            {metrics.recent.map((s, i) => (
              <li key={s.ts + "_" + i}>
                <span className="when">
                  <span
                    className={`badge ${s.status === "authentic" ? "ok" : s.status === "counterfeit" ? "low" : "flag"}`}
                    style={{ marginRight: 8 }}
                  >
                    {s.status === "authentic" ? "Authentic" : s.status === "counterfeit" ? "Counterfeit" : "Flagged"}
                  </span>
                  <span className="where">{s.code}</span>
                </span>
                <span className="when">{fmtDateTime(s.ts)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            className="search"
            type="text"
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="btn" onClick={() => setAdding(true)}>
            + Add product
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Auth code</th>
                <th>Status</th>
                <th>Tracker</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="cell-product">
                      <Thumb product={p} />
                      <div>
                        <b>{p.name}</b>
                        {p.ownerEmail && (
                          <div className="sub" style={{ fontSize: 12 }}>
                            Registered
                            {warrantyInfo(p).active
                              ? ` · warranty to ${new Date(warrantyInfo(p).until).getFullYear()}`
                              : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{p.sku || "—"}</td>
                  <td>{p.category || "—"}</td>
                  <td>
                    {p.quantity}
                    {p.quantity <= 0 && <span className="badge low"> 0</span>}
                  </td>
                  <td>{money(p.price)}</td>
                  <td className="code-cell">{p.code}</td>
                  <td>
                    {p.authentic ? (
                      <span className="badge ok">
                        <TickIcon /> Authentic
                      </span>
                    ) : (
                      <span className="badge flag">Flagged</span>
                    )}
                  </td>
                  <td>
                    {p.tracker ? (
                      <span className={`badge ${p.tracker.status}`}>
                        {p.tracker.status === "lost" && <PinIcon />}
                        {p.tracker.status.charAt(0).toUpperCase() + p.tracker.status.slice(1)}
                      </span>
                    ) : (
                      <span className="sub">—</span>
                    )}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn secondary small" onClick={() => setQrId(p.id)}>
                        QR
                      </button>
                      <button className="btn secondary small" onClick={() => setLocateId(p.id)}>
                        <PinIcon /> Locate
                      </button>
                      <button className="btn secondary small" onClick={() => setTrackId(p.id)}>
                        Track
                      </button>
                      <button className="btn secondary small" onClick={() => setEditing(p)}>
                        Edit
                      </button>
                      <button
                        className="btn danger small"
                        onClick={() => {
                          if (confirm(`Delete "${p.name}"?`)) {
                            removeProduct(p.id);
                            refresh();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="empty">No products yet. Add your first one.</div>
        )}
      </div>

      {(adding || editing) && (
        <ProductModal
          product={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditing(null);
            refresh();
          }}
        />
      )}

      {trackProduct && (
        <TrackModal
          productId={trackProduct.id}
          productName={trackProduct.name}
          onClose={() => setTrackId(null)}
          onChanged={refresh}
        />
      )}

      {locateProduct && (
        <TrackerModal
          productId={locateProduct.id}
          productName={locateProduct.name}
          onClose={() => setLocateId(null)}
          onChanged={refresh}
        />
      )}

      {qrProduct && <QRModal product={qrProduct} onClose={() => setQrId(null)} />}
    </main>
  );
}
