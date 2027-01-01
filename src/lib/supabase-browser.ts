"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * THE browser Supabase client — one singleton for the whole site (§9.2/C2).
 * Every page used to create its own client; multiple auth clients compete
 * over the same stored session and refresh, which is how Admin kept
 * feeling signed out. Now the root AuthProvider owns this one instance.
 *
 * Explicit options: session persisted in local storage (survives refresh,
 * tab close and reopen), silent auto-refresh before expiry, OAuth return
 * detection on. The storage key is deliberately NOT set: supabase-js
 * derives the existing default key from the project URL, and changing it
 * would sign Admin out on deploy — the exact complaint being fixed.
 */
let client: SupabaseClient | null = null;
let tried = false;

export function browserClient(): SupabaseClient | null {
  if (client) return client;
  if (tried) return null;
  tried = true;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    return client;
  } catch {
    return null;
  }
}
