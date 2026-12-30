/**
 * Client-side fetch helpers. An HTTP failure must NEVER look like
 * success: a 500 HTML page, an empty 200, or malformed JSON becomes an
 * honest error, so no screen can show "marked Paid", "Order received"
 * or "No one is waiting" when nothing was actually saved/loaded.
 */

export type JsonResult = {
  ok: boolean;
  status: number;
  data: any;
  error: string;
};

const NETWORK_ERROR = "Network error — check your connection and try again.";

/** Read a response as JSON, treating !r.ok / non-JSON as an error. */
export async function readJson(r: Response, fallbackError?: string): Promise<JsonResult> {
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const error =
      (data && typeof data.error === "string" && data.error) ||
      fallbackError ||
      `Request failed (${r.status}). Please try again.`;
    return { ok: false, status: r.status, data: data ?? {}, error };
  }
  if (!data || typeof data !== "object") {
    return {
      ok: false,
      status: r.status,
      data: {},
      error: fallbackError || "The server sent an unclear answer. Please try again.",
    };
  }
  if (typeof data.error === "string" && data.error) {
    return { ok: false, status: r.status, data, error: data.error };
  }
  return { ok: true, status: r.status, data, error: "" };
}

/** fetch + readJson. Network failure is an error result, never a throw. */
export async function fetchJson(
  url: string,
  init?: RequestInit,
  fallbackError?: string
): Promise<JsonResult> {
  try {
    const r = await fetch(url, init);
    return await readJson(r, fallbackError);
  } catch {
    return { ok: false, status: 0, data: {}, error: NETWORK_ERROR };
  }
}
