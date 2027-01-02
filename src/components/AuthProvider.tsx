"use client";
import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { browserClient } from "@/lib/supabase-browser";
import { readJson, type JsonResult } from "@/lib/http";

/**
 * One shared auth state for the whole site (spec §9.2). Sign in with
 * Google once, stay signed in the whole time — refresh, reopen, come
 * back tomorrow: straight in, until Admin deliberately signs out.
 *
 * Five states, exact:
 *  checking   stored session being read — public chrome final, no sign-in flash
 *  signed-out no session — public gate
 *  verifying  Google session exists, server admin check in flight
 *  admin      server confirmed an approved admin email (GET /api/admin/me)
 *  not-admin  signed in, but not an approved admin — gate, never data
 * A Google session alone never unlocks anything; the server allowlist
 * decides. `checkError` overlays checking/verifying/signed-out when
 * sign-in is unavailable or verification failed — never rendered as
 * "signed out" while a stored session exists, and never as admin.
 */
export type AuthStatus = "checking" | "signed-out" | "verifying" | "admin" | "not-admin";

export type AuthContextValue = {
  status: AuthStatus;
  /** Server-confirmed admin email (admin), or own email (not-admin). */
  email: string;
  checkError: string;
  /** Plain notice, e.g. Google sign-in was cancelled. */
  notice: string;
  signingIn: boolean;
  signingOut: boolean;
  /** Session ended mid-work: banner shows, on-screen work is preserved. */
  sessionEnded: boolean;
  signIn: (returnTo?: string) => Promise<void>;
  signOut: () => Promise<void>;
  retryCheck: () => void;
  /** Admin API call with fresh token + silent refresh/retry once on 401. */
  adminFetch: (url: string, init?: RequestInit, fallbackError?: string) => Promise<JsonResult>;
  /** Same, raw Response (CSV download). */
  adminFetchRaw: (url: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/**
 * Sign-in is separate (§11.5): it starts only on the typed admin
 * addresses and returns only to them — never to a public page.
 */
const RETURN_PATHS = ["/admin", "/door", "/payments"];
function safeReturnPath(raw: string | undefined, fallback: string): string {
  const value = (raw || fallback || "/admin").trim();
  const [path, hash] = value.split("#");
  if (!RETURN_PATHS.includes(path)) return "/admin";
  // Keep #make-invitations where practical; drop anything else.
  return hash === "make-invitations" && path === "/admin" ? "/admin#make-invitations" : path;
}

/**
 * Honest OAuth-return error (§11.5 + urgent sign-in report): Google /
 * Supabase can return ?error=…&error_description=… (or the same in
 * the hash, implicit flow). That must never fail silently — the
 * real reason is shown, in plain words, wherever the return lands.
 */
function oauthReturnError(): string {
  try {
    const fromSearch = new URLSearchParams(window.location.search);
    const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const get = (k: string) => fromSearch.get(k) || fromHash.get(k) || "";
    const error = get("error") || get("error_code");
    const description = get("error_description");
    if (!error && !description) return "";
    if (error === "access_denied" || /cancel|denied/i.test(description)) return CANCELLED;
    const detail = (description || error).replace(/\+/g, " ").trim().slice(0, 300);
    return `Google sign-in did not finish: ${detail} Please try again.`;
  } catch {
    return "";
  }
}

const UNAVAILABLE = "Sign-in is not available right now. Please refresh and try again.";
const CHECK_FAILED = "Could not check sign-in. Check your connection and try again.";
const CANCELLED = "Google sign-in was cancelled. Tap Sign in with Google to try again.";
export const SESSION_ENDED =
  "Your sign-in has ended. Sign in again to continue — nothing you saved is lost.";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const [status, setStatus] = useState<AuthStatus>("checking");
  const [email, setEmail] = useState("");
  const [checkError, setCheckError] = useState("");
  const [notice, setNotice] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  /** Notice came from an OAuth error return — always shown (§11.5). */
  const [oauthError, setOauthError] = useState(false);

  const sessionRef = useRef<Session | null>(null);
  const statusRef = useRef<AuthStatus>("checking");
  const verifiedUserRef = useRef<string>("");
  const verifySeq = useRef(0);
  const signingOutRef = useRef(false);
  const oauthErrorRef = useRef(false);
  const setOauthErrorBoth = useCallback((v: boolean) => {
    oauthErrorRef.current = v;
    setOauthError(v);
  }, []);

  const setStatusBoth = useCallback((s: AuthStatus) => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  /** Strip OAuth code/error/token params from the address bar (§9.2). */
  const cleanAuthParams = useCallback(() => {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      for (const k of ["code", "error", "error_code", "error_description", "state"]) {
        if (url.searchParams.has(k)) { url.searchParams.delete(k); changed = true; }
      }
      if (/access_token|refresh_token|provider_token|error=|error_code=|error_description=/.test(url.hash)) {
        url.hash = "";
        changed = true;
      }
      if (changed) window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch { /* address-bar cleanup must never break sign-in */ }
  }, []);

  const verifyAdmin = useCallback(async (session: Session) => {
    const seq = ++verifySeq.current;
    setStatusBoth("verifying");
    setCheckError("");
    const callMe = async (token: string) => {
      const r = await fetch("/api/admin/me", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, email: typeof data?.email === "string" ? data.email : "" };
    };
    try {
      let res = await callMe(session.access_token);
      if (seq !== verifySeq.current) return;
      if (res.status === 401) {
        // Token may have expired while the phone slept: refresh once, retry once.
        const supabase = browserClient();
        const { data } = supabase
          ? await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }))
          : { data: { session: null } };
        if (seq !== verifySeq.current) return;
        if (data.session) {
          sessionRef.current = data.session;
          res = await callMe(data.session.access_token);
          if (seq !== verifySeq.current) return;
        }
      }
      if (res.status === 200 && res.email) {
        verifiedUserRef.current = session.user.id;
        setEmail(res.email);
        setSessionEnded(false);
        setStatusBoth("admin");
      } else if (res.status === 403) {
        verifiedUserRef.current = "";
        setEmail(session.user.email || "");
        setStatusBoth("not-admin");
      } else if (res.status === 401) {
        verifiedUserRef.current = "";
        sessionRef.current = null;
        setEmail("");
        setNotice(SESSION_ENDED);
        setStatusBoth("signed-out");
      } else {
        // Server unreachable/broken: keep verifying + plain error + Try again.
        setCheckError(CHECK_FAILED);
        setStatusBoth("verifying");
      }
    } catch {
      if (seq !== verifySeq.current) return;
      setCheckError(CHECK_FAILED);
      setStatusBoth("verifying");
    }
  }, [setStatusBoth]);

  const applySession = useCallback((session: Session | null, event: string) => {
    if (!session) {
      verifySeq.current++;
      verifiedUserRef.current = "";
      sessionRef.current = null;
      setEmail("");
      if (event === "SIGNED_OUT" && !signingOutRef.current && !oauthErrorRef.current) {
        // Signed out in another tab: this tab clears admin data too (§9.2).
        // An OAuth-error notice is kept: a SIGNED_OUT trailing a failed
        // Google return must not silently swallow the real reason.
        setNotice("");
      }
      setStatusBoth("signed-out");
      return;
    }
    const previousUser = sessionRef.current?.user?.id;
    sessionRef.current = session;
    if (event === "TOKEN_REFRESHED" && verifiedUserRef.current === session.user.id
        && statusRef.current === "admin") {
      // Silent refresh: fresh token stored, admin state untouched.
      return;
    }
    if (verifiedUserRef.current === session.user.id && statusRef.current === "admin"
        && previousUser === session.user.id) {
      return; // already verified this user; nothing to redo
    }
    void verifyAdmin(session);
  }, [setStatusBoth, verifyAdmin]);

  useEffect(() => {
    const supabase = browserClient();
    // OAuth cancelled/failed returns with error params (§9.6/§11.5):
    // surface the real reason, never a silent fail.
    const returnedError = oauthReturnError();
    if (returnedError) {
      setNotice(returnedError);
      setOauthErrorBoth(true);
    }
    if (!supabase) {
      setCheckError(UNAVAILABLE);
      setStatusBoth("signed-out");
      cleanAuthParams();
      return;
    }
    let cancelled = false;
    supabase.auth.getSession()
      .then(({ data }) => {
        if (cancelled) return;
        applySession(data.session, "INITIAL");
        cleanAuthParams();
      })
      .catch(() => {
        if (cancelled) return;
        // A stored session may exist; never claim signed-out on a read failure.
        setCheckError(CHECK_FAILED);
        setStatusBoth("checking");
      });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      applySession(session, event);
      if (event === "SIGNED_IN") cleanAuthParams();
    });
    // Phone asleep / tab in background: refresh a near-expiry token on
    // return, before the next admin action (§9.2).
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const s = sessionRef.current;
      if (!s?.expires_at) return;
      if (s.expires_at * 1000 - Date.now() < 120_000) {
        void supabase.auth.refreshSession().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    // Back/forward cache must not resurrect admin data after sign-out:
    // a restored page re-reads the session before trusting its state.
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      supabase.auth.getSession()
        .then(({ data }) => applySession(data.session, "BFCACHE"))
        .catch(() => {});
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retryCheck = useCallback(() => {
    const supabase = browserClient();
    if (!supabase) { setCheckError(UNAVAILABLE); setStatusBoth("signed-out"); return; }
    setCheckError("");
    if (!sessionRef.current) setStatusBoth("checking");
    supabase.auth.getSession()
      .then(({ data }) => applySession(data.session, "RETRY"))
      .catch(() => setCheckError(CHECK_FAILED));
  }, [applySession, setStatusBoth]);

  const signIn = useCallback(async (returnTo?: string) => {
    if (signingIn) return;
    const supabase = browserClient();
    if (!supabase) { setCheckError(UNAVAILABLE); return; }
    setSigningIn(true);
    setNotice("");
    setOauthErrorBoth(false);
    try {
      let target = safeReturnPath(returnTo, window.location.pathname + window.location.hash);
      // Typed /admin#make-invitations keeps its hash through sign-in.
      if (target === "/admin" && window.location.hash === "#make-invitations") {
        target = "/admin#make-invitations";
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${target}` },
      });
      if (error) {
        setNotice(`Could not open Google sign-in: ${error.message} Please try again.`);
        setSigningIn(false);
      }
      // Success: browser leaves for Google and returns to `target`.
    } catch {
      setNotice("Could not open Google sign-in. Check your connection and try again.");
      setSigningIn(false);
    }
  }, [signingIn, setOauthErrorBoth]);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    const supabase = browserClient();
    try {
      // Global scope kept deliberately: also ends the session on Admin's
      // other devices, so a lost phone can be cut off (§9.2).
      await supabase?.auth.signOut({ scope: "global" });
    } catch { /* still leave cleanly below */ }
    verifySeq.current++;
    verifiedUserRef.current = "";
    sessionRef.current = null;
    setEmail("");
    setSessionEnded(false);
    setNotice("");
    setOauthErrorBoth(false);
    setStatusBoth("signed-out");
    signingOutRef.current = false;
    setSigningOut(false);
    // Land on the public homepage. ALWAYS hard-navigate, even when
    // already on "/" — a reload drops any in-memory admin data
    // (e.g. Weddings Coming Up state) and defeats bfcache resurrection.
    window.location.assign("/");
  }, [setStatusBoth, setOauthErrorBoth]);

  /** Freshest token; refresh first when expiry is near. */
  const freshToken = useCallback(async (): Promise<string> => {
    const supabase = browserClient();
    let s = sessionRef.current;
    if (supabase && s?.expires_at && s.expires_at * 1000 - Date.now() < 60_000) {
      const { data } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
      if (data.session) { s = data.session; sessionRef.current = data.session; }
    }
    return s?.access_token || "";
  }, []);

  const adminFetchRaw = useCallback(async (url: string, init: RequestInit = {}): Promise<Response> => {
    const attempt = async (token: string) => {
      const headers = new Headers(init.headers || {});
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return fetch(url, { ...init, headers, cache: "no-store" });
    };
    let r = await attempt(await freshToken());
    if (r.status === 401) {
      // Expired mid-action: refresh the session ONCE, retry ONCE, silently.
      const supabase = browserClient();
      const { data } = supabase
        ? await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }))
        : { data: { session: null } };
      if (data.session) {
        sessionRef.current = data.session;
        r = await attempt(data.session.access_token);
      }
      if (r.status === 401) {
        // Truly ended: plain line + Sign in, work on screen preserved.
        setSessionEnded(true);
      }
    }
    return r;
  }, [freshToken]);

  const adminFetch = useCallback(async (
    url: string, init: RequestInit = {}, fallbackError?: string
  ): Promise<JsonResult> => {
    try {
      const r = await adminFetchRaw(url, init);
      return await readJson(r, fallbackError);
    } catch {
      return {
        ok: false, status: 0, data: {},
        error: "Network error — check your connection and try again.",
      };
    }
  }, [adminFetchRaw]);

  const value: AuthContextValue = {
    status, email, checkError, notice, signingIn, signingOut, sessionEnded,
    signIn, signOut, retryCheck, adminFetch, adminFetchRaw,
  };

  // Auth notices live only on the typed admin addresses (§11.5),
  // where the gate card shows them. One exception: an OAuth error
  // return that lands elsewhere (e.g. a redirect-allowlist fallback
  // onto a public page or a guest invitation) shows its real reason
  // in a bar instead of failing silently. oauthError is set only
  // when error params were actually present in the return URL, so a
  // normal guest/public visit never sees this bar.
  const adminSurface = ["/admin", "/door", "/payments"].includes(pathname);
  const barNotice = oauthError && notice && !adminSurface ? notice : "";

  return (
    <AuthContext.Provider value={value}>
      {barNotice && (
        <div className="session-ended-bar" role="alert"><span>{barNotice}</span></div>
      )}
      {sessionEnded && status === "admin" && adminSurface && (
        <div className="session-ended-bar" role="alert">
          <span>{SESSION_ENDED}</span>
          <button className="btn btn-small" onClick={() => void signIn()} disabled={signingIn}>
            {signingIn ? "Opening Google…" : "Sign in"}
          </button>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}
