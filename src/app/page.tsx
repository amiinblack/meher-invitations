"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Wedding = any;

export default function Home() {
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [routeFor, setRouteFor] = useState<Wedding | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/weddings")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setWeddings(d.weddings || [])))
      .catch(() => setError("Could not load weddings"));
  }, []);

  return (
    <main className="wrap">
      <section className="hero">
        <p className="eyebrow">Somali Meher</p>
        <h1>One invitation. Two scans.<br />A calmer meher day.</h1>
        <p className="muted">Payment secure. No one leaves until paid.<br />No one leaves with 2 people&apos;s money.</p>
        <p><Link className="btn" href="/order">Order for your meher</Link></p>
      </section>

      <section className="card center" id="get-paid">
        <h2>Get paid</h2>
        <p>Payment secure. No one leaves until paid.<br />No one leaves with 2 people&apos;s money.</p>
        <p className="muted">Open your invitation link and use scan 2 at the wedding. The family holds the money. We pay the guests.</p>
      </section>

      <h2 id="weddings">Weddings coming up</h2>
      {error && <p className="error">{error}</p>}
      {weddings.length === 0 && !error && <p className="muted">No weddings yet. Order yours above.</p>}
      {weddings.map((w) => (
        <article className="card" key={w.id}>
          {w.design_photo_url ? (
            <div className="arch"><img src={w.design_photo_url} alt="Invitation design" /></div>
          ) : w.couple_photo_url ? (
            <div className="arch"><img src={w.couple_photo_url} alt="Couple" /></div>
          ) : null}
          <h3 className="center">{w.groom_name} &amp; {w.bride_name}</h3>
          <p className="center muted">
            {new Date(w.starts_at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })}
            <br />{w.venue}{w.location_text ? ` · ${w.location_text}` : ""}
          </p>
          <p className="center">
            <button className="btn btn-ghost btn-small" onClick={() => setRouteFor(routeFor?.id === w.id ? null : w)}>
              How to get there
            </button>
          </p>
          {routeFor?.id === w.id && (
            <div className="card">
              <h4>Route explanation</h4>
              <p>{w.route_explanation || `Head to ${w.venue}${w.location_text ? `, ${w.location_text}` : ""}. Show your invitation scan at the door.`}</p>
              <p>
                <a className="btn btn-small" target="_blank" rel="noreferrer"
                   href={`https://www.google.com/maps/dir/?api=1&destination=${w.venue_lat != null ? `${w.venue_lat},${w.venue_lng}` : encodeURIComponent([w.venue, w.location_text].filter(Boolean).join(", "))}`}>
                  Open in Google Maps
                </a>
              </p>
            </div>
          )}
        </article>
      ))}
    </main>
  );
}
