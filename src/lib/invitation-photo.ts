/**
 * Composite invitation photo: design photo + bottom strip with the guest's
 * name and their own two private scans (1 Door, 2 Get paid).
 * Guest photo/phone are NEVER drawn into it — name only.
 * Used by the guest invite page and by Admin's per-guest Download photo,
 * so both produce exactly the same invitation.
 */
function safeDateLine(iso: string, opts: Intl.DateTimeFormatOptions): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "Date to be announced";
  return new Date(t).toLocaleString("en-GB", opts);
}

export async function downloadInvitationPhoto(opts: {
  designPhotoUrl?: string | null;
  groomName: string;
  brideName: string;
  startsAt: string;
  venue?: string | null;
  dearName: string;
  doorQr: string;
  payQr: string;
  paymentOpen?: boolean;
  filename?: string;
}) {
  const canvas = document.createElement("canvas");
  const W = 900, designH = 1100, stripH = 430;
  canvas.width = W; canvas.height = designH + stripH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not make the invitation photo on this phone. Please try again.");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, canvas.height);

  const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => res(img); img.onerror = rej; img.src = src;
  });

  if (opts.designPhotoUrl) {
    try {
      const img = await loadImg(opts.designPhotoUrl);
      const scale = Math.max(W / img.width, designH / img.height);
      const w = img.width * scale, h = img.height * scale;
      ctx.drawImage(img, (W - w) / 2, (designH - h) / 2, w, h);
    } catch { /* fall through to card */ }
  } else {
    ctx.fillStyle = "#0b6b3a"; ctx.font = "bold 54px Georgia"; ctx.textAlign = "center";
    ctx.fillText(`${opts.groomName}`, W / 2, 420);
    ctx.fillText("&", W / 2, 500);
    ctx.fillText(`${opts.brideName}`, W / 2, 580);
    ctx.font = "30px Georgia"; ctx.fillStyle = "#5f7268";
    ctx.fillText(safeDateLine(opts.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W / 2, 660);
    ctx.fillText(opts.venue || "", W / 2, 710);
  }

  // Bottom strip
  ctx.fillStyle = "#07331d"; ctx.fillRect(0, designH, W, stripH);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = "bold 40px Georgia";
  ctx.fillText(opts.dearName, W / 2, designH + 64);
  ctx.font = "26px Georgia";
  ctx.fillText(`${safeDateLine(opts.startsAt, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })} · ${opts.venue || ""}`, W / 2, designH + 108);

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

  let href: string;
  try {
    href = canvas.toDataURL("image/png");
  } catch {
    throw new Error("Could not make the invitation photo on this phone. Please try again.");
  }
  const a = document.createElement("a");
  a.download = opts.filename || "meher-invitation.png";
  a.href = href;
  a.click();
}
