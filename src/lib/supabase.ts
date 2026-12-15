import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, usesSecretKey } from '@/lib/env'

export const PRODUCT_IMAGES_BUCKET = 'product-images'

export const supabase: SupabaseClient = createClient(
  env.supabaseUrl || 'http://localhost:54321',
  // A secret key would bypass Row Level Security, so it is never handed to the client.
  usesSecretKey ? 'blocked-secret-key' : env.supabaseKey || 'missing-key',
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
)

export function publicImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl
}
