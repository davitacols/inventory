"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { Product } from "@/lib/store";

export default function QRModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [dataUrl, setDataUrl] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/?code=${encodeURIComponent(product.code)}`;
    setLink(url);
    QRCode.toDataURL(url, { width: 320, margin: 1, color: { dark: "#17150f", light: "#ffffff" } })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [product.code]);

  return (
    <div className="modal-backdrop show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 400, textAlign: "center" }}>
        <h2>Authenticity QR</h2>
        <p className="sub" style={{ color: "var(--ink-soft)", marginTop: -8 }}>
          {product.name}
        </p>

        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt={`QR for ${product.code}`}
            style={{ width: 240, height: 240, margin: "16px auto", display: "block", border: "1px solid var(--line)", borderRadius: 8 }}
          />
        ) : (
          <div style={{ height: 240 }} />
        )}

        <div className="code" style={{ display: "inline-block", fontFamily: "var(--mono)", letterSpacing: "0.06em" }}>
          {product.code}
        </div>

        <p className="hint" style={{ color: "var(--ink-soft)", marginTop: 12 }}>
          Print on the product / packaging. Scanning opens instant verification and its journey.
        </p>

        <div className="modal-actions" style={{ justifyContent: "center" }}>
          <a className="btn secondary" href={dataUrl || undefined} download={`qr-${product.code}.png`}>
            Download PNG
          </a>
          <button className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
