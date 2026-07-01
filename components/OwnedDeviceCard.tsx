"use client";

import {
  isProtected,
  warrantyInfo,
  simulateMovement,
  setTrackerStatus,
  setHome,
  clearAlerts,
  unclaimDevice,
  formatCoords,
  mapsUrl,
  fmtDate,
  fmtDateTime,
  type Product,
} from "@/lib/store";
import Thumb from "@/components/Thumb";
import Timeline from "@/components/Timeline";
import { PinIcon, TickIcon, AlertIcon } from "@/components/icons";

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  lost: "Lost",
  recovered: "Recovered",
};

export default function OwnedDeviceCard({
  product,
  email,
  onChanged,
  onUpgrade,
}: {
  product: Product;
  email: string;
  onChanged: () => void;
  onUpgrade: (p: Product) => void;
}) {
  const t = product.tracker;
  const protectedOn = isProtected(product);
  const warranty = warrantyInfo(product);

  return (
    <article className="card" style={{ padding: 20 }}>
      <div className="cell-product" style={{ alignItems: "flex-start", gap: 14 }}>
        <Thumb product={product} className="thumb" />
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="name" style={{ fontFamily: "var(--serif)", fontSize: 18, fontWeight: 600 }}>
              {product.name}
            </span>
            {product.authentic && (
              <span className="badge ok">
                <TickIcon /> Authentic
              </span>
            )}
            {t && <span className={`badge ${t.status}`}>{STATUS_LABEL[t.status]}</span>}
          </div>
          <div className="sub">
            {product.category || "Device"}
            {product.sku ? ` · ${product.sku}` : ""}
          </div>
          {warranty.registered && (
            <div style={{ marginTop: 6 }}>
              <span className={`badge ${warranty.active ? "ok" : "flag"}`}>
                {warranty.active ? (
                  <>
                    <TickIcon /> Warranty to {fmtDate(warranty.until)}
                  </>
                ) : (
                  "Warranty expired"
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      {!t ? (
        <p className="sub" style={{ marginTop: 14 }}>
          No tracker on this device.
        </p>
      ) : (
        <>
          {t.status === "lost" && (
            <div className="lost-alert" style={{ marginTop: 16, marginBottom: 0 }}>
              <AlertIcon />
              <div>
                <h3>Marked as lost</h3>
                <div className="meta">
                  Last seen {fmtDateTime(t.lastSeen)}.{" "}
                  {protectedOn ? (
                    <a className="maps-link" href={mapsUrl(t.lat, t.lng)} target="_blank" rel="noopener noreferrer">
                      Share recovery link →
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {/* Free: last-known location on demand */}
          <div className="device-meta" style={{ marginTop: 16 }}>
            <dt>Last known</dt>
            <dd>
              <a className="maps-link" href={mapsUrl(t.lat, t.lng)} target="_blank" rel="noopener noreferrer">
                <PinIcon /> {formatCoords(t.lat, t.lng)}
              </a>
            </dd>
            <dt>Updated</dt>
            <dd>{fmtDateTime(t.lastSeen)}</dd>
          </div>

          {protectedOn ? (
            <>
              <div className="geo-actions">
                <button className="btn secondary small" onClick={() => { simulateMovement(product.id); onChanged(); }}>
                  Update location
                </button>
                <button className="btn secondary small" onClick={() => { setHome(product.id); onChanged(); }}>
                  Set as home
                </button>
                {t.status !== "lost" ? (
                  <button className="btn danger small" onClick={() => { setTrackerStatus(product.id, "lost"); onChanged(); }}>
                    Report lost
                  </button>
                ) : (
                  <button className="btn small" onClick={() => { setTrackerStatus(product.id, "recovered"); onChanged(); }}>
                    Mark recovered
                  </button>
                )}
              </div>
              <p className="hint" style={{ color: "var(--ink-soft)", fontSize: 12.5, marginTop: 6 }}>
                {t.home
                  ? `Geofence alerts on · ${t.geofenceKm} km around home`
                  : "No home set — tap “Set as home” to enable geofence alerts."}
              </p>

              {t.alerts.length > 0 && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
                    <p className="section-title" style={{ margin: 0 }}>
                      Alerts
                    </p>
                    <button className="btn secondary small" onClick={() => { clearAlerts(product.id); onChanged(); }}>
                      Clear
                    </button>
                  </div>
                  <ul className="geo-history">
                    {t.alerts
                      .slice()
                      .reverse()
                      .map((a) => (
                        <li key={a.id}>
                          <span
                            className="when"
                            style={{
                              color:
                                a.type === "left_home" || a.type === "found_report"
                                  ? "var(--danger)"
                                  : "var(--accent)",
                              fontWeight: a.read ? 400 : 600,
                            }}
                          >
                            {a.message}
                          </span>
                          <span className="where">{fmtDateTime(a.ts)}</span>
                        </li>
                      ))}
                  </ul>
                </>
              )}

              <p className="section-title" style={{ marginTop: 18 }}>
                Location history
              </p>
              <Timeline
                events={t.history
                  .slice()
                  .reverse()
                  .map((pt, i) => ({
                    id: `${pt.ts}_${i}`,
                    status: pt.label || "Location update",
                    location: formatCoords(pt.lat, pt.lng),
                    note: "",
                    date: pt.ts,
                  }))}
              />

              <p className="hint" style={{ color: "var(--ink-soft)", marginTop: 14 }}>
                Protected until {fmtDate(product.protectUntil)}
              </p>
            </>
          ) : (
            <div className="card" style={{ marginTop: 16, background: "var(--accent-soft)", borderColor: "#bfd9c7" }}>
              <p className="section-title" style={{ color: "var(--accent)" }}>Upgrade to Protect</p>
              <p className="sub" style={{ marginBottom: 12 }}>
                Unlock live location updates, full history trail, lost mode with a recovery link, and
                movement alerts.
              </p>
              <button className="btn" onClick={() => onUpgrade(product)}>
                Protect this device
              </button>
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: 18, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
        <button
          className="btn danger small"
          onClick={() => {
            if (confirm(`Remove "${product.name}" from your account?`)) {
              unclaimDevice(product.id, email);
              onChanged();
            }
          }}
        >
          Remove device
        </button>
      </div>
    </article>
  );
}
