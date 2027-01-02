import { SITE_NAME } from "./brand";
import { fmtDateSafe, invitationDateVenueLine } from "./wedding-shared";

/**
 * Composite invitation photo (spec §13.6): the ONE main invitation
 * photo (900×1600, 9:16, cover + centre crop, nothing drawn over it)
 * plus a 900×430 bottom strip with the guest's Dear-name, one small
 * date · venue line, and their own two private scans (1 Door pass,
 * 2 Get paid). Canvas is exactly 900×2030 PNG.
 * Guest photo/phone/code are NEVER drawn into it — name only.
 * Used by the guest invite page and by Admin (Download + WhatsApp),
 * so every copy for a guest is exactly the same file.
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
  const W = 900, mainH = 1600, stripH = 430;
  canvas.width = W; canvas.height = mainH + stripH; // 900 × 2030
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not make the invitation photo on this phone. Please try again.");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, canvas.height);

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
  /** Shrink font until text fits maxWidth (floor minPx); never ellipsis. */
  const fitFont = (text: string, weight: string, startPx: number, minPx: number, maxWidth: number) => {
    let px = startPx;
    ctx.font = `${weight} ${px}px Georgia`;
    while (px > minPx && ctx.measureText(text).width > maxWidth) {
      px -= 2;
      ctx.font = `${weight} ${px}px Georgia`;
    }
    return px;
  };
  /**
   * Word-wrap into lines that fit maxWidth at the current font.
   * A single unbroken word wider than maxWidth is split across
   * lines by character — text is never dropped, ellipsised, or
   * allowed to overflow the strip.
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

  // Main area 0,0–900,1600: the one photo edge to edge, nothing over
  // it. No photo / load failure -> fallback panel in the same rect.
  let mainDrawn = false;
  if (opts.mainPhotoUrl) {
    try {
      drawCover(await loadImg(opts.mainPhotoUrl), 0, 0, W, mainH);
      mainDrawn = true;
    } catch {
      opts.onMainPhotoError?.();
    }
  }
  if (!mainDrawn) {
    const grad = ctx.createLinearGradient(0, 0, 0, mainH);
    grad.addColorStop(0, "#e6f4ec"); // pale emerald
    grad.addColorStop(1, "#ffffff");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, mainH);
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b6b3a";
    const names = `${opts.groomName} & ${opts.brideName}`;
    fitFont(names, "bold", 72, 26, 820);
    const nameLines = wrapLines(names, 820);
    let y = mainH / 2 - (nameLines.length - 1) * 44 - 70;
    for (const line of nameLines) { ctx.fillText(line, W / 2, y); y += 88; }
    ctx.fillStyle = "#5f7268";
    const date = fmtDateSafe(opts.startsAt);
    fitFont(date, "normal", 34, 24, 820);
    ctx.fillText(date, W / 2, y + 24);
    const venue = String(opts.venue || "").trim();
    if (venue) {
      fitFont(venue, "normal", 34, 24, 820);
      const venueLines = wrapLines(venue, 820);
      let vy = y + 84;
      for (const line of venueLines) { ctx.fillText(line, W / 2, vy); vy += 44; }
    }
  }

  // Bottom strip (y 1600–2030, deep emerald), layout as before.
  ctx.fillStyle = "#07331d"; ctx.fillRect(0, mainH, W, stripH);
  ctx.textAlign = "center";
  ctx.font = "bold 21px Georgia";
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(SITE_NAME.toUpperCase(), W / 2, mainH + 34);
  ctx.fillStyle = "#ffffff";
  // Dear-name + date/venue: shrink-to-fit within 820px first (Dear
  // bold 40→26, date/venue 26→20), then wrap — ALL lines, never a
  // silent slice/ellipsis/clip. If the wrapped block is too tall
  // for the strip text area (below the site name, above the scans
  // at +140), shrink both fonts further, proportionally, until the
  // whole block fits with a gap above the scans. Server caps
  // (120-char name, 200-char venue) fit well above the 10/8px floor.
  let dearPx = fitFont(opts.dearName, "bold", 40, 26, 820);
  const dateVenue = invitationDateVenueLine(opts.startsAt, opts.venue);
  let dvPx = fitFont(dateVenue, "normal", 26, 20, 820);
  const stripLayout = () => {
    ctx.font = `bold ${dearPx}px Georgia`;
    const dearLines = wrapLines(opts.dearName, 820);
    ctx.font = `normal ${dvPx}px Georgia`;
    const dvLines = wrapLines(dateVenue, 820);
    const dearLH = Math.ceil(dearPx * 1.15);
    const dvLH = Math.ceil(dvPx * 1.15);
    const gap = Math.max(4, Math.round(dvPx * 0.35));
    const height = dearLines.length * dearLH + gap + dvLines.length * dvLH;
    return { dearLines, dvLines, dearLH, dvLH, gap, height };
  };
  let layout = stripLayout();
  while (layout.height > 92 && (dearPx > 10 || dvPx > 8)) {
    if (dearPx > 10 && (dvPx <= 8 || dearPx / 40 >= dvPx / 26)) dearPx -= 2;
    else dvPx -= 2;
    layout = stripLayout();
  }
  const { dearLines, dvLines, dearLH, dvLH, gap, height } = layout;
  // Normal single-line case keeps today's exact baselines (78 / 118,
  // scans at +140). Wrapped blocks centre in the +40…+136 text area.
  // ctx.font is set explicitly before EACH block: measuring the
  // date/venue must never overwrite the Dear-name's bold font.
  const single = dearLines.length === 1 && dvLines.length === 1;
  const blockTop = mainH + 40 + Math.max(0, (96 - height) / 2);
  ctx.font = `bold ${dearPx}px Georgia`;
  let dearY = single ? mainH + 78 : blockTop + dearPx * 0.85;
  for (const line of dearLines) { ctx.fillText(line, W / 2, dearY); dearY += dearLH; }
  ctx.font = `normal ${dvPx}px Georgia`;
  let dvY = single ? mainH + 118
    : blockTop + dearLines.length * dearLH + gap + dvPx * 0.85;
  for (const line of dvLines) { ctx.fillText(line, W / 2, dvY); dvY += dvLH; }

  const qrSize = 220, y = mainH + 140;
  // Both private scans must be on the photo — fail loudly, never
  // download/share an invitation with a missing or wrong scan.
  if (!opts.doorQr || !opts.payQr) {
    throw new Error("Your two private scans are not ready yet. Please wait a moment and try again.");
  }
  try {
    const doorImg = await loadImg(opts.doorQr);
    const payImg = await loadImg(opts.payQr);
    // 220×220 white quiet zone per scan: the QRs are generated with
    // the standard 4-module margin (invite page + Admin), and the
    // white backing guarantees that quiet zone stays white against
    // the emerald strip even after WhatsApp compression.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(W / 2 - qrSize - 40, y, qrSize, qrSize);
    ctx.fillRect(W / 2 + 40, y, qrSize, qrSize);
    ctx.drawImage(doorImg, W / 2 - qrSize - 40, y, qrSize, qrSize);
    ctx.drawImage(payImg, W / 2 + 40, y, qrSize, qrSize);
  } catch {
    throw new Error("Could not put your two private scans on the photo. Please try again.");
  }
  ctx.font = "bold 26px Georgia";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("1 · Door pass", W / 2 - qrSize / 2 - 40, y + qrSize + 40);
  ctx.fillText(opts.paymentOpen ? "2 · Get paid" : "2 · Get paid · Secure", W / 2 + qrSize / 2 + 40, y + qrSize + 40);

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
