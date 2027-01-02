"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

export type InvitationScan = {
  /** QR data URL; null/undefined while loading (white placeholder card). */
  src?: string | null;
  label: string;
  alt?: string;
  /** Admin thumbnail only: whole white card is the enlarge tap target. */
  onClick?: () => void;
  ariaLabel?: string;
  /** Admin main-photo preview: blank white card, never a fake scan. */
  blank?: boolean;
};

/**
 * The §14 invitation overlay: Dear-name, date · venue and the two
 * private scans over the bottom of the one 9:16 main photo — no
 * solid block under the photo. Every size is a % of the invitation
 * width W (cqw against .main-photo-frame), so the guest card, Admin
 * thumbnail and Admin preview are true scale copies of the 900×1600
 * composite (src/lib/invitation-photo.ts). Long names/venues wrap to
 * at most two lines and grow upward; only past the 36%-of-height cap
 * do the Dear/date fonts shrink proportionally (§14.7).
 */
export default function InvitationOverlay({
  dearName,
  dateVenue,
  scans,
}: {
  dearName: string;
  dateVenue: string;
  scans: [InvitationScan, InvitationScan];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dearRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const keyRef = useRef("");

  useLayoutEffect(() => {
    const key = `${dearName}\n${dateVenue}`;
    if (keyRef.current !== key) {
      keyRef.current = key;
      if (scale !== 1) { setScale(1); return; }
    }
    const root = rootRef.current;
    const frame = root?.parentElement;
    if (!root || !frame || !frame.clientHeight || !root.clientWidth) return;
    const lines = (el: HTMLDivElement | null) => {
      if (!el) return 1;
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      return lh > 0 ? Math.round(el.scrollHeight / lh) : 1;
    };
    const tooTall = root.scrollHeight > frame.clientHeight * 0.36;
    const tooManyLines = lines(dearRef.current) > 2 || lines(dateRef.current) > 2;
    if ((tooTall || tooManyLines) && scale > 0.35) {
      setScale(Math.max(0.35, scale * 0.96));
    }
  });

  useLayoutEffect(() => {
    const onResize = () => setScale(1);
    window.addEventListener("resize", onResize);
    // Cormorant swapping in can change line count/height: re-measure
    // from full size once fonts settle, same as a resize.
    let live = true;
    document.fonts?.ready.then(() => { if (live) setScale(1); }).catch(() => {});
    return () => { live = false; window.removeEventListener("resize", onResize); };
  }, []);

  return (
    <div
      ref={rootRef}
      className="invite-overlay"
      style={{ "--invite-text-scale": scale } as CSSProperties}
    >
      <div ref={dearRef} className="invite-overlay-dear">{dearName}</div>
      <div ref={dateRef} className="invite-overlay-date">{dateVenue}</div>
      <div className="invite-overlay-scans">
        {scans.map((scan) => (
          <figure key={scan.label}>
            {scan.onClick && scan.src ? (
              <button
                type="button"
                className="invite-scan-card"
                aria-label={scan.ariaLabel}
                onClick={scan.onClick}
              >
                <img loading="lazy" decoding="async" src={scan.src} alt={scan.alt ?? ""} />
              </button>
            ) : (
              <span className="invite-scan-card" aria-hidden={scan.blank || !scan.src ? true : undefined}>
                {scan.src && !scan.blank ? (
                  <img loading="lazy" decoding="async" src={scan.src} alt={scan.alt ?? ""} />
                ) : null}
              </span>
            )}
            <figcaption>{scan.label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
