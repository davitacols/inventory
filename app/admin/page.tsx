"use client";

import { useEffect, useMemo, useState } from "react";
import {
  seedIfEmpty,
  allProducts,
  getProduct,
  removeProduct,
  checkPassword,
  money,
  type Product,
} from "@/lib/store";
import Thumb from "@/components/Thumb";
import { TickIcon } from "@/components/icons";
import ProductModal from "@/components/ProductModal";
import TrackModal from "@/components/TrackModal";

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

  const stats = useMemo(() => {
    const units = products.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
    const value = products.reduce((s, p) => s + p.price * p.quantity, 0);
    const flagged = products.filter((p) => !p.authentic).length;
    return { count: products.length, units, value, flagged };
  }, [products]);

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

  return (
    <main className="container">
      <div className="stats">
        <div className="stat">
          <div className="num">{stats.count}</div>
          <div className="label">Products</div>
        </div>
        <div className="stat">
          <div className="num">{stats.units}</div>
          <div className="label">Total units</div>
        </div>
        <div className="stat">
          <div className="num">{money(stats.value)}</div>
          <div className="label">Inventory value</div>
        </div>
        <div className="stat">
          <div className="num">{stats.flagged}</div>
          <div className="label">Flagged</div>
        </div>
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
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="cell-product">
                      <Thumb product={p} />
                      <b>{p.name}</b>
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
                    <div className="row-actions">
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
    </main>
  );
}
