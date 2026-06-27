"use client";

import { useState } from "react";
import { addProduct, updateProduct, generateCode, type Product } from "@/lib/store";

export default function ProductModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [quantity, setQuantity] = useState(String(product?.quantity ?? 0));
  const [price, setPrice] = useState(String(product?.price ?? 0));
  const [code, setCode] = useState(product?.code ?? generateCode());
  const [image, setImage] = useState(product?.image ?? "");
  const [authentic, setAuthentic] = useState(product?.authentic ?? true);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      alert("Image is too large for this prototype (max ~1.5 MB). Try a smaller file or paste a URL.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(file);
  }

  function save() {
    if (!name.trim()) return;
    const data = {
      name: name.trim(),
      sku: sku.trim(),
      category: category.trim(),
      quantity,
      price,
      code: (code.trim() || generateCode()).toUpperCase(),
      image: image.trim(),
      authentic,
    };
    if (product) updateProduct(product.id, data);
    else addProduct(data);
    onSaved();
  }

  return (
    <div className="modal-backdrop show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>{product ? "Edit product" : "Add product"}</h2>
        <div className="form-grid">
          <div className="field full">
            <label>Product name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aurora Headphones" autoFocus />
          </div>
          <div className="field">
            <label>SKU</label>
            <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="AWH-100" />
          </div>
          <div className="field">
            <label>Category</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Audio" />
          </div>
          <div className="field">
            <label>Quantity</label>
            <input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="field">
            <label>Price (₦)</label>
            <input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>

          <div className="field full">
            <label>Image</label>
            <div className="with-btn">
              <input
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Paste an image URL, or upload →"
                style={{ fontFamily: "var(--sans)", letterSpacing: 0 }}
              />
              <label className="btn secondary" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center" }}>
                Upload
                <input type="file" accept="image/*" hidden onChange={onFile} />
              </label>
            </div>
            {image && (
              <div style={{ marginTop: 4 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="preview" style={{ height: 80, borderRadius: 6, border: "1px solid var(--line)", objectFit: "cover" }} />
              </div>
            )}
          </div>

          <div className="field full">
            <label>Authenticity code</label>
            <div className="with-btn">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="AUTH-XXXX-XXXX" />
              <button className="btn secondary" type="button" onClick={() => setCode(generateCode())}>
                Generate
              </button>
            </div>
          </div>

          <div className="field full check">
            <input id="authentic" type="checkbox" checked={authentic} onChange={(e) => setAuthentic(e.target.checked)} />
            <label htmlFor="authentic" style={{ textTransform: "none", letterSpacing: 0, fontFamily: "var(--sans)", fontSize: 14, color: "var(--ink)" }}>
              Mark as authentic
            </label>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
