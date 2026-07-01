"use client";

import { useEffect, useState } from "react";
import {
  productTracker,
  attachTracker,
  removeTracker,
  setTrackerStatus,
  setLocation,
  simulateMovement,
  formatCoords,
  mapsUrl,
  fmtDateTime,
  type Tracker,
} from "@/lib/store";
import { PinIcon, AlertIcon } from "@/components/icons";

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  lost: "Lost",
  recovered: "Recovered",
};

export default function TrackerModal({
  productId,
  productName,
  onClose,
  onChanged,
}: {
  productId: string;
  productName: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [tracker, setTracker] = useState<Tracker | null>(null);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");

  function refresh() {
    const t = productTracker(productId);
    setTracker(t);
    if (t) {
      setLat(t.lat.toFixed(5));
      setLng(t.lng.toFixed(5));
    }
    onChanged();
  }

  useEffect(refresh, [productId]);

  function attach() {
    attachTracker(productId);
    refresh();
  }

  return (
    <div className="modal-backdrop show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>
          <PinIcon size={18} /> Tracker · {productName}
        </h2>

        {!tracker ? (
          <div className="attach-empty">
            <p>No tracker is attached to this device yet.</p>
            <button className="btn" onClick={attach}>
              Attach tracker
            </button>
          </div>
        ) : (
          <>
            {tracker.status === "lost" && (
              <div className="lost-alert">
                <AlertIcon />
                <div>
                  <h3>This device is marked as lost</h3>
                  <div className="meta">
                    Last seen {fmtDateTime(tracker.lastSeen)} near{" "}
                    <span className="mono">{formatCoords(tracker.lat, tracker.lng)}</span>. Track its
                    last-known location below.
                  </div>
                </div>
              </div>
            )}

            <div className="status-row">
              <span className={`badge ${tracker.status}`}>{STATUS_LABEL[tracker.status]}</span>
              {tracker.status !== "lost" ? (
                <button className="btn danger small" onClick={() => { setTrackerStatus(productId, "lost"); refresh(); }}>
                  Mark as lost
                </button>
              ) : (
                <button className="btn small" onClick={() => { setTrackerStatus(productId, "recovered"); refresh(); }}>
                  Mark recovered
                </button>
              )}
              {tracker.status !== "active" && (
                <button className="btn secondary small" onClick={() => { setTrackerStatus(productId, "active"); refresh(); }}>
                  Set active
                </button>
              )}
            </div>

            <dl className="device-meta">
              <dt>Device ID</dt>
              <dd className="mono">{tracker.deviceId}</dd>
              <dt>Last seen</dt>
              <dd>{fmtDateTime(tracker.lastSeen)}</dd>
              <dt>Coordinates</dt>
              <dd className="mono">{formatCoords(tracker.lat, tracker.lng)}</dd>
              <dt>Battery</dt>
              <dd>
                <span className={`battery ${tracker.battery <= 20 ? "low" : ""}`}>
                  <span className="bar">
                    <span style={{ width: `${tracker.battery}%` }} />
                  </span>
                  {tracker.battery}%
                </span>
              </dd>
            </dl>

            <a className="maps-link" href={mapsUrl(tracker.lat, tracker.lng)} target="_blank" rel="noopener noreferrer">
              <PinIcon /> Open last-known location in Google Maps →
            </a>

            <div className="geo-actions" style={{ marginTop: 14 }}>
              <button className="btn secondary small" onClick={() => { simulateMovement(productId); refresh(); }}>
                Simulate ping
              </button>
            </div>

            <div className="inline-form">
              <div className="field">
                <label>Latitude</label>
                <input type="number" step="0.00001" value={lat} onChange={(e) => setLat(e.target.value)} style={{ width: 130 }} />
              </div>
              <div className="field">
                <label>Longitude</label>
                <input type="number" step="0.00001" value={lng} onChange={(e) => setLng(e.target.value)} style={{ width: 130 }} />
              </div>
              <button
                className="btn small"
                type="button"
                onClick={() => { setLocation(productId, Number(lat), Number(lng)); refresh(); }}
              >
                Set location
              </button>
            </div>

            <p className="section-title" style={{ marginTop: 22 }}>
              Location history
            </p>
            <ul className="geo-history">
              {tracker.history
                .slice()
                .reverse()
                .map((pt, i) => (
                  <li key={pt.ts + "_" + i}>
                    <span className="when">
                      {fmtDateTime(pt.ts)}
                      {pt.label ? ` · ${pt.label}` : ""}
                    </span>
                    <a className="where maps-link" href={mapsUrl(pt.lat, pt.lng)} target="_blank" rel="noopener noreferrer">
                      {formatCoords(pt.lat, pt.lng)}
                    </a>
                  </li>
                ))}
            </ul>

            <div className="modal-actions">
              <button className="btn secondary" onClick={() => { if (confirm("Remove this tracker?")) { removeTracker(productId); refresh(); } }}>
                Remove tracker
              </button>
              <button className="btn" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
