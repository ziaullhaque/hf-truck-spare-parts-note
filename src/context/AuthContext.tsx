import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { isSupabaseConfigured } from '@/lib/env'
import type { AdminProfile } from '@/types/database'
import { AuthContext, type AuthState } from './auth-context'

async function fetchProfile(userId: string): Promise<AdminProfile | null> {
  const { data, error } = await supabase
    .from('admin_profiles')
    .select('id,email,full_name,role,is_active')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data as AdminProfile | null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured)
  // Profile is tagged with the user id it was loaded for, so a stale/missing profile
  // is never mistaken for "not an admin" while it is still loading.
  const [profileState, setProfileState] = useState<{
    uid: string | null
    profile: AdminProfile | null
    error: string | null
  }>({ uid: null, profile: null, error: null })

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setSessionLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id ?? null

  const loadProfile = useCallback(async (uid: string | null) => {
    if (!uid) {
      setProfileState({ uid: null, profile: null, error: null })
      return
    }
    try {
      const p = await fetchProfile(uid)
      setProfileState({ uid, profile: p, error: null })
    } catch (e) {
      setProfileState({ uid, profile: null, error: e instanceof Error ? e.message : 'Could not load admin profile' })
    }
  }, [])

  useEffect(() => {
    // Deferred so the state update happens outside the effect body.
    const t = setTimeout(() => void loadProfile(userId), 0)
    return () => clearTimeout(t)
  }, [userId, loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfileState({ uid: null, profile: null, error: null })
  }, [])

  const value = useMemo<AuthState>(() => {
    const current = profileState.uid === userId
    const profile = current ? profileState.profile : null
    return {
      session,
      profile,
      loading: sessionLoading || (userId !== null && !current),
      isAdmin: Boolean(profile?.is_active),
      profileError: current ? profileState.error : null,
      signIn,
      signOut,
      refreshProfile: () => loadProfile(userId),
    }
  }, [session, profileState, sessionLoading, userId, signIn, signOut, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
