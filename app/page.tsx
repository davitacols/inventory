"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  seedIfEmpty,
  allProducts,
  verify,
  logScan,
  productEvents,
  money,
  type Product,
  type VerifyResult,
} from "@/lib/store";
import Thumb from "@/components/Thumb";
import Timeline from "@/components/Timeline";
import { CheckIcon, CrossIcon, AlertIcon, TickIcon } from "@/components/icons";

// Records the verification for the brand dashboard, then returns the result.
function verifyAndLog(codeValue: string): VerifyResult {
  const res = verify(codeValue);
  if (res.status === "authentic") logScan("authentic", codeValue);
  else if (res.status === "not_found") logScan("counterfeit", res.code);
  else if (res.status === "flagged") logScan("flagged", codeValue);
  return res;
}

function UserPageInner() {
  const params = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<VerifyResult | null>(null);

  useEffect(() => {
    seedIfEmpty();
    setProducts(allProducts());
    setMounted(true);
    // Auto-verify when arriving from a scanned QR: /?code=AUTH-XXXX-XXXX
    const c = params.get("code");
    if (c) {
      setCode(c);
      setResult(verifyAndLog(c));
    }
  }, [params]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, query]);

  function onVerify() {
    setResult(verifyAndLog(code));
  }

  return (
    <main className="container">
      <section className="hero">
        <p className="eyebrow">Authenticity check</p>
        <h1>Confirm your product is the real thing.</h1>
        <p>
          Enter the authenticity code printed on your product or its packaging. We&apos;ll match it
          against our registry and tell you if it&apos;s genuine.
        </p>
      </section>

      <section className="verify card">
        <p className="section-title">Verify by code</p>
        <div className="verify-row">
          <input
            type="text"
            placeholder="AUTH-XXXX-XXXX"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onVerify()}
          />
          <button className="btn" onClick={onVerify}>
            Verify
          </button>
        </div>
        {result && <VerifyResultView result={result} />}
        <p className="hint" style={{ marginTop: 16, marginBottom: 0, color: "var(--ink-soft)", fontSize: 13 }}>
          Found someone&apos;s lost device?{" "}
          <a href="/recover">Report it here →</a>
        </p>
      </section>

      <section>
        <div className="toolbar">
          <p className="section-title" style={{ margin: 0 }}>
            Browse catalog
          </p>
          <input
            className="search"
            type="text"
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {!mounted ? null : filtered.length === 0 ? (
          <div className="empty">No products found.</div>
        ) : (
          <div className="grid">
            {filtered.map((p) => (
              <article className="product" key={p.id}>
                <Thumb product={p} />
                {p.authentic ? (
                  <span className="badge ok">
                    <TickIcon /> Authentic
                  </span>
                ) : (
                  <span className="badge flag">Flagged</span>
                )}
                <div className="name">{p.name}</div>
                <div className="sub">
                  {p.category || "Uncategorized"}
                  {p.sku ? ` · ${p.sku}` : ""}
                </div>
                <div className="price">{money(p.price)}</div>
                {p.quantity > 0 ? (
                  <span className="sub">{p.quantity} in stock</span>
                ) : (
                  <span className="badge low">Out of stock</span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function VerifyResultView({ result }: { result: VerifyResult }) {
  let kind = "flagged";
  let icon = <AlertIcon />;
  let title = "Enter a code";
  let meta: React.ReactNode = "Type the authenticity code from your product.";
  let events: React.ReactNode = null;

  if (result.status === "not_found") {
    kind = "not_found";
    icon = <CrossIcon />;
    title = "Not authentic";
    meta = (
      <>
        No product matches code <b>{result.code}</b>. This item may be counterfeit.
      </>
    );
  } else if (result.status === "flagged") {
    kind = "flagged";
    icon = <AlertIcon />;
    title = "Flagged item";
    meta = (
      <>
        <b>{result.product.name}</b> exists in our registry but is flagged as not authentic. Contact
        the seller.
      </>
    );
  } else if (result.status === "authentic") {
    const p = result.product;
    kind = "authentic";
    icon = <CheckIcon />;
    title = "Authentic";
    meta = (
      <>
        <b>{p.name}</b>
        {p.sku ? ` · SKU ${p.sku}` : ""}
        {p.category ? ` · ${p.category}` : ""}
        <br />
        Verified as a genuine product.
      </>
    );
    events = (
      <>
        <div className="meta" style={{ marginTop: 14 }}>
          <b>Product journey</b>
        </div>
        <Timeline events={productEvents(p.id)} />
      </>
    );
  }

  return (
    <div className={`result show ${kind}`}>
      {icon}
      <div>
        <h3>{title}</h3>
        <div className="meta">{meta}</div>
        {events}
      </div>
    </div>
  );
}

export default function UserPage() {
  return (
    <Suspense fallback={<main className="container" />}>
      <UserPageInner />
    </Suspense>
  );
}
