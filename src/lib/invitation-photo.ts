import { fmtDateSafe, invitationDateVenueLine } from "./wedding-shared";

/**
 * Composite invitation photo (spec §14.5): the ONE main invitation
 * photo alone — canvas exactly 900×1600 PNG (9:16) — with the
 * guest's Dear-name, one date · venue line and their own two
 * private scans (1 Door pass, 2 Get paid) over the photo's bottom
 * on the soft transparent gradient. No block under the photo, no
 * eyebrow. Guest photo/phone/code are NEVER drawn into it — name
 * only. Used by the guest invite page and by Admin (Download +
 * WhatsApp), so every copy for a guest is exactly the same file,
 * and the same composition as the on-screen overlay (§14.3).
 */
export type InvitationPhotoOpts = {
  /** The §13.2 main photo (design -> couple -> null), already resolved. */
  mainPhotoUrl?: string | null;
  groomName: string;
  brideName: string;
  startsAt: string;
  venue?: string | null;
  dearName: string;
  doorQr: string;
  payQr: string;
  paymentOpen?: boolean;
  filename?: string;
  /**
   * Called when a main photo exists but could not be loaded/drawn;
   * the file is still made with the fallback panel + both scans.
   * Never called for a wedding with no photo (fallback by design).
   */
  onMainPhotoError?: () => void;
};

export const MAIN_PHOTO_ERROR_LINE =
  "The main photo could not be added this time. Your invitation and scans are ready — try again for the full photo.";

