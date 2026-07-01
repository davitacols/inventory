"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  seedIfEmpty,
  lookupForRecovery,
  reportFound,
  type RecoverLookup,
} from "@/lib/store";
import Thumb from "@/components/Thumb";
import { CheckIcon, CrossIcon, AlertIcon, PinIcon } from "@/components/icons";

function RecoverInner() {
  const params = useSearchParams();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<RecoverLookup | null>(null);
  const [note, setNote] = useState("");
  const [reported, setReported] = useState(false);

  useEffect(() => {
    seedIfEmpty();
    const c = params.get("code");
    if (c) {
      setCode(c);
      setResult(lookupForRecovery(c));
    }
  }, [params]);

  function lookup() {
    setReported(false);
    setResult(lookupForRecovery(code));
  }

  function submitFound() {
    if (reportFound(code, note)) setReported(true);
  }

  return (
    <main className="container">
      <section className="hero" style={{ maxWidth: 620 }}>
        <p className="eyebrow">Recovery</p>
        <h1>Found a lost device?</h1>
        <p>
          Enter the authenticity code on the item. If its owner reported it lost, you can let them
          know it&apos;s been found — without seeing any of their private location data.
        </p>
      </section>

      <section className="verify card" style={{ maxWidth: 560 }}>
        <p className="section-title">Look up by code</p>
        <div className="verify-row">
          <input
            type="text"
            placeholder="AUTH-XXXX-XXXX"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && lookup()}
          />
          <button className="btn" onClick={lookup}>
            Look up
          </button>
        </div>

        {result && result.status === "not_found" && (
          <div className="result show not_found">
            <CrossIcon />
            <div>
              <h3>No match</h3>
              <div className="meta">We couldn&apos;t find a product with that code.</div>
            </div>
          </div>
        )}

        {result && result.status === "not_lost" && (
          <div className="result show authentic">
            <CheckIcon />
            <div>
              <h3>Not reported lost</h3>
              <div className="meta">
                <b>{result.product.name}</b> is genuine and isn&apos;t currently marked as lost. No
                action needed.
              </div>
            </div>
          </div>
        )}

        {result && result.status === "lost" && (
          <div className="result show flagged" style={{ flexDirection: "column" }}>
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <AlertIcon />
              <div>
                <h3>This item is reported lost</h3>
                <div className="meta">
                  Thank you for finding it! It belongs to <b>{result.owner ?? "a registered owner"}</b>.
                  Let them know it&apos;s safe and they&apos;ll be notified right away.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 14 }}>
              <Thumb product={result.product} className="thumb" />
              <div>
                <div style={{ fontFamily: "var(--serif)", fontWeight: 600 }}>{result.product.name}</div>
                <div className="sub">{result.product.category}</div>
              </div>
            </div>

            {reported ? (
              <div className="result show authentic" style={{ marginTop: 16 }}>
                <CheckIcon />
                <div>
                  <h3>Owner notified</h3>
                  <div className="meta">
                    Thanks — the owner has been alerted that their device was found. They may reach out
                    to arrange its return.
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 16 }}>
                <div className="field">
                  <label>Message to owner (optional)</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Found at Ikeja City Mall, front desk"
                  />
                </div>
                <button className="btn" style={{ marginTop: 12 }} onClick={submitFound}>
                  <PinIcon /> I found this — notify the owner
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default function RecoverPage() {
  return (
    <Suspense fallback={<main className="container" />}>
      <RecoverInner />
    </Suspense>
  );
}
