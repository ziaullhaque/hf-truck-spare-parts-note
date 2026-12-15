import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FullPageLoader } from '@/components/shared/FullPageLoader'
import { useAuth } from '@/context/auth-context'

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, loading, isAdmin, profile, profileError, signOut, refreshProfile } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageLoader label="Checking access…" />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto mb-4 size-10 text-amber-500" />
          <h1 className="text-lg font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {profileError
              ? `Could not verify your admin access: ${profileError}`
              : profile && !profile.is_active
                ? 'Your admin account has been deactivated. Contact the owner.'
                : `${session.user.email} is signed in but is not registered as an administrator.`}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {profileError && (
              <Button variant="outline" onClick={() => void refreshProfile()}>
                Retry
              </Button>
            )}
            <Button onClick={() => void signOut()}>Sign out</Button>
          </div>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