export async function buildInvitationPhotoBlob(opts: InvitationPhotoOpts): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const W = 900, H = 1600;
  canvas.width = W; canvas.height = H; // 900 × 1600, the photo alone
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not make the invitation photo on this phone. Please try again.");
  // Same backing as the on-screen frame (--pale-2), so a transparent
  // PNG main photo looks identical on screen and in the file.
  ctx.fillStyle = "#f2f9f4"; ctx.fillRect(0, 0, W, H);

  // Same families as on screen: Cormorant serif for the Dear-name
  // (next/font variable), system sans for date · venue and labels.
  const serifVar = getComputedStyle(document.body)
    .getPropertyValue("--font-cormorant").trim();
  const SERIF = `${serifVar ? `${serifVar}, ` : ""}"Cormorant Garamond", Georgia, serif`;
  const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
  // Measure/draw with the real loaded serif, not a fallback metric:
  // wait briefly for Cormorant before any text layout (never hang).
  try {
    await Promise.race([
      Promise.allSettled([
        document.fonts.load(`bold 58px ${SERIF}`),
        document.fonts.load(`700 35px ${SANS}`),
      ]),
      new Promise((res) => setTimeout(res, 1500)),
    ]);
  } catch { /* fallback metrics are better than no file */ }

  const loadOnce = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => res(img); img.onerror = rej; img.src = src;
  });
  // Direct load first; if cross-origin/CORS blocks it, retry same-origin
  // through the allowlisted image proxy (own Supabase storage only) so
  // the main photo is never silently dropped from the WhatsApp photo.
  const loadImg = async (src: string): Promise<HTMLImageElement> => {
    try { return await loadOnce(src); } catch {
      if (/^https:\/\//i.test(src)) {
        return loadOnce(`/api/image-proxy?url=${encodeURIComponent(src)}`);
      }
      throw new Error("image load failed");
    }
  };
  // Cover + centre crop: the identical crop the 9:16 frame shows on
  // screen (object-fit: cover, object-position: 50% 50%).
  const drawCover = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  };
  /**
   * Word-wrap into lines that fit maxWidth at the current font.
   * A single unbroken word wider than maxWidth is split across
   * lines by character — text is never dropped, ellipsised, or
   * allowed to overflow the photo.
   */
  const wrapLines = (text: string, maxWidth: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    const place = (word: string) => {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; }
      else line = next;
    };
    for (const word of words) {
      if (ctx.measureText(word).width <= maxWidth) { place(word); continue; }
      if (line) { lines.push(line); line = ""; }
      let chunk = "";
      for (const ch of Array.from(word)) {
        if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
          lines.push(chunk); chunk = ch;
        } else chunk += ch;
      }
      line = chunk; // last chunk can share its line with following words
    }
    if (line) lines.push(line);
    return lines.length ? lines : [text];
  };
  const roundedRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  };

  // The photo edge to edge, 0,0–900,1600. No photo / load failure
  // -> fallback panel in the same rect (§14.6), names centred in
  // the upper 55% so they never meet the overlay.
  let mainDrawn = false;
  if (opts.mainPhotoUrl) {
    try {
      drawCover(await loadImg(opts.mainPhotoUrl), 0, 0, W, H);
      mainDrawn = true;
    } catch {
      opts.onMainPhotoError?.();
    }
  }
  if (!mainDrawn) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#e6f4ec"); // pale emerald
    grad.addColorStop(1, "#ffffff");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    const names = `${opts.groomName} & ${opts.brideName}`;
    const date = fmtDateSafe(opts.startsAt);
    const venue = String(opts.venue || "").trim();
    // Same layout as the screen fallback: names wrap at full size
    // (7.7% of W = 69px) instead of shrinking to one line; the whole
    // block shrinks proportionally only if it would pass the upper
    // 55%, so it never collides with the overlay (§14.6).
    let fbScale = 1;
    const fbLayout = () => {
      const namePx = 69 * fbScale;
      const datePx = 31 * fbScale;
      const venuePx = venue ? 31 * fbScale : 0;
      ctx.font = `bold ${namePx}px ${SERIF}`;
      const nameLines = wrapLines(names, 796);
      ctx.font = `normal ${venuePx}px ${SANS}`;
      const venueLines = venue ? wrapLines(venue, 796) : [];
      const blockH =
        nameLines.length * namePx * 1.15 + 14 +
        datePx * 1.4 + (venue ? venueLines.length * venuePx * 1.4 : 0);
      return { namePx, datePx, venuePx, nameLines, venueLines, blockH };
    };
    let fb = fbLayout();
    while (fb.blockH > H * 0.55 && fbScale > 0.3) {
      fbScale = Math.max(0.3, fbScale * 0.95);
      fb = fbLayout();
    }
    const { namePx, datePx, venuePx, nameLines, venueLines, blockH } = fb;
    let y = Math.max(namePx, (H * 0.55 - blockH) / 2 + namePx * 0.85);
    ctx.fillStyle = "#0b6b3a";
    ctx.font = `bold ${namePx}px ${SERIF}`;
    for (const line of nameLines) { ctx.fillText(line, W / 2, y); y += namePx * 1.15; }
    y += 14;
    ctx.fillStyle = "#5f7268";
    ctx.font = `normal ${datePx}px ${SANS}`;
    ctx.fillText(date, W / 2, y + datePx * 0.35); y += datePx * 1.4;
    ctx.font = `normal ${venuePx}px ${SANS}`;
    for (const line of venueLines) { ctx.fillText(line, W / 2, y + venuePx * 0.35); y += venuePx * 1.4; }
  }

  // §14.2 gradient: transparent at 55% of height (y=880), deepening
  // smoothly to rgba(3,32,20,0.78) at the bottom edge. Baked into
  // the file exactly as on screen; the photo shows through it.
  const shade = ctx.createLinearGradient(0, H * 0.55, 0, H);
  shade.addColorStop(0, "rgba(3, 32, 20, 0)");
  shade.addColorStop(1, "rgba(3, 32, 20, 0.78)");
  ctx.fillStyle = shade; ctx.fillRect(0, H * 0.55, W, H * 0.45);

  // §14.3 overlay at W=900: Dear 57.6px serif bold, date · venue
  // 38.7px, text width 820 (40px side margins), scan cards 240px
  // at x=180/480 with 220px scans, labels 35.1px, bottom padding
  // 36px. Long text wraps to ≤2 lines each and grows upward; only
  // past the 36%-of-height cap (576px) do Dear/date shrink
  // proportionally (§14.7 floors Dear 42 / date 30; text is never
  // dropped or clipped, so an extreme cap-length name shrinks a
  // little further rather than losing a line).
  const dateVenue = invitationDateVenueLine(opts.startsAt, opts.venue);
  const labelPx = 35.1, cardSize = 240, scanSize = 220;
  const bottomPad = 36, cardLabelGap = 9.9, scansGap = 19.8, dearDateGap = 8.1;
  let textScale = 1;
  const overlayLayout = () => {
    const dearPx = 57.6 * textScale;
    const dvPx = 38.7 * textScale;
    ctx.font = `bold ${dearPx}px ${SERIF}`;
    const dearLines = wrapLines(opts.dearName, 820);
    ctx.font = `normal ${dvPx}px ${SANS}`;
    const dvLines = wrapLines(dateVenue, 820);
    const dearH = dearLines.length * dearPx * 1.18;
    const dvH = dvLines.length * dvPx * 1.25;
    const height =
      dearH + dearDateGap + dvH + scansGap + cardSize +
      cardLabelGap + labelPx * 1.2 + bottomPad;
    return { dearPx, dvPx, dearLines, dvLines, dearH, dvH, height };
  };
  let layout = overlayLayout();
  while (
    (layout.height > H * 0.36 || layout.dearLines.length > 2 || layout.dvLines.length > 2) &&
    textScale > 0.35
  ) {
    textScale = Math.max(0.35, textScale * 0.97);
    layout = overlayLayout();
  }
  const { dearPx, dvPx, dearLines, dvLines, dearH, height } = layout;
  const top = H - height;
  const cardY = top + dearH + dearDateGap + layout.dvH + scansGap;

  // Both private scans must be on the photo — fail loudly, never
  // download/share an invitation with a missing or wrong scan.
  if (!opts.doorQr || !opts.payQr) {
    throw new Error("Your two private scans are not ready yet. Please wait a moment and try again.");
  }
  let doorImg: HTMLImageElement, payImg: HTMLImageElement;
  try {
    doorImg = await loadImg(opts.doorQr);
    payImg = await loadImg(opts.payQr);
  } catch {
    throw new Error("Could not put your two private scans on the photo. Please try again.");
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  // Soft shadow identical to screen: 0 1px 8px rgba(0,0,0,.55)
  // plus a tight 0 0 2px rgba(0,0,0,.45) underlay pass.
  const drawShadowText = (text: string, x: number, y: number) => {
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 2; ctx.shadowOffsetY = 0;
    ctx.fillText(text, x, y);
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 8; ctx.shadowOffsetY = 1;
    ctx.fillText(text, x, y);
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  };
  ctx.font = `bold ${dearPx}px ${SERIF}`;
  dearLines.forEach((line, i) =>
    drawShadowText(line, W / 2, top + dearPx * 0.85 + i * dearPx * 1.18));
  ctx.font = `normal ${dvPx}px ${SANS}`;
  dvLines.forEach((line, i) =>
    drawShadowText(line, W / 2, top + dearH + dearDateGap + dvPx * 0.85 + i * dvPx * 1.25));

  // White rounded scan cards: the QRs are generated with the
  // standard 4-module margin, and the card padding keeps that
  // white quiet zone white against any photo, even after WhatsApp
  // compression. The radius never clips a QR module.
  for (const [img, cardX] of [[doorImg, 180], [payImg, 480]] as const) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#ffffff";
    roundedRect(cardX, cardY, cardSize, cardSize, 16);
    ctx.fill();
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.drawImage(img, cardX + (cardSize - scanSize) / 2, cardY + (cardSize - scanSize) / 2, scanSize, scanSize);
  }
  ctx.font = `bold ${labelPx}px ${SANS}`;
  ctx.fillStyle = "#ffffff";
  const labelY = cardY + cardSize + cardLabelGap + labelPx * 0.85;
  drawShadowText("1 · Door pass", 300, labelY);
  drawShadowText(opts.paymentOpen ? "2 · Get paid" : "2 · Get paid · Secure", 600, labelY);

  const blob = await new Promise<Blob | null>((res) => {
    try { canvas.toBlob(res, "image/png"); } catch { res(null); }
  });
  if (!blob) throw new Error("Could not make the invitation photo on this phone. Please try again.");
  return blob;
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.download = filename;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadInvitationPhoto(opts: InvitationPhotoOpts) {
  const blob = await buildInvitationPhotoBlob(opts);
  saveBlob(blob, opts.filename || "meher-invitation.png");
}

