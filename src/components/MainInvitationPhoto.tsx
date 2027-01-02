"use client";
import { useState, type ReactNode } from "react";
import {
  mainInvitationPhoto, fmtDateSafe, type WeddingLike,
} from "@/lib/wedding-shared";

/**
 * The one main invitation photo (spec §13.2, §14): a single 9:16
 * full-bleed frame, cover + centre crop. The invitation is this
 * photo only — the guest's Dear-name, date · venue and two private
 * scans sit over its bottom via the §14 overlay (soft transparent
 * gradient, no solid block under the photo). No photo, or the photo
 * fails to load -> the fallback panel (couple names centred in the
 * upper 55%, date, venue) in the same frame, overlay unchanged.
 * Guest photo/phone never appear here — this is the wedding's photo.
 * Used by the guest card, every Admin thumbnail, and the Admin
 * main-photo preview, so all three show the identical crop.
 */
export default function MainInvitationPhoto({
  wedding,
  variant = "guest",
  overlay,
}: {
  wedding: WeddingLike;
  variant?: "guest" | "thumb" | "preview";
  overlay?: ReactNode;
}) {
  const src = mainInvitationPhoto(wedding);
  // Remember WHICH url failed, so changing the main photo retries.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPhoto = !!src && failedSrc !== src;
  const groom = String(wedding.groom_name || "");
  const bride = String(wedding.bride_name || "");
  const venue = String(wedding.venue || "").trim();

  return (
    <div className={`main-photo-frame main-photo-frame--${variant}`}>
      {showPhoto ? (
        <img
          loading={variant === "guest" ? "eager" : "lazy"}
          decoding="async"
          className="main-photo"
          src={src as string}
          alt={`${bride} and ${groom} invitation photo`}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div className="invite-fallback">
          <div className="invite-fallback-names">
            <h2>{groom} &amp; {bride}</h2>
            <p>{fmtDateSafe(wedding.starts_at)}</p>
            {venue && <p>{venue}</p>}
          </div>
        </div>
      )}
      {overlay && (
        <>
          <div className="invite-overlay-shade" aria-hidden="true" />
          {overlay}
        </>
      )}
    </div>
  );
}
