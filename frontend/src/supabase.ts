import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as
  | string
  | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  | string
  | undefined;

/**
 * Shown on auth screens when this deployment has no Supabase env vars.
 * The site must keep rendering without them — never throw at import time.
 */
export const SUPABASE_UNAVAILABLE_MESSAGE =
  "Accounts are not available on this deployment right now. Please try again later.";

function createSupabaseClient(): SupabaseClient | null {
  const url = supabaseUrl?.trim();
  const key = supabaseKey?.trim();
  if (!url || !key) return null;
  try {
    return createClient(url, key);
  } catch {
    return null;
  }
}

/**
 * Null when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY are unset or
 * invalid (e.g. a fresh Vercel/Vite deploy). Callers must guard before use
 * so a missing backend config degrades auth instead of blanking the site.
 */
export const supabase: SupabaseClient | null = createSupabaseClient();
export const isSupabaseConfigured = supabase !== null;
