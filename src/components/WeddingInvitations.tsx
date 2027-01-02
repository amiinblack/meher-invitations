"use client";
import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArchArtwork, Icon, type ArtVariant } from "./Artwork";
import { ModalShell } from "./Modal";
import {
  dedupeWeddings, mainInvitationPhoto,
  fmtDateSafe, safeTime, daysToGo,
} from "@/lib/wedding-shared";
import { useAuth } from "./AuthProvider";
import { SITE_NAME } from "@/lib/brand";

export type Wedding = any;

export function fmtDate(iso: string) {
  return fmtDateSafe(iso);
}
export function fmtShort(iso: string) {
  return fmtDateSafe(iso, {
    day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}
export function variantFor(w: Wedding): ArtVariant {
  const s = String(w?.design_style || "").toLowerCase();
  if (s.includes("ivory")) return "ivory";
  if (s.includes("blush")) return "blush";
  if (s.includes("midnight")) return "midnight";
  if (s.includes("emerald") || s.includes("coastal")) return "emerald";
  return "maroon";
}
export function mapsHref(w: Wedding) {
  const dest =
    w.venue_lat != null && w.venue_lng != null
      ? `${w.venue_lat},${w.venue_lng}`
      : encodeURIComponent([w.venue, w.location_text].filter(Boolean).join(", "));
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

/**
 * Weddings from the gated API — fetched ONLY after the server has
 * verified admin (§9.4/§9.8). Callers pass enabled: isAdmin, and the
 * hook itself also no-ops unless status is "admin", so a
 * public/guest/checking viewer never triggers a weddings request
 * either way. The permanent four arrive from the server like every
 * other wedding (no client merge fallback, C5). Signing out (or
 * enabled turning false) clears the list immediately.
 */
export function useWeddings({ enabled }: { enabled: boolean }) {
  const auth = useAuth();
  const isAdmin = enabled && auth.status === "admin";
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [now] = useState(Date.now()); // static: days-to-go only

  useEffect(() => {
    if (!isAdmin) {
      setWeddings([]);
      setLoaded(false);
      setError("");
      return;
    }
    let cancelled = false;
    (async () => {
      const res = await auth.adminFetch(
        "/api/weddings", undefined, "Could not load invitations. Please refresh."
      );
      if (cancelled) return;
      if (!res.ok || !Array.isArray(res.data.weddings)) {
        setError("Could not load invitations. Please refresh.");
      } else {
        setError("");
        setWeddings(dedupeWeddings(res.data.weddings));
      }
      setLoaded(true);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  return { allWeddings: weddings, loaded, error, now };
}

/** Final-shape skeleton cards while weddings load — never blank, never a jump. */
export function WeddingCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="wedding-grid" aria-label="Loading invitations" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <article className="wedding-card" key={i} aria-hidden="true">
          <div className="wc-art skeleton" />
          <div className="wc-body">
            <div className="skeleton skeleton-line" style={{ width: "70%", margin: "4px auto" }} />
            <div className="skeleton skeleton-line short" style={{ margin: "10px auto" }} />
            <div className="skeleton skeleton-line" style={{ width: 160, height: 44, borderRadius: 999, margin: "18px auto 0" }} />
          </div>
        </article>
      ))}
    </div>
  );
}

/** The invitation cards + details modal + route, shared by home and /invitations. */
export function WeddingCards({ weddings, now }: { weddings: Wedding[]; now: number }) {
  const [routeFor, setRouteFor] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<any>(null);

  return (
    <>
      <div className="wedding-grid">
        {weddings.map((w) => (
          <article className="wedding-card clickable" key={w.id} onClick={() => setDetailFor(w)} role="button" tabIndex={0} aria-label={`See wedding details for ${w.bride_name} and ${w.groom_name}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDetailFor(w); } }}>
            <div className="wc-art">
              {mainInvitationPhoto(w) ? (
                <img loading="lazy" decoding="async" src={mainInvitationPhoto(w) as string} alt={`${w.bride_name} and ${w.groom_name} invitation photo`} />
              ) : (
                <ArchArtwork variant={variantFor(w)} />
              )}
            </div>
            <div className="wc-body">
              <h3>{w.bride_name} &amp; {w.groom_name}</h3>
              <p className="wc-meta">
                {fmtDate(w.starts_at)}{daysToGo(w.starts_at, now) !== null ? ` · ${daysToGo(w.starts_at, now)} days to go` : ""}
                <br />{w.venue}{w.location_text ? ` · ${w.location_text}` : ""}
              </p>
              <p className="muted" style={{ margin: "0 0 12px", fontSize: ".9rem" }}>Tap the card to see wedding details</p>
              <div className="wc-actions">
                <button className="btn btn-small" onClick={(e) => { e.stopPropagation(); setDetailFor(w); }}>
                  View details
                </button>{" "}
                <button
                  className="btn btn-ghost btn-small"
                  onClick={(e) => { e.stopPropagation(); setRouteFor(routeFor === w.id ? null : w.id); }}
                  aria-expanded={routeFor === w.id}
                >
                  <Icon name="pin" size={16} /> {routeFor === w.id ? "Hide route" : "How to get there"}
                </button>
              </div>
              {routeFor === w.id && (
                <div className="route-panel">
                  <h4>Route explanation</h4>
                  {w.route_explanation ? (
                    <p className="muted" style={{ margin: 0 }}>{w.route_explanation}</p>
                  ) : (
                    <ol>
                      <li>Head to {w.venue}{w.location_text ? `, ${w.location_text}` : ""}.</li>
                      <li>Arrive a little early and keep your invitation link open on your phone.</li>
                      <li>At the entrance, show scan 1 · Door and be welcomed in by name.</li>
                    </ol>
                  )}
                  <a className="btn btn-small" target="_blank" rel="noreferrer" href={mapsHref(w)}>
                    Open in Google Maps
                  </a>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {detailFor && (
        <ModalShell onClose={() => setDetailFor(null)} label="Wedding details">
            <button className="modal-close" onClick={() => setDetailFor(null)} aria-label="Close wedding details">×</button>
            {mainInvitationPhoto(detailFor) && (
              <img loading="lazy" decoding="async" className="modal-photo" src={mainInvitationPhoto(detailFor) as string} alt={`${detailFor.bride_name} and ${detailFor.groom_name} invitation photo`} />
            )}
            <div className="modal-body">
              <p className="eyebrow">{SITE_NAME}</p>
              <h3>{detailFor.bride_name} &amp; {detailFor.groom_name}</h3>
              <p><b>Date &amp; time:</b> {fmtDate(detailFor.starts_at)}</p>
              {safeTime(detailFor.starts_at) !== null && (
                <p><b>Countdown:</b> {Math.max(0, Math.floor(((safeTime(detailFor.starts_at) as number) - now) / 864e5))} days, {Math.max(0, Math.floor(((safeTime(detailFor.starts_at) as number) - now) / 36e5) % 24)} hours to go</p>
              )}
              <p><b>Venue:</b> {detailFor.venue}</p>
              {detailFor.location_text && <p><b>Location:</b> {detailFor.location_text}</p>}
              {detailFor.message && <p className="muted">{detailFor.message}</p>}
              <h4>How to get there</h4>
              {detailFor.route_explanation ? (
                <p className="muted">{detailFor.route_explanation}</p>
              ) : (
                <ol>
                  <li>Head to {detailFor.venue}{detailFor.location_text ? `, ${detailFor.location_text}` : ""}.</li>
                  <li>Arrive a little early and keep your invitation link open on your phone.</li>
                  <li>At the entrance, show scan 1 · Door and be welcomed in by name.</li>
                </ol>
              )}
              <p className="muted">Payment secure — no one leaves until paid, and no one leaves with 2 people&apos;s money.</p>
              <div className="modal-switch" aria-label="Switch wedding">
                {weddings.map((x) => (
                  <button key={x.id} className={x.id === detailFor.id ? "btn btn-small" : "btn btn-ghost btn-small"}
                    onClick={() => setDetailFor(x)}>
                    {x.bride_name} &amp; {x.groom_name}
                  </button>
                ))}
              </div>
              <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a className="btn" target="_blank" rel="noreferrer" href={mapsHref(detailFor)}>Open in Google Maps</a>
                <button className="btn btn-ghost" onClick={() => setDetailFor(null)}>Back to invitations</button>
              </p>
            </div>
        </ModalShell>
      )}
    </>
  );
}

/** "Have a link or code?" finder. variant "band" = dark homepage band, "small" = light card. */
export function InvitationFinder({ variant = "small" }: { variant?: "band" | "small" }) {
  const router = useRouter();
  const inputId = useId();
  const [code, setCode] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [finding, setFinding] = useState(false);

  function findInvitation(e: any) {
    e.preventDefault();
    const raw = code.trim();
    if (!raw) return setCodeMsg("Paste your invitation link, or type your code.");
    const fromLink = raw.match(/\/invite\/([^/?#\s]+)/);
    const token = fromLink ? fromLink[1] : raw.replace(/\s+/g, "");
    if (token.length < 6) return setCodeMsg("That looks too short — paste the full link we sent you.");
    if (finding) return;
    setFinding(true);
    router.push(`/invite/${encodeURIComponent(token)}`);
  }

  if (variant === "band") {
    return (
      <div className="code-lookup" id="open-invitation">
        <div>
          <h3>Have a link or code?</h3>
          <p>
            Paste the personal invitation link we sent you, or type the code on your invitation, and open it — your
            door scan and your sooryo, safe in your hands.
          </p>
        </div>
        <form className="code-form" onSubmit={findInvitation}>
          <label className="visually-hidden" htmlFor={inputId}>Invitation link or code</label>
          <input
            id={inputId}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your link or type your code"
            aria-label="Invitation link or code"
          />
          <button className="btn" type="submit" disabled={finding}>{finding ? "Opening…" : "Find"}</button>
          {codeMsg && <p className="code-msg">{codeMsg}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="finder-card" id="open-invitation">
      <h3>Have a link or code?</h3>
      <p className="muted">Paste the link we sent you, or type your code.</p>
      <form className="finder-form" onSubmit={findInvitation}>
        <label className="visually-hidden" htmlFor={inputId}>Invitation link or code</label>
        <input
          id={inputId}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste your link or type your code"
          aria-label="Invitation link or code"
        />
        <button className="btn" type="submit" disabled={finding}>{finding ? "Opening…" : "Find"}</button>
      </form>
      {codeMsg && <p className="error" role="status">{codeMsg}</p>}
    </div>
  );
}
