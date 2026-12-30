"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { browserClient } from "@/lib/supabase";
import { downloadInvitationPhoto, shareInvitationPhoto, INSET_ERROR_LINE } from "@/lib/invitation-photo";
import { PERMANENT_WEDDINGS, dedupeWeddings, weddingPhoto, couplePhoto, fmtDateSafe, safeTime, houseKey, mogadishuInputValue, mogadishuInputToIso } from "@/lib/wedding-shared";
import { fetchJson, readJson } from "@/lib/http";
import { ModalShell } from "@/components/Modal";


const PERMANENT: any[] = PERMANENT_WEDDINGS.map((w) => ({
  ...w,
  id: `perm-${w.id}`,
  permanent: true,
  amount_per_person_cents: 2000,
  number_of_people: 100,
  guest_limit: 100,
  edit_lock_at: null,
  money_hidden: true,
  payment_open: false,
}));

function fmtDT(iso: any) {
  if (!iso || safeTime(iso) === null) return "Not set";
  return fmtDateSafe(iso);
}
/** datetime-local values are Mogadishu wall-clock time (UTC+3). */
function isoOrNull(v: any) {
  return mogadishuInputToIso(v);
}
function money(cents: any) { return `$${((Number(cents) || 0) / 100).toLocaleString()}`; }

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [detail, setDetail] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [newWedding, setNewWedding] = useState<any>({ amount: "20", people: "100" });
  const [guestForm, setGuestForm] = useState<any>({ count: "1" });
  const [doorCode, setDoorCode] = useState("");
  const [doorResult, setDoorResult] = useState("");
  const [newInvites, setNewInvites] = useState<any[]>([]);
  const [weddingsLoaded, setWeddingsLoaded] = useState(false);
  const [viewed, setViewed] = useState<any>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [payMsg, setPayMsg] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [editForm, setEditForm] = useState<any>(null);
  // Each guest's own private two scans, generated from their unique token —
  // the same URLs the guest invite page encodes.
  const [qrMap, setQrMap] = useState<Record<string, { door: string; pay: string }>>({});
  const [enlargedQr, setEnlargedQr] = useState<any>(null);
  const [sharingId, setSharingId] = useState<string>("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [makingGuests, setMakingGuests] = useState(false);
  const [makeError, setMakeError] = useState("");
  const [makeSuccess, setMakeSuccess] = useState("");
  const selectedRef = useRef("");
  const detailSeq = useRef(0);
  const countsVersion = useRef(0);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});
  // Busy guard for every action button: no double-tap, honest busy label.
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const busyRef = useRef<Set<string>>(new Set());
  const switcherRef = useRef<HTMLDivElement>(null);
  async function withBusy<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
    if (busyRef.current.has(key)) return undefined;
    busyRef.current.add(key);
    setBusy((b) => ({ ...b, [key]: true }));
    try { return await fn(); }
    finally {
      busyRef.current.delete(key);
      setBusy((b) => ({ ...b, [key]: false }));
    }
  }

  // Spec §7.1: Admin remembers the selected wedding across refresh/reopen,
  // exactly like Door/Payments already do. Without this, refresh silently
  // reset to the earliest-dated wedding and its (possibly zero) list.
  const selectWedding = useCallback((id: string) => {
    detailSeq.current++; // any in-flight detail for the old wedding is stale now
    selectedRef.current = id;
    setSelected(id);
    setDetail(null); // previous wedding's rows never linger (§7.4)
    setDetailError("");
    setDetailLoading(!!id);
    setNewInvites([]);
    setSearch(""); setFilter("all"); // a stale search/filter must never hide this wedding's list
    setMakeError(""); setMakeSuccess("");
    try {
      if (id) window.localStorage.setItem("admin-wedding-id", id);
      else window.localStorage.removeItem("admin-wedding-id");
    } catch { /* storage unavailable — selection still works this visit */ }
  }, []);

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${session?.access_token || ""}`,
  }), [session]);

  const [authError, setAuthError] = useState("");
  useEffect(() => {
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); return; }
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setAuthError("Could not check sign-in. Please refresh and try again."));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadWeddings = useCallback(async () => {
    try {
      const res = await fetchJson("/api/weddings", undefined, "Could not load weddings. Please refresh.");
      const d = res.data;
      if (!res.ok || !Array.isArray(d.weddings)) {
        // Keep whatever list is already on screen — a failed reload
        // must never blank Admin or look like "no weddings".
        setMsg(`Could not load weddings: ${res.error || "please refresh."}`);
        setWeddingsLoaded(true);
        return;
      }
      const list = dedupeWeddings(d.weddings);
      setWeddings(list);
      setCounts((prev) => {
        const next = { ...prev };
        for (const x of list) { const id = String(x.id); if (next[id] == null && x.invitation_count != null) next[id] = Number(x.invitation_count) || 0; }
        return next;
      });
      setWeddingsLoaded(true);
      // Choose the wedding BEFORE the slow counts fetch, and never overwrite
      // a selection Admin already made (the old code set list[0] after the
      // counts await, clobbering a manual switch — §7 root cause).
      if (!selectedRef.current && list.length) {
        let saved = "";
        try { saved = window.localStorage.getItem("admin-wedding-id") || ""; } catch { /* ignore */ }
        const savedRow = list.find((x: any) => String(x.id) === saved)
          || list.find((x: any) => Array.isArray(x.duplicate_ids) && x.duplicate_ids.map(String).includes(saved));
        if (savedRow) {
          selectWedding(String(savedRow.id));
          setViewed(savedRow);
        } else {
          selectWedding(String(list[0].id));
          setViewed(list[0]);
          if (saved) setMsg(`That wedding is no longer here, so we opened ${list[0].groom_name} & ${list[0].bride_name} instead.`);
        }
      }
      if (session) {
        const versionAtStart = countsVersion.current;
        const entries = await Promise.all(list.map(async (x: any) => {
          try {
            const rr = await fetchJson(`/api/admin/weddings/${x.id}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
            if (!rr.ok || !Array.isArray(rr.data.guests)) return null;
            return [x.id, rr.data.guests.length] as const;
          } catch { return null; }
        }));
        // A slow counts fetch must never overwrite newer make/delete counts.
        if (countsVersion.current === versionAtStart) {
          setCounts((prev) => ({ ...prev, ...Object.fromEntries(entries.filter(Boolean) as any) }));
        }
      }
    } catch {
      setMsg("Could not load weddings — check your connection and refresh.");
      setWeddingsLoaded(true);
    }
  }, [session, selectWedding]);

  const loadDetail = useCallback(async () => {
    if (!selected || !session) return;
    const forId = selected;
    const seq = ++detailSeq.current;
    setDetailLoading(true);
    try {
      const res = await fetchJson(`/api/admin/weddings/${forId}`, { headers: authHeaders() });
      const d = res.data;
      // A slow answer for a wedding Admin already switched away from must
      // never overwrite the current wedding's list (§7.4).
      if (seq !== detailSeq.current || selectedRef.current !== forId) return;
      if (!res.ok || !d.wedding || !Array.isArray(d.guests)) {
        // Keep the list already on screen for this wedding; only the
        // error is new. Never render a failure as "no invitations".
        const row = weddings.find((x: any) => String(x.id) === forId);
        const line = row
          ? `We could not load the invitations for ${row.groom_name} & ${row.bride_name}.`
          : "We could not load the invitations for this wedding.";
        setDetailError(line);
        setMsg(`${line} The list on screen may be out of date — please refresh.`);
      } else {
        setDetail(d); setEditForm(null); setDetailError("");
        countsVersion.current++;
        setCounts((prev) => ({ ...prev, [forId]: (d.guests || []).length }));
      }
    } catch {
      if (seq !== detailSeq.current || selectedRef.current !== forId) return;
      const row = weddings.find((x: any) => String(x.id) === forId);
      setDetailError(row
        ? `We could not load the invitations for ${row.groom_name} & ${row.bride_name}.`
        : "We could not load the invitations for this wedding.");
    } finally {
      if (seq === detailSeq.current) setDetailLoading(false);
    }
  }, [selected, session, authHeaders, weddings]);

  const loadOrders = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetchJson("/api/orders", { headers: authHeaders() });
      if (!res.ok || !Array.isArray(res.data.orders)) {
        setMsg(`Could not load orders: ${res.error || "please try again."}`);
      } else setOrders(res.data.orders);
    } catch {
      setMsg("Could not load orders — check your connection and try again.");
    } finally {
      setOrdersLoaded(true);
    }
  }, [session, authHeaders]);

  useEffect(() => { if (session) { loadWeddings(); loadOrders(); } }, [session]); // eslint-disable-line
  useEffect(() => {
    if (!selected) return;
    switcherRef.current
      ?.querySelector(`[data-wedding-id="${CSS.escape(selected)}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [selected, weddingsLoaded]);
  useEffect(() => { loadDetail(); }, [loadDetail]);
  useEffect(() => {
    if (detail && window.location.hash) {
      document.querySelector(window.location.hash)?.scrollIntoView({ behavior: "smooth" });
    }
  }, [detail?.wedding?.id]); // eslint-disable-line

  // Generate each guest's private Door + Get paid scans from their own token.
  useEffect(() => {
    const guests: any[] = detail?.guests || [];
    const missing = guests.filter((g) => g.token && !qrMap[g.token]);
    if (!missing.length) return;
    let cancelled = false;
    (async () => {
      const entries: Record<string, { door: string; pay: string }> = {};
      for (const g of missing) {
        const url = `${window.location.origin}/invite/${g.token}`;
        try {
          entries[g.token] = {
            door: await QRCode.toDataURL(url, { width: 320, margin: 1 }),
            pay: await QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 }),
          };
        } catch { /* row shows a placeholder until scans are ready */ }
      }
      if (!cancelled && Object.keys(entries).length) {
        setQrMap((prev) => ({ ...prev, ...entries }));
      }
    })();
    return () => { cancelled = true; };
  }, [detail?.guests]); // eslint-disable-line

  async function signIn() {
    await withBusy("signin", async () => {
      const supabase = browserClient();
      if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); return; }
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/admin` },
        });
        if (error) setAuthError("Could not open Google sign-in. Please try again.");
      } catch {
        setAuthError("Could not open Google sign-in. Please try again.");
      }
    });
  }

  async function signOut() {
    if (busyRef.current.has("signout")) return;
    busyRef.current.add("signout"); setBusy((b) => ({ ...b, signout: true }));
    const supabase = browserClient();
    try { await supabase?.auth.signOut(); } catch { /* still leave cleanly */ }
    setSession(null);
    setWeddings([]); setOrders([]); selectedRef.current=""; setSelected(""); setDetail(null);
    window.location.href = "/";
  }

  /**
   * Every admin action goes through here: an HTTP failure, empty 200
   * or non-JSON answer comes back as { error } — never as success —
   * so "marked Paid" / "deleted" / "saved" only show when the server
   * really did it.
   */
  async function api(url: string, method: string, body?: any) {
    const res = await fetchJson(url, {
      method,
      headers: authHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      setMsg(res.error);
      return { ...res.data, error: res.error };
    }
    return res.data;
  }

  async function setMoney(body: any, successText: string) {
    await withBusy("money", async () => {
      setPayMsg("Saving…");
      const d = await api(`/api/weddings/${selected}`, "PATCH", body);
      if (d.error || !d.wedding) { setPayMsg(`Not saved: ${d.error || "please try again."}`); return; }
      await loadDetail();
      setPayMsg(successText);
      setMsg(successText);
    });
  }

  async function createWedding(e: any) {
    e.preventDefault();
    await withBusy("create-wedding", async () => {
    const d = await api("/api/weddings", "POST", {
      ...newWedding,
      starts_at: isoOrNull(newWedding.starts_at),
      amount_per_person_cents: Math.round((Number(newWedding.amount) || 0) * 100),
      number_of_people: Number(newWedding.people) || 0,
      guest_limit: Number(newWedding.guest_limit) || 0,
      design_style: newWedding.design_style || undefined,
      design_photo_url: newWedding.design_photo_url || undefined,
      route_explanation: newWedding.route_explanation || undefined,
    });
    if (d.wedding) { setMsg("Wedding created — now add invitations below."); selectWedding(String(d.wedding.id)); setViewed(d.wedding); setFormOpen(false); loadWeddings(); }
    else if (!d.error) setMsg("Wedding was not created. Please check the form and try again.");
    });
  }

  async function upload(bucket: string, file: File, field: string) {
    await withBusy(`upload-${field}`, async () => {
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("bucket", bucket);
      const res = await fetchJson("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token || ""}` },
        body: fd,
      }, "Upload failed — please try again.");
      const d = res.data;
      if (res.ok && d.url) {
        const saved = await api(`/api/weddings/${selected}`, "PATCH", { [field]: d.url });
        if (saved.error || saved.wedding?.[field] !== d.url) {
          // Uploaded is not attached: never claim success on a failed save.
          setMsg(field === "couple_photo_url"
            ? "Photo uploaded but NOT attached — saving failed. Please attach it again."
            : "Photo uploaded but NOT saved. Please try again.");
          return;
        }
        setMsg(field === "couple_photo_url" ? "Groom & bride photo attached — it now appears inside every invitation photo for this wedding." : "Photo saved.");
        loadDetail(); loadWeddings();
      } else setMsg(res.error || "Upload failed — please try again.");
    } catch {
      setMsg("Upload failed — check your connection and try again.");
    }
    });
  }

  async function makeGuests(e: any) {
    e.preventDefault();
    if (makingGuests || !selected) return;
    const requested = Math.min(200, Math.max(1, Math.round(Number(guestForm.count) || 1)));
    const forId = selected;
    const row = weddings.find((x: any) => String(x.id) === forId);
    const couple = row ? `${row.groom_name} & ${row.bride_name}` : "this wedding";
    setMakingGuests(true); setMakeError(""); setMakeSuccess("");
    try {
      const d = await api(`/api/admin/weddings/${forId}/guests`, "POST", {
        name: guestForm.name, phone: guestForm.phone, count: requested,
      });
      const saved = Array.isArray(d.guests) ? d.guests : null;
      if (!saved || saved.length === 0) {
        setMsg("");
        // Honest failure (§7.3): form keeps typed values for one-tap retry.
        if (d.limit != null) {
          setMakeError(`This wedding's guest limit is ${d.limit} and ${d.existing ?? 0} invitations are already made, so these were not added. Raise the limit below if you need more.`);
        } else {
          setMakeError("These invitations were not saved. Check your connection and tap Make invitations again.");
        }
        return;
      }
      // Success only after the server confirms rows saved (§7.2).
      if (selectedRef.current === forId) setNewInvites(saved);
      setSearch(""); setFilter("all"); // new rows must be visible in the list, never filtered out
      countsVersion.current++;
      setCounts((prev) => ({ ...prev, [forId]: (prev[forId] ?? allGuests.length) + saved.length }));
      if (saved.length < requested) {
        setMakeError(`${saved.length} of ${requested} invitations were saved. ${requested - saved.length} were not — tap Make invitations again for the rest.`);
      } else {
        const line = `${saved.length} invitation${saved.length === 1 ? "" : "s"} made for ${couple}. They are saved — refresh and they will still be here.`;
        setMakeSuccess(line); setMsg(line);
      }
      await loadDetail();
      // Bring the list to Admin instead of leaving it screens below the fold.
      if (selectedRef.current === forId) {
        setTimeout(() => document.getElementById("invitations-made")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      }
    } finally {
      setMakingGuests(false);
    }
  }

  async function door(checkin: boolean) {
    await withBusy(checkin ? "door-checkin" : "door-check", async () => {
      if (busyRef.current.has(checkin ? "door-check" : "door-checkin")) return;
      const d = await api("/api/door", "POST", { wedding_id: selected, code: doorCode.trim(), checkin });
      setDoorResult(d.error || (d.guest ? `${d.guest.name} — party of ${d.guest.party_size}${d.guest.checked_in_at ? " · checked in" : ""}` : "Invitation not found. Check the code and try again."));
      if (!d.error) loadDetail();
    });
  }

  async function downloadCsv(type: string) {
    await withBusy(`csv-${type}`, async () => {
    try {
      const r = await fetch(`/api/admin/weddings/${selected}/export?type=${type}`, { headers: authHeaders() });
      if (!r.ok) { const res = await readJson(r, "CSV download failed — please try again."); setMsg(res.error); return; }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${type}.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setMsg("CSV download failed — check your connection and try again.");
    }
    });
  }

  if (!session) {
    return (
      <main className="wrap center">
        <section className="page-head"><p className="eyebrow">Admin</p><h1>Admin <em>sign in</em></h1>
        <p className="muted">Sign in with Google. Only approved admin emails can manage weddings.</p>
        {authError && <p className="error" role="alert">{authError}</p>}
        <p><button className="btn" onClick={signIn} disabled={busy.signin}>{busy.signin ? "Opening Google…" : "Sign in with Google"}</button></p></section>
      </main>
    );
  }

  const w = detail?.wedding;
  const payoutByGuest: Record<string, any> = {};
  (detail?.payouts || []).forEach((p: any) => { payoutByGuest[p.guest_id] = p; });
  const guests = (detail?.guests || []).filter((g: any) => {
    const q = search.toLowerCase();
    const match = !q || (g.name || "").toLowerCase().includes(q) || (g.phone || "").includes(q) || (g.code || "").toLowerCase().includes(q);
    const filled = !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
    const pay = payoutByGuest[g.id];
    const status =
      filter === "all" ? true :
      filter === "filled" ? filled :
      filter === "notfilled" ? !filled :
      filter === "checked" ? !!g.checked_in_at :
      filter === "notchecked" ? !g.checked_in_at :
      filter === "waiting" ? !!pay && pay.status !== "paid" :
      filter === "paid" ? pay?.status === "paid" : true;
    return match && status;
  });
  const allGuests: any[] = detail?.guests || [];
  const paidCount = (detail?.payouts || []).filter((p: any) => p.status === "paid").length;
  const stats = {
    made: allGuests.length,
    claimed: allGuests.filter((g) => g.claimed && (g.name || "").trim() && (g.phone || "").trim()).length,
    notFilled: allGuests.filter((g) => !(g.claimed && (g.name || "").trim() && (g.phone || "").trim())).length,
    checkedIn: allGuests.filter((g) => g.checked_in_at).length,
    paid: paidCount,
    limit: w?.guest_limit || 0,
    spotsLeft: w?.guest_limit ? Math.max(0, w.guest_limit - allGuests.length) : null,
  };

  function inviteLink(g: any) {
    return `${window.location.origin}/invite/${g.token}`;
  }
  function inviteText(g: any) {
    const date = w ? fmtDT(w.starts_at) : "";
    return (
      `Assalamu alaikum${g.name ? " " + g.name : ""}! You are invited to the meher of ${w?.groom_name} & ${w?.bride_name} on ${date} at ${w?.venue || w?.location_text || ""}. ` +
      `Your personal invitation is here: ${inviteLink(g)} — open it to see your invitation photo, fill in your details, and keep your door pass safe. We look forward to welcoming you.`
    );
  }
  function whatsappLink(g: any) {
    const digits = (g.phone || "").replace(/\D/g, "");
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(inviteText(g))}`
      : `https://wa.me/?text=${encodeURIComponent(inviteText(g))}`;
  }
  async function copyLink(g: any) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(inviteLink(g));
      setMsg(`Invitation link copied${g.name ? " for " + g.name : ""}.`);
    } catch {
      setMsg("Could not copy automatically — press and hold the link above to copy it.");
    }
  }
  async function guestPhotoOpts(g: any, onInsetError?: () => void) {
    const url = inviteLink(g);
    const scans = qrMap[g.token] || {
      door: await QRCode.toDataURL(url, { width: 320, margin: 1 }).catch(() => ""),
      pay: await QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 }).catch(() => ""),
    };
    return {
      onInsetError,
      designPhotoUrl: weddingPhoto(w),
      couplePhotoUrl: couplePhoto(w),
      groomName: w.groom_name,
      brideName: w.bride_name,
      startsAt: w.starts_at,
      venue: w.venue,
      dearName: g.name ? `Dear ${g.name}` : "Dear your name, you're invited",
      doorQr: scans.door,
      payQr: scans.pay,
      paymentOpen: w.payment_open,
      filename: `invitation-${(g.name || "blank").trim().replace(/\s+/g, "-")}-${w.groom_name}-${w.bride_name}.png`,
    };
  }
  async function downloadGuestPhoto(g: any) {
    if (!w) return;
    await withBusy(`download-${g.id}`, async () => {
    try {
      let insetFailed = false;
      await downloadInvitationPhoto(await guestPhotoOpts(g, () => { insetFailed = true; }));
      setMsg(insetFailed ? INSET_ERROR_LINE
        : `Invitation photo downloaded${g.name ? " for " + g.name : ""} — with their own two private scans.`);
    } catch (e: any) {
      setMsg(e?.message || "Could not download the invitation photo. Please try again.");
    }
    });
  }
  /** Photo + private link to WhatsApp together — no selecting a photo from the phone. */
  async function shareGuestPhoto(g: any) {
    if (!w || sharingId) return;
    setSharingId(g.id);
    try {
      let insetFailed = false;
      const result = await shareInvitationPhoto({
        ...(await guestPhotoOpts(g, () => { insetFailed = true; })),
        text: inviteText(g),
        title: `${w.groom_name} & ${w.bride_name} — Meher Invitation`,
        whatsappUrl: whatsappLink(g),
      });
      // Never claim "sent" — the site cannot know. Cancel stays quiet too.
      if (insetFailed) setMsg(INSET_ERROR_LINE);
      else if (result === "fallback") {
        setMsg("Photo downloaded. In WhatsApp, attach the photo you just downloaded — the message and link are already written.");
      }
      // "cancelled": admin closed the share sheet — stay quiet.
      if (!couplePhoto(w) && result !== "cancelled") {
        setMsg("This invitation photo has no couple photo inside: no groom & bride photo is attached for this wedding yet. Attach it above so it appears inside the invitation.");
      }
    } catch (e: any) {
      setMsg("Could not make the photo this time. Try again, or use WhatsApp link only.");
    } finally {
      setSharingId("");
    }
  }
  async function guestAction(g: any, action: string) {
    return withBusy(`guest-${g.id}-${action}`, async () => {
      const d = await api(`/api/admin/guests/${g.id}`, "POST", { action });
      if (!d.error && d.guest) setMsg(`${action.replace("_", " ")} done${g.name ? " for " + g.name : ""}.`);
      else if (!d.error) setMsg("Not saved — please try again.");
      loadDetail();
      return d;
    });
  }
  async function bulkGuestAction(action: string) {
    await withBusy(`bulk-${action}`, async () => {
      if (busyRef.current.has(action === "lock" ? "bulk-unlock" : "bulk-lock")) return;
      let done = 0; let failed = 0;
      for (const g of allGuests) {
        const d = await api(`/api/admin/guests/${g.id}`, "POST", { action });
        if (d.error || !d.guest) failed++; else done++;
      }
      const verb = action === "lock" ? "locked" : "unlocked";
      setMsg(failed === 0
        ? `All ${done} guest details ${verb}.`
        : `${done} of ${allGuests.length} guest details ${verb}. ${failed} failed — tap again to retry the rest.`);
      loadDetail();
    });
  }
  async function deleteGuest(g: any) {
    if (!window.confirm(`Delete this invitation${g.name ? " for " + g.name : ""}? The link will stop working.`)) return;
    await withBusy(`guest-${g.id}-delete`, async () => {
      setDeletingIds((m) => ({ ...m, [g.id]: true }));
      try {
        const res = await fetchJson(`/api/admin/guests/${g.id}`, { method: "DELETE", headers: authHeaders() }, "Invitation was NOT deleted. Please try again.");
        if (!res.ok || res.data.ok !== true) { setMsg(res.error || "Invitation was NOT deleted. Please try again."); setDeletingIds((m) => ({ ...m, [g.id]: false })); }
        else {
          // Let the row animate out before the list refreshes.
          await new Promise((res) => setTimeout(res, 240));
          countsVersion.current++;
          setCounts((prev) => ({ ...prev, [selected]: Math.max(0, (prev[selected] ?? allGuests.length) - 1) }));
          setMsg("Invitation deleted.");
          loadDetail();
        }
      } catch {
        setMsg("Could not delete — check your connection and try again.");
        setDeletingIds((m) => ({ ...m, [g.id]: false }));
      }
    });
  }

  const dbWeddings = dedupeWeddings(weddings);
  const dbHouseKeys = new Set(dbWeddings.map((x: any) => houseKey(x)).filter(Boolean));
  const permanentShown = PERMANENT.filter((x) => !dbHouseKeys.has(houseKey(x)));
  const allCards = dedupeWeddings([...dbWeddings, ...permanentShown]);

  function openWedding(x: any) {
    setViewed(x);
    if (!x.permanent) selectWedding(String(x.id));
    setTimeout(() => document.getElementById("wedding-details")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  function prefillFrom(x: any) {
    setNewWedding({
      groom_name: x.groom_name, bride_name: x.bride_name,
      starts_at: mogadishuInputValue(x.starts_at),
      venue: x.venue || "", location_text: x.location_text || "",
      design_style: x.design_style || "", design_photo_url: x.design_photo_url || "",
      route_explanation: x.route_explanation || "",
      amount: String((x.amount_per_person_cents || 2000) / 100),
      people: String(x.number_of_people || 100),
      guest_limit: String(x.guest_limit || ""),
    });
    setFormOpen(true);
    setMsg(`Details for ${x.bride_name} & ${x.groom_name} filled in below — check them, then Create wedding to manage guests.`);
    setTimeout(() => document.getElementById("new-wedding-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const viewedDetail = viewed?.permanent ? viewed : (w && viewed && w.id === viewed.id ? w : viewed);
  const vd = viewedDetail;
  const vdTotals = vd ? (() => { const sub = (vd.amount_per_person_cents || 0) * (vd.number_of_people || 0); return { sub, fee: Math.round(sub * 0.1), total: sub + Math.round(sub * 0.1) }; })() : null;

  return (
    <main className="wrap">
      <section className="page-head"><p className="eyebrow">Admin</p><h1>Your <em>weddings</em></h1>
      <p className="muted">{session.user?.email} · each wedding managed separately</p>
      <p>
        <a className="btn btn-ghost btn-small" href="/door">Door page</a>{" "}
        <a className="btn btn-ghost btn-small" href="/payments">Payments page — who is waiting</a>{" "}
        <button className="btn btn-ghost btn-small" onClick={signOut} disabled={busy.signout}>{busy.signout ? "Signing out…" : "Sign out"}</button>
      </p></section>
      {msg && <p className="admin-msg" role="status">{msg}</p>}


      <section aria-label="All weddings">
        <h3 style={{textAlign:"center"}}>Weddings — tap one to see its details</h3>
        <div className="admin-wedding-grid" ref={switcherRef}>
          {!weddingsLoaded && [0,1,2,3].map((i) => (
            <article key={i} className="admin-wedding-card" aria-hidden="true">
              <div className="skeleton" style={{ aspectRatio: "4 / 3" }} />
              <div className="awc-body">
                <div className="skeleton skeleton-line" style={{ width: "75%" }} />
                <div className="skeleton skeleton-line short" />
              </div>
            </article>
          ))}
          {weddingsLoaded && allCards.map((x: any) => (
            <article key={x.id} data-wedding-id={String(x.id)} className={`admin-wedding-card${selected === String(x.id) || viewed?.id === x.id ? " selected" : ""}`}
              onClick={() => openWedding(x)} role="button" tabIndex={0}
              aria-label={`See details for ${x.bride_name} and ${x.groom_name}`}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWedding(x); } }}>
              {weddingPhoto(x)
                ? <img loading="lazy" decoding="async" src={weddingPhoto(x) as string} alt={`${x.bride_name} and ${x.groom_name}`} />
                : <div className="awc-no-photo" aria-hidden="true">{String(x.bride_name || "?").charAt(0)} &amp; {String(x.groom_name || "?").charAt(0)}</div>}
              <div className="awc-body">
                <b>{x.bride_name} &amp; {x.groom_name}</b>
                <span className="muted">{fmtDT(x.starts_at)}</span>
                <span className="muted">{x.venue}</span>
                <span>{x.permanent ? "No invitations yet · Tap to see details" : counts[x.id] == null ? "Loading invitations…" : counts[x.id] === 0 ? "No invitations yet" : `${counts[x.id]} invitation${counts[x.id] === 1 ? "" : "s"}`}{selected === String(x.id) ? " · ✓ Selected" : ""}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {vd && (
        <section className="card" id="wedding-details" aria-label="Wedding details">
          <h3>{vd.bride_name} &amp; {vd.groom_name} — wedding details</h3>
          {weddingPhoto(vd) && (
            <img loading="lazy" decoding="async" className="details-photo" src={weddingPhoto(vd) as string} alt={`${vd.bride_name} and ${vd.groom_name}`} />
          )}
          <table><tbody>
            <tr><td>Couple</td><td>{vd.bride_name} &amp; {vd.groom_name}</td></tr>
            <tr><td>Date &amp; time</td><td>{fmtDT(vd.starts_at)}</td></tr>
            <tr><td>Venue</td><td>{vd.venue || "Not set"}</td></tr>
            <tr><td>Location</td><td>{vd.location_text || "Not set"}</td></tr>
            <tr><td>GPS</td><td>{vd.venue_lat != null && vd.venue_lng != null ? `${vd.venue_lat}, ${vd.venue_lng}` : "Not set"}</td></tr>
            <tr><td>Design</td><td>{vd.design_style || "Photo design"}</td></tr>
            <tr><td>Amount per person</td><td>{money(vd.amount_per_person_cents)}</td></tr>
            <tr><td>People</td><td>{vd.number_of_people ?? "Not set"}</td></tr>
            <tr><td>Subtotal</td><td>{vdTotals ? money(vdTotals.sub) : "—"}</td></tr>
            <tr><td>Service 10%</td><td>{vdTotals ? money(vdTotals.fee) : "—"}</td></tr>
            <tr><td><b>Exact total</b></td><td><b>{vdTotals ? money(vdTotals.total) : "—"}</b></td></tr>
            <tr><td>Guest limit</td><td>{vd.guest_limit ? vd.guest_limit : "No limit"}</td></tr>
            <tr><td>Edit-lock</td><td>{fmtDT(vd.edit_lock_at)}</td></tr>
            <tr><td>Get paid money</td><td>{vd.payment_open ? "Open" : "Secure / hidden until you unlock"}</td></tr>
            <tr><td>Invitations / claimed / checked in / paid</td>
              <td>{vd.permanent ? "Fill the form below to create this wedding and start inviting guests" : `${stats.made} / ${stats.claimed} / ${stats.checkedIn} / ${stats.paid}`}</td></tr>
          </tbody></table>
          {vd.permanent ? (
            <p className="center"><button className="btn" onClick={() => prefillFrom(vd)}>Fill form to create this wedding</button></p>
          ) : (
            <>
            <p className="muted center">Add invitations below — then every guest&apos;s link, photo and two private scans appear in <b>Invitations made</b>, ready for WhatsApp.</p>
            {String(vd.id) === selected && (
              <p className="center">
                <button className="btn btn-small" onClick={() => document.getElementById("invitations-made")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  See invitations made ({counts[vd.id] ?? stats.made})
                </button>
              </p>
            )}
            </>
          )}
        </section>
      )}

      {weddingsLoaded && weddings.length === 0 && (
        <section className="card center">
          <h3>No weddings yet — create your first wedding</h3>
          <p className="muted">
            The weddings on the homepage are our display designs, always there to show couples what their
            invitation can look like. Real guest management starts here: create a wedding below, then add
            invitations, see your guest list, and send each guest their photo invitation on WhatsApp.
          </p>
        </section>
      )}

      {weddings.length > 0 && (
        <>
          <label>Manage wedding</label>
          <select value={selected} onChange={(e) => { selectWedding(e.target.value); setViewed(dbWeddings.find((x:any)=>String(x.id)===e.target.value) || null); }}>
            {dbWeddings.map((x) => (
              <option key={x.id} value={x.id}>
                {x.groom_name} &amp; {x.bride_name} — {fmtDateSafe(x.starts_at, { day: "numeric", month: "long", year: "numeric" })} — {counts[x.id] == null ? "loading…" : counts[x.id] === 0 ? "No invitations yet" : `${counts[x.id]} invitations`}
              </option>
            ))}
          </select>
        </>
      )}

      <details className="card" id="new-wedding-form" open={formOpen || (weddingsLoaded && weddings.length === 0)} onToggle={(e:any)=>setFormOpen(e.currentTarget.open)}>
        <summary><b>+ New wedding</b></summary>
        <form onSubmit={createWedding}>
          <div className="grid2">
            <div><label>Groom</label><input required value={newWedding.groom_name || ""} onChange={(e) => setNewWedding({ ...newWedding, groom_name: e.target.value })} /></div>
            <div><label>Bride</label><input required value={newWedding.bride_name || ""} onChange={(e) => setNewWedding({ ...newWedding, bride_name: e.target.value })} /></div>
          </div>
          <label>Date &amp; time</label>
          <input type="datetime-local" required value={newWedding.starts_at || ""} onChange={(e) => setNewWedding({ ...newWedding, starts_at: e.target.value })} />
          <label>Venue</label><input value={newWedding.venue || ""} onChange={(e) => setNewWedding({ ...newWedding, venue: e.target.value })} />
          <label>Location text</label><input value={newWedding.location_text || ""} onChange={(e) => setNewWedding({ ...newWedding, location_text: e.target.value })} />
          <div className="grid2">
            <div><label>Amount per person ($)</label><input type="number" value={newWedding.amount} onChange={(e) => setNewWedding({ ...newWedding, amount: e.target.value })} /></div>
            <div><label>Number of people</label><input type="number" value={newWedding.people} onChange={(e) => setNewWedding({ ...newWedding, people: e.target.value })} /></div>
          </div>
          <label>Guest limit (max invitations, blank = no limit)</label>
          <input type="number" min="0" value={newWedding.guest_limit || ""} onChange={(e) => setNewWedding({ ...newWedding, guest_limit: e.target.value })} />
          <p className="center muted">
            Exact total: ${(((Number(newWedding.amount) || 0) * (Number(newWedding.people) || 0)) * 1.1).toLocaleString()} (incl. 10%)
          </p>
          <p className="center"><button className={`btn${busy["create-wedding"] ? " btn-spinner" : ""}`} disabled={busy["create-wedding"]}>{busy["create-wedding"] ? "Creating wedding…" : "Create wedding"}</button></p>
        </form>
      </details>

      {selected && !w && detailLoading && (
        <section className="card" aria-live="polite" aria-label="Loading invitations">
          {[0,1,2].map((i) => (
            <div key={i} className="skeleton-row" aria-hidden="true">
              <div className="skeleton skeleton-thumb" />
              <div className="skeleton-lines"><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line short" /></div>
            </div>
          ))}
          <p className="muted center">Loading invitations…</p>
        </section>
      )}
      {selected && !w && !detailLoading && detailError && (
        <section className="card center">
          <p className="error" role="alert">{detailError}</p>
          <p><button className="btn" onClick={() => loadDetail()}>Try again</button></p>
        </section>
      )}

      {w && (
        <>
          <section className="stats-row" aria-label="Wedding numbers">
            <div className="stat"><b>{stats.made}</b><span>Invitations made</span></div>
            <div className="stat"><b>{stats.claimed}</b><span>Filled details</span></div>
            <div className="stat"><b>{stats.notFilled}</b><span>Not filled yet</span></div>
            <div className="stat"><b>{stats.checkedIn}</b><span>Checked in</span></div>
            <div className="stat"><b>{stats.paid}</b><span>Paid</span></div>
            <div className="stat"><b>{stats.limit || "—"}</b><span>Guest limit</span></div>
            <div className="stat"><b>{stats.spotsLeft === null ? "Open" : stats.spotsLeft}</b><span>Spots left</span></div>
          </section>

          <section className="card" id="make-invitations">
            <h3>Add invitations</h3>
            <p className="muted">
              Make a personal invitation for a named guest, or blank invitations to send to anyone.
              Each one gets its own photo invitation and link, ready to send on WhatsApp.
            </p>
            {!w.couple_photo_url && (
              <p className="error" role="alert">
                No groom &amp; bride photo attached yet for this wedding.{" "}
                <button className="btn btn-ghost btn-small" onClick={() => document.getElementById("couple-photo")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  Attach groom &amp; bride photo
                </button>
              </p>
            )}
            <form onSubmit={makeGuests}>
              <div className="grid2">
                <div><label>Guest name (optional)</label>
                  <input placeholder="Leave blank for token-only invitations" value={guestForm.name || ""}
                    onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} /></div>
                <div><label>Guest phone (optional, for WhatsApp)</label>
                  <input placeholder="+252 61 000 0000" value={guestForm.phone || ""}
                    onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })} /></div>
              </div>
              <label>How many blank invitations</label>
              <input type="number" min="1" max="200" value={guestForm.count}
                     onChange={(e) => setGuestForm({ ...guestForm, count: e.target.value })} />
              {makeError && <p className="error" role="alert">{makeError}</p>}
              {makeSuccess && <p className="admin-msg" role="status">{makeSuccess}</p>}
              <p className="center"><button className={`btn btn-make${makingGuests ? " btn-spinner" : ""}`} disabled={makingGuests}>{makingGuests ? "Making invitations…" : "Make invitations"}</button></p>
            </form>
            {newInvites.length > 0 && (
              <div>
                <h4>Just made — send them now</h4>
                {newInvites.map((g: any, i: number) => (
                  <div key={g.id} className="guest-row row-enter" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                    <div>
                      <b>{g.name || "Blank invitation"}</b> · code {g.code}<br />
                      <span className="muted break-link">{inviteLink(g)}</span>
                    </div>
                    <div className="guest-actions">
                      <button className="btn btn-small" onClick={() => shareGuestPhoto(g)} disabled={!!sharingId}>
                        {sharingId === g.id ? "Making photo…" : "WhatsApp photo + link"}
                      </button>
                      <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                      <a className="btn btn-ghost btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp link only</a>
                      <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Open invitation</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card" id="invitations-made">
            <h3>Invitations made ({allGuests.length}) — {stats.claimed} filled · {stats.notFilled} not filled yet{guests.length !== allGuests.length ? ` · showing ${guests.length} of ${allGuests.length}` : ""}</h3>
            <p className="muted">
              For {w.groom_name} &amp; {w.bride_name} — every guest&apos;s link, photo and two private scans, ready to send. Each invitation has its
              own private link, its own photo, and its own two private scans — 1 · Door and 2 · Get paid.
              Tap a scan to see it big. These links are private: only you see this list.
            </p>
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("guests")} disabled={busy["csv-guests"]}>{busy["csv-guests"] ? "Preparing…" : "Guests CSV"}</button>{" "}
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("payouts")} disabled={busy["csv-payouts"]}>{busy["csv-payouts"] ? "Preparing…" : "Payments CSV"}</button>
            </p>
            <div className="grid2">
              <input placeholder="Search name, phone, code" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All guests</option>
                <option value="filled">Filled details</option>
                <option value="notfilled">Not filled yet</option>
                <option value="checked">Checked in</option>
                <option value="notchecked">Not checked in</option>
                <option value="waiting">Waiting to be paid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            {allGuests.length > 0 && (
              <p>
                <button className="btn btn-ghost btn-small" onClick={() => bulkGuestAction("lock")} disabled={busy["bulk-lock"] || busy["bulk-unlock"]}>{busy["bulk-lock"] ? "Locking…" : "Lock all details"}</button>{" "}
                <button className="btn btn-ghost btn-small" onClick={() => bulkGuestAction("unlock")} disabled={busy["bulk-lock"] || busy["bulk-unlock"]}>{busy["bulk-unlock"] ? "Unlocking…" : "Unlock all details"}</button>
              </p>
            )}
            {allGuests.length === 0 && (() => {
              const otherTotal = Object.entries(counts).reduce((sum, [id, n]) => id === selected ? sum : sum + (n || 0), 0);
              return (
                <p className="muted center">
                  {otherTotal > 0
                    ? `No invitations yet for ${w.groom_name} & ${w.bride_name}. Your other weddings have ${otherTotal} invitation${otherTotal === 1 ? "" : "s"} — tap a wedding above to see them, or add invitations for this wedding above.`
                    : "No invitations yet. Add your first invitations above, then send each guest their link on WhatsApp."}
                </p>
              );
            })()}
            {allGuests.length > 0 && guests.length === 0 && (
              <p className="muted center">
                No invitations match.{" "}
                <button className="btn btn-ghost btn-small" onClick={() => { setSearch(""); setFilter("all"); }}>Clear search</button>
              </p>
            )}
            {guests.map((g: any, gi: number) => {
              const p = payoutByGuest[g.id];
              const filled = !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
              const status = [
                filled ? "Filled details" : "Not filled yet",
                g.checked_in_at ? "Checked in" : "Not checked in",
                p ? (p.status === "paid" ? `Paid $${(p.amount_cents / 100).toLocaleString()}` : `Waiting $${(p.amount_cents / 100).toLocaleString()}`) : "No payment request",
              ].join(" · ");
              const scans = qrMap[g.token];
              const dearName = g.name ? `Dear ${g.name}` : "Dear your name, you're invited";
              return (
                <div key={g.id} className={`guest-row invitation-row row-enter${deletingIds[g.id] ? " row-leaving" : ""}${newInvites.some((n: any) => n.id === g.id) ? " row-new" : ""}`} style={{ animationDelay: `${Math.min(gi, 8) * 45}ms` }}>
                  <div className="invite-thumb" aria-label={`Invitation photo for ${g.name || "blank invitation"}`}>
                    {weddingPhoto(w) ? (
                      <div className="invite-thumb-photo">
                        <img loading="lazy" decoding="async"
                          className="invite-thumb-design"
                          src={weddingPhoto(w) as string}
                          alt={`${w.bride_name} and ${w.groom_name} invitation design`}
                        />
                        {couplePhoto(w) && (
                          <img loading="lazy" decoding="async"
                            className="invite-thumb-inset"
                            src={couplePhoto(w) as string}
                            alt={`${w.bride_name} and ${w.groom_name}`}
                            onError={(e) => { e.currentTarget.style.display = "none"; }}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="invite-thumb-design invite-thumb-no-photo" aria-hidden="true">
                        {w.bride_name} &amp; {w.groom_name}
                      </div>
                    )}
                    <div className="invite-thumb-strip">
                      <div className="invite-thumb-dear">{dearName}</div>
                      <div className="invite-thumb-scans">
                        <figure>
                          {scans?.door
                            ? <button type="button" className="scan-btn" aria-label={`See Door scan big for ${g.name || "blank invitation"}`} onClick={() => setEnlargedQr({ src: scans.door, label: "1 · Door pass", name: g.name || "Blank invitation" })}><img loading="lazy" decoding="async" src={scans.door} alt="" /></button>
                            : <span className="invite-thumb-scan-loading">…</span>}
                          <figcaption>1 · Door</figcaption>
                        </figure>
                        <figure>
                          {scans?.pay
                            ? <button type="button" className="scan-btn" aria-label={`See Get paid scan big for ${g.name || "blank invitation"}`} onClick={() => setEnlargedQr({ src: scans.pay, label: "2 · Get paid", name: g.name || "Blank invitation" })}><img loading="lazy" decoding="async" src={scans.pay} alt="" /></button>
                            : <span className="invite-thumb-scan-loading">…</span>}
                          <figcaption>2 · Get paid</figcaption>
                        </figure>
                      </div>
                    </div>
                  </div>
                  <div className="invitation-row-main">
                  <div>
                    {g.photo_url && <img loading="lazy" decoding="async" className="thumb" src={g.photo_url} alt="" />}{" "}
                    <b>{g.name || "Blank invitation"}</b>{" "}
                    {newInvites.some((n: any) => n.id === g.id) && <><span className="badge badge-filled">Just made</span>{" "}</>}
                    <span className={filled ? "badge badge-filled" : "badge badge-notfilled"}>{filled ? "Filled" : "Not filled"}</span>{" "}
                    <span className="badge">{g.checked_in_at ? "Checked in" : "Not checked in"}</span>{" "}
                    <span className="badge">{p ? (p.status === "paid" ? "Paid" : "Waiting to be paid") : "Not paid yet"}</span>
                    {g.phone ? <span className="muted"> · {g.phone}</span> : null}
                    <br /><span className="muted">Code {g.code} · {status}</span>
                    <br /><span className="muted">Their private link:</span>{" "}
                    <a className="break-link" href={inviteLink(g)} target="_blank" rel="noreferrer">{inviteLink(g)}</a>
                  </div>
                  <div className="guest-actions">
                    <button className="btn btn-small" onClick={() => shareGuestPhoto(g)} disabled={!!sharingId}>
                      {sharingId === g.id ? "Making photo…" : "WhatsApp photo + link"}
                    </button>
                    <a className="btn btn-ghost btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp link only</a>
                    <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                    <button className="btn btn-ghost btn-small" onClick={() => downloadGuestPhoto(g)} disabled={busy[`download-${g.id}`]}>{busy[`download-${g.id}`] ? "Making photo…" : "Download photo"}</button>
                    <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Open invitation</a>
                    {!g.checked_in_at && g.claimed && (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "checkin")} disabled={busy[`guest-${g.id}-checkin`]}>{busy[`guest-${g.id}-checkin`] ? "Checking in…" : "Check in"}</button>
                    )}
                    {p && p.status !== "paid" && (
                      <button className="btn btn-small" disabled={busy[`payout-${p.id}`]}
                        onClick={() => withBusy(`payout-${p.id}`, async () => { const d = await api(`/api/admin/payouts/${p.id}`, "POST", { paid: true }); if (!d.error && d.payout?.status === "paid") setMsg(`Marked Paid${g.name ? " for " + g.name : ""}.`); else if (!d.error) setMsg("Not saved — this guest is NOT marked Paid yet. Please try again."); loadDetail(); })}>{busy[`payout-${p.id}`] ? "Saving…" : "Mark Paid"}</button>
                    )}
                    {p && p.status === "paid" && (
                      <button className="btn btn-ghost btn-small" disabled={busy[`payout-${p.id}`]}
                        onClick={() => withBusy(`payout-${p.id}`, async () => { const d = await api(`/api/admin/payouts/${p.id}`, "POST", { paid: false }); if (!d.error && d.payout?.status === "requested") setMsg("Moved back to waiting."); else if (!d.error) setMsg("Not saved — please try again."); loadDetail(); })}>{busy[`payout-${p.id}`] ? "Saving…" : "Undo Paid"}</button>
                    )}
                    {p && p.status !== "paid" && (
                      <button className="btn btn-ghost btn-small" disabled={busy[`payout-reset-${p.id}`]}
                        onClick={() => {
                          if (!window.confirm("Reset this payment request? The guest can submit again.")) return;
                          withBusy(`payout-reset-${p.id}`, async () => {
                            const res = await fetchJson(`/api/admin/payouts/${p.id}`, {
                              method: "DELETE",
                              headers: authHeaders(),
                              body: JSON.stringify({ confirm_reset: true }),
                            }, "Payment request was NOT reset. Please try again.");
                            if (!res.ok || res.data.ok !== true) setMsg(res.error || "Payment request was NOT reset. Please try again.");
                            else { setMsg("Payment request reset — guest can submit again."); loadDetail(); }
                          });
                        }}>{busy[`payout-reset-${p.id}`] ? "Resetting…" : "Reset payment"}</button>
                    )}
                    {g.details_locked ? (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "unlock")} disabled={busy[`guest-${g.id}-unlock`]}>{busy[`guest-${g.id}-unlock`] ? "Unlocking…" : "Unlock"}</button>
                    ) : (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "lock")} disabled={busy[`guest-${g.id}-lock`]}>{busy[`guest-${g.id}-lock`] ? "Locking…" : "Lock"}</button>
                    )}
                    <button className="btn btn-ghost btn-small" disabled={busy[`guest-${g.id}-regenerate`]}
                      onClick={async () => {
                        if (!window.confirm("Regenerate this invitation? The old link and code will stop working.")) return;
                        const d: any = await guestAction(g, "regenerate");
                        if (d && !d.error) setMsg("New link and code made — send the guest the new link.");
                      }}>{busy[`guest-${g.id}-regenerate`] ? "Regenerating…" : "Regenerate"}</button>
                    <button className="btn btn-ghost btn-small" onClick={() => deleteGuest(g)} disabled={busy[`guest-${g.id}-delete`]}>{busy[`guest-${g.id}-delete`] ? "Deleting…" : "Delete"}</button>
                  </div>
                  <p className="muted" style={{ fontSize: "0.85rem", margin: "6px 0 0" }}>
                    One tap makes this guest&apos;s photo and opens WhatsApp — no choosing from your gallery.
                  </p>
                  </div>
                </div>
              );
            })}
          </section>


          <section className="card" id="couple-photo">
            <h3>Attach groom &amp; bride photo</h3>
            <p className="muted">
              This exact photo of {w.groom_name} &amp; {w.bride_name} appears inside every
              invitation photo for this wedding — in the list below, on the guest&apos;s page,
              and in the WhatsApp photo you send.
            </p>
            {couplePhoto(w) && (
              <p className="center">
                <img loading="lazy" decoding="async" src={couplePhoto(w) as string} alt={`${w.bride_name} and ${w.groom_name}`}
                     style={{ maxWidth: 180, width: "100%", aspectRatio: "4 / 5", objectFit: "contain", background: "#fff", borderRadius: "90px 90px 14px 14px", border: "3px solid #0b6b3a" }} />
              </p>
            )}
            {!w.couple_photo_url && (
              <p className="error" role="alert">
                No groom &amp; bride photo attached yet for this wedding — attach one now so it
                appears inside the invitation photo.
                {couplePhoto(w) ? " The design photo is shown inside until you attach the couple photo." : ""}
              </p>
            )}
            <label>{w.couple_photo_url ? "Change groom & bride photo" : "Attach groom & bride photo"}</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy["upload-couple_photo_url"]}
                   onChange={(e) => e.target.files?.[0] && upload("couple-photos", e.target.files[0], "couple_photo_url")} />
            {busy["upload-couple_photo_url"] && <p className="muted" role="status">Uploading photo…</p>}
          </section>

          <section className="card">
            <h3>{w.groom_name} &amp; {w.bride_name}</h3>
            <p className="muted">{fmtDT(w.starts_at)} · {w.venue}</p>
            <div className="pay-control" aria-label="Get paid control">
              <h4>Get paid page — {w.payment_open ? "OPEN" : "CLOSED"}</h4>
              <p className="muted">
                {w.payment_open
                  ? "Guests can open Get paid now and submit their phone, holder name and wallet."
                  : w.payment_unlock_at
                    ? `Closed now. It opens by itself on ${fmtDT(w.payment_unlock_at)}. Guests see payment secure until then.`
                    : "Closed. Guests see payment secure and cannot submit until you open it."}
              </p>
              <p>
                {w.payment_open ? (
                  <button className="btn" disabled={busy.money} onClick={() => setMoney({ hide_now: true }, "Get paid page is now CLOSED for this wedding.")}>{busy.money ? "Saving…" : "Close Get paid now"}</button>
                ) : (
                  <button className="btn" disabled={busy.money} onClick={() => setMoney({ unlock_now: true }, "Get paid page is now OPEN for this wedding.")}>{busy.money ? "Saving…" : "Open Get paid now"}</button>
                )}
              </p>
              <div className="grid2">
                <div><label>Or schedule opening</label>
                  <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} /></div>
                <div style={{alignSelf:"end"}}>
                  <button className="btn btn-ghost btn-small" disabled={!scheduleAt || busy.money}
                    onClick={() => { const iso = isoOrNull(scheduleAt); if (iso) setMoney({ schedule_unlock_at: iso }, `Get paid will open by itself on ${fmtDT(iso)}.`); }}>
                    Schedule opening</button>{" "}
                  {w.payment_unlock_at && !w.payment_open && (
                    <button className="btn btn-ghost btn-small" disabled={busy.money}
                      onClick={() => setMoney({ cancel_schedule: true }, "Scheduled opening cancelled. Get paid stays closed.")}>
                      Cancel schedule</button>
                  )}
                </div>
              </div>
              {payMsg && <p className="admin-msg" role="status">{payMsg}</p>}
            </div>
            <div className="grid2">
              <div><label>Design photo (you bring it)</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy["upload-design_photo_url"]}
                       onChange={(e) => e.target.files?.[0] && upload("design-photos", e.target.files[0], "design_photo_url")} />
                {busy["upload-design_photo_url"] && <p className="muted" role="status">Uploading photo…</p>}</div>
              <div><label>Couple photo</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy["upload-couple_photo_url"]}
                       onChange={(e) => e.target.files?.[0] && upload("couple-photos", e.target.files[0], "couple_photo_url")} />
                {busy["upload-couple_photo_url"] && <p className="muted" role="status">Uploading photo…</p>}
                <p className="muted" style={{ fontSize: "0.85rem", margin: "6px 0 0" }}>
                  Add the couple&apos;s photo and it will appear inside every invitation photo for this wedding.
                </p></div>
            </div>
            {detail.dashboard && (
              <table><tbody>
                <tr><td>Expected (guests)</td><td>${(detail.dashboard.subtotalCents / 100).toLocaleString()}</td></tr>
                <tr><td>Service 10%</td><td>${(detail.dashboard.serviceFeeCents / 100).toLocaleString()}</td></tr>
                <tr><td><b>Exact total</b></td><td><b>${(detail.dashboard.totalCents / 100).toLocaleString()}</b></td></tr>
                <tr><td>Requested</td><td>${(detail.dashboard.requestedCents / 100).toLocaleString()}</td></tr>
                <tr><td>Paid</td><td>${(detail.dashboard.paidCents / 100).toLocaleString()}</td></tr>
                <tr><td>Remaining</td><td>${(detail.dashboard.remainingCents / 100).toLocaleString()}</td></tr>
                <tr><td>Invited / claimed / checked in</td>
                    <td>{detail.dashboard.invited} / {detail.dashboard.claimed} / {detail.dashboard.checkedIn}</td></tr>
              </tbody></table>
            )}
            <details>
              <summary><b>Edit wedding details</b></summary>
              {(() => { const f = editForm || {
                groom_name: w.groom_name, bride_name: w.bride_name,
                starts_at: mogadishuInputValue(w.starts_at), venue: w.venue || "",
                location_text: w.location_text || "", route_explanation: w.route_explanation || "",
                message: w.message || "", amount: String((w.amount_per_person_cents || 0) / 100),
                people: String(w.number_of_people || 0), guest_limit: String(w.guest_limit || ""),
                edit_lock_at: mogadishuInputValue(w.edit_lock_at),
              }; const setF = (k: string) => (e: any) => setEditForm({ ...f, [k]: e.target.value });
              return (
              <form onSubmit={async (e) => { e.preventDefault();
                await withBusy("save-details", async () => {
                const d = await api(`/api/weddings/${selected}`, "PATCH", {
                  groom_name: f.groom_name, bride_name: f.bride_name,
                  starts_at: isoOrNull(f.starts_at) || w.starts_at,
                  venue: f.venue, location_text: f.location_text,
                  route_explanation: f.route_explanation, message: f.message,
                  amount_per_person_cents: Math.round((Number(f.amount) || 0) * 100),
                  number_of_people: Number(f.people) || 0,
                  guest_limit: Number(f.guest_limit) || 0,
                  edit_lock_at: isoOrNull(f.edit_lock_at),
                });
                if (!d.error && d.wedding) { setMsg("Wedding details saved."); loadDetail(); loadWeddings(); }
                else if (!d.error) setMsg("Wedding details were NOT saved. Please try again.");
                }); }}>
                <div className="grid2">
                  <div><label>Groom</label><input value={f.groom_name} onChange={setF("groom_name")} /></div>
                  <div><label>Bride</label><input value={f.bride_name} onChange={setF("bride_name")} /></div>
                </div>
                <label>Date &amp; time</label><input type="datetime-local" value={f.starts_at} onChange={setF("starts_at")} />
                <label>Venue</label><input value={f.venue} onChange={setF("venue")} />
                <label>Location text</label><input value={f.location_text} onChange={setF("location_text")} />
                <label>Route explanation (what guests read)</label>
                <input value={f.route_explanation} onChange={setF("route_explanation")} />
                <label>Message</label><input value={f.message} onChange={setF("message")} />
                <div className="grid2">
                  <div><label>Amount per person ($)</label><input type="number" step="0.01" value={f.amount} onChange={setF("amount")} /></div>
                  <div><label>Number of people</label><input type="number" value={f.people} onChange={setF("people")} /></div>
                </div>
                <div className="grid2">
                  <div><label>Guest limit (0 = no limit)</label><input type="number" value={f.guest_limit} onChange={setF("guest_limit")} /></div>
                  <div><label>Edit-lock time (guests cannot change after)</label>
                    <input type="datetime-local" value={f.edit_lock_at} onChange={setF("edit_lock_at")} /></div>
                </div>
                <p className="center"><button className={`btn btn-small${busy["save-details"] ? " btn-spinner" : ""}`} disabled={busy["save-details"]}>{busy["save-details"] ? "Saving details…" : "Save wedding details"}</button></p>
              </form> ); })()}
            </details>
            <p><button className="btn btn-ghost btn-small" disabled={busy["delete-wedding"]} onClick={async () => {
              if (!window.confirm(`Delete the wedding ${w.bride_name} & ${w.groom_name}? Only a wedding with no invitations, no payment requests and no saved history can be deleted.`)) return;
              await withBusy("delete-wedding", async () => {
                const forId = selected;
                const res = await fetchJson(`/api/weddings/${forId}`, { method: "DELETE", headers: authHeaders() }, "Wedding was NOT deleted. Please try again.");
                if (!res.ok || res.data.ok !== true) setMsg(res.error || "Wedding was NOT deleted. Please try again.");
                else {
                  setMsg("Wedding deleted.");
                  if (selectedRef.current === forId) { selectWedding(""); setViewed(null); }
                  loadWeddings();
                }
              });
            }}>{busy["delete-wedding"] ? "Deleting wedding…" : "Delete this wedding"}</button></p>
          </section>

          <section className="card" id="door">
            <h3>Door check-in</h3>
            <p className="muted">
              Door now has its own page: <a href="/door"><b>Open the Door page</b></a> — welcome every
              guest by name there. You can also check a code here. Wrong wedding = rejected.
            </p>
            <input value={doorCode} onChange={(e) => setDoorCode(e.target.value)} placeholder="Guest code" />
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => door(false)} disabled={busy["door-check"] || busy["door-checkin"]}>{busy["door-check"] ? "Checking…" : "Check"}</button>{" "}
              <button className="btn btn-small" onClick={() => door(true)} disabled={busy["door-check"] || busy["door-checkin"]}>{busy["door-checkin"] ? "Checking in…" : "Check in"}</button>
            </p>
            {doorResult && <p>{doorResult}</p>}
          </section>

          <section className="card">
            <h3>Activity</h3>
            {(detail.audit || []).slice(0, 30).map((a: any) => (
              <p key={a.id} className="muted">
                {fmtDateSafe(a.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {a.action} · {a.detail} · {a.actor}
              </p>
            ))}
          </section>
        </>
      )}

      <section className="card">
        <h3>Meher orders</h3>
        {!ordersLoaded && (
          <div aria-label="Loading orders" aria-busy="true">
            <div className="skeleton skeleton-line" style={{ width: "60%" }} />
            <div className="skeleton skeleton-line short" style={{ marginTop: 10 }} />
          </div>
        )}
        {ordersLoaded && orders.length === 0 && <p className="muted">No orders yet.</p>}
        {orders.map((o: any) => (
          <div key={o.id} style={{ borderBottom: "1px solid var(--border)", padding: "10px 0" }}>
            <b>{o.groom_name} &amp; {o.bride_name}</b> · {o.hotel} · {o.status}<br />
            <span className="muted">
              ${((Number(o.amount_per_person_cents) || 0) / 100).toLocaleString()} × {o.number_of_people} people ·
              exact total ${((o.totals?.totalCents ?? 0) / 100).toLocaleString()} · {o.contact_name} {o.contact_phone}
            </span><br />
            <button className="btn btn-ghost btn-small" disabled={busy[`order-${o.id}-contacted`]} onClick={() => withBusy(`order-${o.id}-contacted`, async () => {
              const d = await api(`/api/admin/orders/${o.id}/apply`, "PATCH", { status: "contacted" });
              if (!d.error && d.order) setMsg("Order marked contacted.");
              else if (!d.error) setMsg("Not saved — please try again.");
              loadOrders();
            })}>{busy[`order-${o.id}-contacted`] ? "Saving…" : "Mark contacted"}</button>{" "}
            <button className="btn btn-ghost btn-small" disabled={busy[`order-${o.id}-delete`]} onClick={() => {
              if (!window.confirm("Delete this order?")) return;
              withBusy(`order-${o.id}-delete`, async () => {
                const res = await fetchJson(`/api/admin/orders/${o.id}/apply`, { method: "DELETE", headers: authHeaders() }, "Order was NOT deleted. Please try again.");
                if (!res.ok || res.data.ok !== true) setMsg(res.error || "Order was NOT deleted. Please try again.");
                else { setMsg("Order deleted."); loadOrders(); }
              });
            }}>{busy[`order-${o.id}-delete`] ? "Deleting…" : "Delete order"}</button>{" "}
            {!o.applied_wedding_id && (
              <button className="btn btn-small" disabled={busy[`order-${o.id}-apply`]} onClick={() => withBusy(`order-${o.id}-apply`, async () => {
                const d = await api(`/api/admin/orders/${o.id}/apply`, "POST", {});
                if (d.wedding) { setMsg("New wedding created from order."); loadOrders(); selectWedding(String(d.wedding.id)); loadWeddings(); }
                else if (!d.error) setMsg("Order was NOT applied. Please try again.");
              })}>{busy[`order-${o.id}-apply`] ? "Creating wedding…" : "Apply — create wedding"}</button>
            )}
          </div>
        ))}
      </section>

      {enlargedQr && (
        <ModalShell onClose={() => setEnlargedQr(null)} label={`${enlargedQr.label} scan for ${enlargedQr.name}`} maxWidth={420}>
          <div className="center">
            <button className="modal-close" onClick={() => setEnlargedQr(null)} aria-label="Close scan">×</button>
            <div className="modal-body">
              <p className="eyebrow">Private scan</p>
              <h3>{enlargedQr.label}</h3>
              <p className="muted">{enlargedQr.name} — this scan belongs to this guest alone.</p>
              <img loading="lazy" decoding="async" src={enlargedQr.src} alt={`${enlargedQr.label} scan for ${enlargedQr.name}`} style={{ width: "min(300px, 80vw)", aspectRatio: "1 / 1", height: "auto" }} />
              <p><button className="btn btn-ghost btn-small" onClick={() => setEnlargedQr(null)}>Back to invitations</button></p>
            </div>
          </div>
        </ModalShell>
      )}
    </main>
  );
}
