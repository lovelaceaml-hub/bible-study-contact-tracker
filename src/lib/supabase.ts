import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** True when both Supabase env vars are present — turns on real team sync. */
export const SUPABASE_ENABLED = Boolean(url && anon)

/** Shared browser client, or null in single-device mode. */
export const supabase: SupabaseClient | null = SUPABASE_ENABLED
  ? createClient(url!, anon!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
