"use client";

import { fmtDate, type TrackEvent } from "@/lib/store";

export default function Timeline({
  events,
  onDelete,
}: {
  events: TrackEvent[];
  onDelete?: (id: string) => void;
}) {
  return (
    <ul className="timeline">
      {events.length === 0 ? (
        <li style={{ border: "none" }}>
          <span className="tl-meta">No events yet.</span>
        </li>
      ) : (
        events.map((ev, i) => (
          <li key={ev.id} className={i === events.length - 1 ? "current" : ""}>
            {onDelete && (
              <button className="tl-del" title="Delete" onClick={() => onDelete(ev.id)}>
                &times;
              </button>
            )}
            <div className="tl-status">{ev.status}</div>
            <div className="tl-meta">
              {fmtDate(ev.date)}
              {ev.location && (
                <>
                  {" · "}
                  <span className="loc">{ev.location}</span>
                </>
              )}
              {ev.note && (
                <>
                  <br />
                  {ev.note}
                </>
              )}
            </div>
          </li>
        ))
      )}
    </ul>
  );
}
