import { useState, type FormEvent } from 'react'
import { KeyRound, Loader2, LogOut, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/FormField'
import { PageHeader } from '@/components/shared/PageHeader'
import { useAuth } from '@/context/auth-context'
import { supabase } from '@/lib/supabase'
import { errorMessage, formatDate } from '@/lib/utils'

export default function SettingsPage() {
  const { profile, session, signOut } = useAuth()
  const [current, setCurrent] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!current) errs.current = 'Enter your current password'
    if (pw.length < 10) errs.pw = 'Use at least 10 characters'
    if (pw !== pw2) errs.pw2 = 'Passwords do not match'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      // Re-verify the current password before changing it.
      const email = session?.user.email
      if (!email) throw new Error('No signed-in user')
      const { error: reauth } = await supabase.auth.signInWithPassword({ email, password: current })
      if (reauth) {
        setErrors({ current: 'Current password is incorrect' })
        return
      }
      const { error } = await supabase.auth.updateUser({ password: pw })
      if (error) throw error
      toast.success('Password changed')
      setCurrent('')
      setPw('')
      setPw2('')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Account" description="Your admin profile and security." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-5 text-primary" /> Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Name" value={profile?.full_name || '—'} />
            <Row label="Email" value={profile?.email ?? session?.user.email ?? '—'} />
            <Row label="Last sign-in" value={formatDate(session?.user.last_sign_in_at)} />
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">
              Admin accounts are added in the Supabase dashboard (see README → “Managing admins”). Public sign-up is disabled.
            </p>
            <Button variant="outline" onClick={() => void signOut()}>
              <LogOut /> Sign out
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-5 text-primary" /> Change password
            </CardTitle>
            <CardDescription>Use at least 10 characters.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-4" noValidate>
              <FormField label="Current password" htmlFor="cur" error={errors.current}>
                <Input id="cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
              </FormField>
              <FormField label="New password" htmlFor="npw" error={errors.pw}>
                <Input id="npw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
              </FormField>
              <FormField label="Confirm new password" htmlFor="npw2" error={errors.pw2}>
                <Input id="npw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
              </FormField>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Update password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}
