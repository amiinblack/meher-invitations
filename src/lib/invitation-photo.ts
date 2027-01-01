import { SITE_NAME } from "./brand";

/**
 * Composite invitation photo: design photo with the couple's own exact photo
 * as a second inset photo inside it, plus a bottom strip with the guest's
 * name and their own two private scans (1 Door, 2 Get paid).
 * Guest photo/phone are NEVER drawn into it — name only.
 * Used by the guest invite page and by Admin (Download + WhatsApp share),
 * so every copy is exactly the same invitation.
 */
function safeDateLine(iso: string, opts: Intl.DateTimeFormatOptions): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "Date to be announced";
  return new Date(t).toLocaleString("en-GB", opts);
}

export type InvitationPhotoOpts = {
  designPhotoUrl?: string | null;
  /** The couple's own exact photo, inset inside the invitation photo. */
  couplePhotoUrl?: string | null;
  groomName: string;
  brideName: string;
  startsAt: string;
  venue?: string | null;
  dearName: string;
  doorQr: string;
  payQr: string;
  paymentOpen?: boolean;
  filename?: string;
  /** Called when the couple inset could not be added; photo still completes. */
  onInsetError?: () => void;
};

export const INSET_ERROR_LINE =
  "The couple photo could not be added this time. Your invitation photo and scans are ready — try again for the full photo.";

/** Arch (rounded-top) path for the couple inset, matching the site CSS. */
function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = w / 2, b = 18;
  ctx.beginPath();
  ctx.moveTo(x, y + h - b);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h - b);
  ctx.quadraticCurveTo(x + w, y + h, x + w - b, y + h);
  ctx.lineTo(x + b, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - b);
  ctx.closePath();
}

export async function buildInvitationPhotoBlob(opts: InvitationPhotoOpts): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const W = 900, designH = 1100, stripH = 430;
  canvas.width = W; canvas.height = designH + stripH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not make the invitation photo on this phone. Please try again.");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, canvas.height);

  const loadOnce = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => res(img); img.onerror = rej; img.src = src;
  });
  // Direct load first; if cross-origin/CORS blocks it, retry same-origin
  // through the allowlisted image proxy (own Supabase storage only) so the
  // couple inset is never silently dropped from the WhatsApp photo.
  const loadImg = async (src: string): Promise<HTMLImageElement> => {
    try { return await loadOnce(src); } catch {
      if (/^https:\/\//i.test(src)) {
        return loadOnce(`/api/image-proxy?url=${encodeURIComponent(src)}`);
      }
      throw new Error("image load failed");
    }
  };
  const drawCover = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  };
  // Whole and exact on a white matte: never stretched, faces never cropped.
  const drawContain = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const scale = Math.min(w / img.width, h / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  };

  let designDrawn = false;
  if (opts.designPhotoUrl) {
    try {
      drawCover(await loadImg(opts.designPhotoUrl), 0, 0, W, designH);
      designDrawn = true;
    } catch { /* fall through to card */ }
  }
  if (!designDrawn) {
    ctx.fillStyle = "#0b6b3a"; ctx.font = "bold 54px Georgia"; ctx.textAlign = "center";
    ctx.fillText(`${opts.groomName}`, W / 2, 300);
    ctx.fillText("&", W / 2, 380);
    ctx.fillText(`${opts.brideName}`, W / 2, 460);
    ctx.font = "30px Georgia"; ctx.fillStyle = "#5f7268";
    ctx.fillText(safeDateLine(opts.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W / 2, 530);
    ctx.fillText(opts.venue || "", W / 2, 580);
  }

  // Second photo inside the invitation photo (spec §6.1): the couple's own
  // exact photo, arch inset centred in the design area, bottom edge 28px
  // above the strip — clear of the guest name and both scans. Width 30% of
  // 900 = 270px, 4:5 = 338px, 6px white inner border + 2px emerald outer
  // line. Whole photo on a white matte; never stretched or face-cropped.
  // No couple photo = no inset. Inset failure never blocks the photo.
  if (opts.couplePhotoUrl) {
    try {
      const img = await loadImg(opts.couplePhotoUrl);
      const iw = 270, ih = 338;
      const ix = (W - iw) / 2, iy = designH - ih - 28;
      ctx.save();
      ctx.shadowColor = "rgba(7,51,29,.45)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
      archPath(ctx, ix - 2, iy - 2, iw + 4, ih + 4);
      ctx.fillStyle = "#0b6b3a"; ctx.fill(); // 2px emerald outer line
      ctx.restore();
      archPath(ctx, ix, iy, iw, ih);
      ctx.fillStyle = "#ffffff"; ctx.fill(); // white matte + 6px inner border
      ctx.save();
      archPath(ctx, ix + 6, iy + 6, iw - 12, ih - 12);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ix + 6, iy + 6, iw - 12, ih - 12);
      drawContain(img, ix + 6, iy + 6, iw - 12, ih - 12);
      ctx.restore();
    } catch {
      opts.onInsetError?.();
    }
  }

  // Bottom strip
  ctx.fillStyle = "#07331d"; ctx.fillRect(0, designH, W, stripH);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = "bold 21px Georgia";
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(SITE_NAME.toUpperCase(), W / 2, designH + 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px Georgia";
  ctx.fillText(opts.dearName, W / 2, designH + 78);
  ctx.font = "26px Georgia";
  ctx.fillText(`${safeDateLine(opts.startsAt, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })} · ${opts.venue || ""}`, W / 2, designH + 118);

  const qrSize = 220, y = designH + 140;
  // Both private scans must be on the photo — fail loudly, never download
  // an invitation with a missing scan.
  if (!opts.doorQr || !opts.payQr) {
    throw new Error("Your two private scans are not ready yet. Please wait a moment and try again.");
  }
  try {
    ctx.drawImage(await loadImg(opts.doorQr), W / 2 - qrSize - 40, y, qrSize, qrSize);
    ctx.drawImage(await loadImg(opts.payQr), W / 2 + 40, y, qrSize, qrSize);
  } catch {
    throw new Error("Could not put your two private scans on the photo. Please try again.");
  }
  ctx.font = "bold 26px Georgia";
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
 * Send the invitation photo AND the private link together — no selecting a
 * photo from the phone. On phones that support file sharing this opens the
 * share sheet with the PNG attached and the link as its caption: tap
 * WhatsApp and both go in one message.
 * Fallback (no file share): the photo downloads and WhatsApp opens with the
 * link text ready, so the admin attaches the just-downloaded photo.
 * Returns "shared" | "cancelled" (user closed the sheet — stay quiet) |
 * "fallback" (caller shows the explaining message).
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
