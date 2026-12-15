import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { AdminProfile } from '@/types/database'

export interface AuthState {
  session: Session | null
  profile: AdminProfile | null
  /** true while the session or admin profile is still being resolved */
  loading: boolean
  isAdmin: boolean
  profileError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
