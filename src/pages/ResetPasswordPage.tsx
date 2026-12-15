import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/FormField'
import { Logo } from '@/components/shared/Logo'
import { useAuth } from '@/context/auth-context'
import { supabase } from '@/lib/supabase'
import { errorMessage } from '@/lib/utils'

export default function ResetPasswordPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (pw.length < 10) return setError('Use at least 10 characters.')
    if (pw !== pw2) return setError('Passwords do not match.')
    setBusy(true)
    setError(null)
    try {
      const { error: err } = await supabase.auth.updateUser({ password: pw })
      if (err) throw err
      toast.success('Password updated')
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Logo />
          <CardTitle className="mt-4">Choose a new password</CardTitle>
          <CardDescription>
            {loading ? 'Verifying link…' : session ? 'Enter your new password below.' : 'This reset link is invalid or has expired. Request a new one from the sign-in page.'}
          </CardDescription>
        </CardHeader>
        {session && (
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField label="New password" htmlFor="pw">
                <Input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
              </FormField>
              <FormField label="Confirm password" htmlFor="pw2" error={error ?? undefined}>
                <Input id="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
              </FormField>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Update password
              </Button>
            </form>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
