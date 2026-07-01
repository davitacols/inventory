"use client";

import { useEffect, useState } from "react";
import {
  seedIfEmpty,
  currentUser,
  signIn,
  signOut,
  myDevices,
  claimDevice,
  type Product,
  type ClaimResult,
} from "@/lib/store";
import OwnedDeviceCard from "@/components/OwnedDeviceCard";
import PaymentModal from "@/components/PaymentModal";

export default function DevicesPage() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [devices, setDevices] = useState<Product[]>([]);

  const [code, setCode] = useState("");
  const [claimMsg, setClaimMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [payFor, setPayFor] = useState<Product | null>(null);

  useEffect(() => {
    seedIfEmpty();
    const u = currentUser();
    setUser(u);
    if (u) setDevices(myDevices(u));
    setMounted(true);
  }, []);

  function refresh(u = user) {
    if (u) setDevices(myDevices(u));
  }

  function doSignIn() {
    const email = emailInput.trim().toLowerCase();
    if (!email || !email.includes("@")) return;
    const u = signIn(email);
    setUser(u);
    setDevices(myDevices(u));
  }

  function doSignOut() {
    signOut();
    setUser(null);
    setDevices([]);
    setClaimMsg(null);
  }

  function doClaim() {
    if (!user) return;
    const res: ClaimResult = claimDevice(code, user);
    if (res.status === "not_found") {
      setClaimMsg({ ok: false, text: "No product matches that code. Check it and try again." });
    } else if (res.status === "taken") {
      setClaimMsg({ ok: false, text: "That device is already registered to another account." });
    } else if (res.status === "already_yours") {
      setClaimMsg({ ok: false, text: "You've already registered this device." });
    } else {
      setClaimMsg({ ok: true, text: `Registered “${res.product.name}”. Warranty activated and its tracker is now active.` });
      setCode("");
      refresh();
    }
  }

  if (!mounted) return <main className="container" />;

  if (!user) {
    return (
      <main className="container">
        <div className="card gate">
          <h2>Track your devices</h2>
          <p className="sub">Sign in to register products you own and track them if lost.</p>
          <input
            className="search"
            type="email"
            placeholder="you@email.com"
            style={{ width: "100%" }}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSignIn()}
          />
          <button className="btn" onClick={doSignIn}>
            Continue
          </button>
          <p className="hint">Mock sign-in for the prototype — any email works, no password.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="toolbar" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: 28, margin: 0, fontWeight: 600 }}>My devices</h1>
          <p className="sub" style={{ margin: 0 }}>
            Signed in as {user}
          </p>
        </div>
        <button className="btn secondary small" onClick={doSignOut}>
          Sign out
        </button>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <p className="section-title">Register a device</p>
        <p className="sub" style={{ marginBottom: 12 }}>
          Enter the authenticity code on your product to add it to your account.
        </p>
        <div className="verify-row">
          <input
            type="text"
            placeholder="AUTH-XXXX-XXXX"
            style={{
              flex: 1,
              padding: "14px 16px",
              fontFamily: "var(--mono)",
              fontSize: 16,
              letterSpacing: "0.08em",
              borderRadius: 6,
              border: "1px solid var(--line-strong)",
              background: "var(--paper)",
              color: "var(--ink)",
              textTransform: "uppercase",
            }}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doClaim()}
          />
          <button className="btn" onClick={doClaim}>
            Register
          </button>
        </div>
        {claimMsg && (
          <p style={{ marginTop: 12, marginBottom: 0, fontSize: 14, color: claimMsg.ok ? "var(--accent)" : "var(--danger)" }}>
            {claimMsg.text}
          </p>
        )}
      </div>

      {devices.length === 0 ? (
        <div className="empty">No devices registered yet. Add one with its authenticity code above.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {devices.map((p) => (
            <OwnedDeviceCard
              key={p.id}
              product={p}
              email={user}
              onChanged={refresh}
              onUpgrade={(prod) => setPayFor(prod)}
            />
          ))}
        </div>
      )}

      {payFor && (
        <PaymentModal
          product={payFor}
          onClose={() => setPayFor(null)}
          onPaid={() => {
            setPayFor(null);
            refresh();
          }}
        />
      )}
    </main>
  );
}
