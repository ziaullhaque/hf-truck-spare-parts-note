// Only PUBLIC values belong here. Never put a service_role / secret key in VITE_* vars:
// everything prefixed with VITE_ is bundled into the browser JavaScript.
export const env = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '',
  supabaseKey: (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '',
  businessPhone: (import.meta.env.VITE_BUSINESS_PHONE as string | undefined)?.trim() ?? '',
}

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey)

/** Refuse obviously secret keys so they never get used from the browser by mistake. */
export function looksLikeSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  // Legacy JWT keys: decode payload and check role claim.
  const parts = key.split('.')
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      return payload?.role === 'service_role'
    } catch {
      return false
    }
  }
  return false
}

/** True when someone pasted a secret / service_role key into the publishable-key variable. */
export const usesSecretKey = isSupabaseConfigured && looksLikeSecretKey(env.supabaseKey)
