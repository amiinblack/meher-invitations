"use client";
import { useState } from "react";
import {
  mainInvitationPhoto, fmtDateSafe, type WeddingLike,
} from "@/lib/wedding-shared";

/**
 * The one main invitation photo (spec §13.2–§13.4): a single 9:16
 * full-bleed frame, cover + centre crop, nothing drawn over it.
 * No photo, or the photo fails to load -> the fallback panel (couple
 * names, date, venue on one calm background) in the same frame.
 * Guest photo/phone never appear here — this is the wedding's photo.
 * Used by the guest card, every Admin thumbnail, and the Admin
 * main-photo preview, so all three show the identical crop.
 */
export default function MainInvitationPhoto({
  wedding,
  variant = "guest",
}: {
  wedding: WeddingLike;
  variant?: "guest" | "thumb" | "preview";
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
          <h2>{groom} &amp; {bride}</h2>
          <p>{fmtDateSafe(wedding.starts_at)}</p>
          {venue && <p>{venue}</p>}
        </div>
      )}
    </div>
  );
}
