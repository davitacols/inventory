"use client";

import { useState } from "react";
import { PROTECT_PRICE, money, subscribeProtect, type Product } from "@/lib/store";

export default function PaymentModal({
  product,
  onClose,
  onPaid,
}: {
  product: Product;
  onClose: () => void;
  onPaid: () => void;
}) {
  const [processing, setProcessing] = useState(false);

  function pay() {
    setProcessing(true);
    // Simulated payment. In production this is a Stripe Checkout session and the
    // subscription is only granted from a verified webhook — never client-side.
    setTimeout(() => {
      subscribeProtect(product.id);
      onPaid();
    }, 700);
  }

  return (
    <div className="modal-backdrop show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <h2>Protect plan</h2>
        <p className="sub" style={{ color: "var(--ink-soft)", marginTop: -8 }}>
          For <b>{product.name}</b>
        </p>

        <ul style={{ margin: "16px 0", paddingLeft: 18, color: "var(--ink-soft)", fontSize: 14, lineHeight: 1.9 }}>
          <li>Live location updates &amp; full history trail</li>
          <li>Lost mode with a shareable recovery link</li>
          <li>Location-change alerts</li>
        </ul>

        <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "14px 16px" }}>
          <span style={{ color: "var(--ink-soft)", fontSize: 14 }}>Annual subscription</span>
          <span style={{ fontFamily: "var(--serif)", fontSize: 22, fontWeight: 600 }}>{money(PROTECT_PRICE)}/yr</span>
        </div>

        <p className="hint" style={{ color: "var(--ink-soft)", marginTop: 12 }}>
          Simulated checkout — no real card is charged.
        </p>

        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose} disabled={processing}>
            Cancel
          </button>
          <button className="btn" onClick={pay} disabled={processing}>
            {processing ? "Processing…" : `Pay ${money(PROTECT_PRICE)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
