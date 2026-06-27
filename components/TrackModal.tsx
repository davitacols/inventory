"use client";

import { useEffect, useState } from "react";
import {
  productEvents,
  productMovements,
  addEvent,
  removeEvent,
  addMovement,
  EVENT_STATUSES,
  fmtDate,
  type TrackEvent,
  type Movement,
} from "@/lib/store";
import Timeline from "@/components/Timeline";

export default function TrackModal({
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
  const [events, setEvents] = useState<TrackEvent[]>([]);
  const [moves, setMoves] = useState<Movement[]>([]);

  // event form
  const [status, setStatus] = useState(EVENT_STATUSES[0]);
  const [location, setLocation] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  // movement form
  const [mType, setMType] = useState<"in" | "out">("in");
  const [mQty, setMQty] = useState("1");
  const [mReason, setMReason] = useState("");

  function refresh() {
    setEvents(productEvents(productId));
    setMoves(productMovements(productId));
  }

  useEffect(refresh, [productId]);

  function onAddEvent() {
    addEvent(productId, { status, location, note, date });
    setLocation("");
    setNote("");
    refresh();
  }

  function onDeleteEvent(id: string) {
    removeEvent(productId, id);
    refresh();
  }

  function onAddMove() {
    const qty = Number(mQty);
    if (!qty || qty < 1) return;
    addMovement(productId, { type: mType, qty, reason: mReason });
    setMReason("");
    refresh();
    onChanged(); // quantity changed → parent refreshes table + stats
  }

  return (
    <div className="modal-backdrop show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal wide">
        <h2>Track · {productName}</h2>
        <div className="track-grid">
          <div className="track-section">
            <p className="section-title">Journey timeline</p>
            <Timeline events={events} onDelete={onDeleteEvent} />
            <div className="inline-form">
              <div className="field">
                <label>Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  {EVENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field grow">
                <label>Location</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Abuja DC" />
              </div>
              <div className="field grow">
                <label>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="field grow" style={{ flexBasis: "100%" }}>
                <label>Note (optional)</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Received & stored" />
              </div>
              <button className="btn small" type="button" onClick={onAddEvent}>
                Add event
              </button>
            </div>
          </div>

          <div className="track-section">
            <p className="section-title">Stock movements</p>
            <table className="moves">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Balance</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {moves.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: "var(--ink-soft)" }}>
                      No movements yet.
                    </td>
                  </tr>
                ) : (
                  moves.map((m) => (
                    <tr key={m.id}>
                      <td>{fmtDate(m.date)}</td>
                      <td className={m.type}>{m.type === "in" ? "Stock in" : "Stock out"}</td>
                      <td className={`num ${m.type}`}>
                        {m.type === "in" ? "+" : "−"}
                        {m.qty}
                      </td>
                      <td className="num">{m.balance}</td>
                      <td>{m.reason || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="inline-form">
              <div className="field">
                <label>Type</label>
                <select value={mType} onChange={(e) => setMType(e.target.value as "in" | "out")}>
                  <option value="in">Stock in</option>
                  <option value="out">Stock out</option>
                </select>
              </div>
              <div className="field">
                <label>Qty</label>
                <input type="number" min={1} value={mQty} onChange={(e) => setMQty(e.target.value)} style={{ width: 80 }} />
              </div>
              <div className="field grow">
                <label>Reason</label>
                <input value={mReason} onChange={(e) => setMReason(e.target.value)} placeholder="e.g. New shipment / Sale" />
              </div>
              <button className="btn small" type="button" onClick={onAddMove}>
                Record
              </button>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