/**
 * Send the invitation photo AND the private link together — no
 * selecting a photo from the phone. On phones that support file
 * sharing this opens the share sheet with the PNG attached and the
 * link as its caption: tap WhatsApp and both go in one message.
 * Fallback (no file share): the photo downloads and WhatsApp opens
 * with the link text ready, so the admin attaches the just-downloaded
 * photo.
 * Returns "shared" | "cancelled" (user closed the sheet — stay quiet)
 * | "fallback" (caller shows the explaining message).
 */
export async function shareInvitationPhoto(opts: InvitationPhotoOpts & {
  text: string;
  title: string;
  whatsappUrl: string;
}): Promise<"shared" | "cancelled" | "fallback"> {
  const blob = await buildInvitationPhotoBlob(opts);
  const filename = opts.filename || "meher-invitation.png";
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as any;
  if (typeof nav.share === "function" && typeof nav.canShare === "function") {
    let canFiles = false;
    try { canFiles = nav.canShare({ files: [file] }); } catch { canFiles = false; }
    if (canFiles) {
      try {
        await nav.share({ files: [file], text: opts.text, title: opts.title });
        return "shared";
      } catch (e: any) {
        if (e?.name === "AbortError") return "cancelled";
        // Any other share failure falls through to download + WhatsApp.
      }
    }
  }
  saveBlob(blob, filename);
  window.open(opts.whatsappUrl, "_blank", "noopener,noreferrer");
  return "fallback";
}
