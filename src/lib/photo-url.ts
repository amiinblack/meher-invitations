/**
 * Photo URL validation (server-side). A stored photo reference may only
 * point at this project's own Supabase storage buckets, or at a local
 * /designs/ file shipped with the site. Arbitrary external URLs are
 * rejected so a guest/order can never store a tracking pixel, another
 * site's image, or a script-bearing URL as their photo.
 */

import { currentDesignPath } from "./wedding-seed";

export const PHOTO_BUCKETS = ["design-photos", "couple-photos", "guest-photos"] as const;
export type PhotoBucket = (typeof PHOTO_BUCKETS)[number];

export function supabaseHost(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  try {
    return new URL(raw).host;
  } catch {
    return "";
  }
}

const LOCAL_DESIGN = /^\/designs\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|jpe?g|png)$/i;

/** Local /designs/<file> shipped with the site (house design photos). */
export function isLocalDesignPath(value: unknown): boolean {
  return LOCAL_DESIGN.test(String(value ?? "").trim());
}

/**
 * Object path inside `bucket` when `value` is a public URL of that exact
 * bucket on this project's Supabase host; otherwise null.
 * e.g. https://<project>.supabase.co/storage/v1/object/public/guest-photos/<path>
 */
export function storageObjectPath(value: unknown, bucket: PhotoBucket): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = supabaseHost();
  if (!host || url.protocol !== "https:" || url.host !== host) return null;
  if (url.username || url.password) return null;
  const prefix = `/storage/v1/object/public/${bucket}/`;
  if (!url.pathname.startsWith(prefix)) return null;
  const path = url.pathname.slice(prefix.length);
  if (!path || path.includes("..") || path.startsWith("/")) return null;
  try {
    return decodeURIComponent(path);
  } catch {
    return null;
  }
}

export type PhotoUrlCheck =
  | { ok: true; value: string | null }
  | { ok: false; error: string };

/**
 * Validate an optional photo field. Empty/missing is allowed (null).
 * Allowed: a local /designs/ path (when `allowLocalDesign`) or a public
 * URL of one of `buckets` on our own Supabase host. Everything else —
 * external hosts, other buckets, javascript:/data: URLs — is refused.
 */
export function checkPhotoUrl(
  value: unknown,
  buckets: readonly PhotoBucket[],
  opts: { allowLocalDesign?: boolean; label?: string } = {}
): PhotoUrlCheck {
  if (value === null || value === undefined || String(value).trim() === "") {
    return { ok: true, value: null };
  }
  const raw = String(value).trim();
  if (opts.allowLocalDesign && isLocalDesignPath(raw)) return { ok: true, value: currentDesignPath(raw) };
  for (const bucket of buckets) {
    if (storageObjectPath(raw, bucket)) return { ok: true, value: raw };
  }
  return {
    ok: false,
    error: `${opts.label || "Photo"} must be a photo uploaded here. Please upload the photo again.`,
  };
}
