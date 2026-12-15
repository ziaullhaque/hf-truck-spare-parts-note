import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Logo } from '@/components/shared/Logo'
import { useAuth } from '@/context/auth-context'
import { supabase } from '@/lib/supabase'
import { errorMessage } from '@/lib/utils'

export default function LoginPage() {
  const { signIn, session, isAdmin, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<'login' | 'reset'>('login')

  useEffect(() => {
    if (!loading && session && isAdmin) navigate(from, { replace: true })
  }, [loading, session, isAdmin, from, navigate])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
        // Redirect happens in the effect once the admin profile is verified.
        // A signed-in non-admin will see the "Admin access required" screen.
        navigate(from, { replace: true })
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        })
        if (err) throw err
        toast.success('If that email belongs to an admin, a reset link has been sent.')
        setMode('login')
      }
    } catch (err) {
      const msg = errorMessage(err)
      setError(msg.includes('Invalid login credentials') ? 'Incorrect email or password.' : msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-sidebar p-12 text-white lg:flex lg:flex-col">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #fff 0 2px, transparent 2px 22px), repeating-linear-gradient(-45deg, #fff 0 2px, transparent 2px 22px)',
          }}
        />
        <Logo dark />
        <div className="relative mt-auto max-w-md">
          <p className="text-sm font-semibold tracking-[0.2em] text-brand-gold uppercase">Catalogue Management</p>
          <h1 className="mt-3 text-4xl leading-tight font-bold">Every truck part, organised and easy to find.</h1>
          <p lang="bn" className="mt-4 text-lg text-sidebar-foreground/80">
            ট্রাকের প্রতিটি পার্টস — সাজানো, খুঁজে পাওয়া সহজ।
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-gradient-to-b from-white to-slate-50 p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{mode === 'login' ? 'Admin sign in' : 'Reset password'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'login'
              ? 'Only authorised staff can manage the catalogue.'
              : 'Enter your admin email and we will send a reset link.'}
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="h-10 pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            {mode === 'login' && (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => {
                      setMode('reset')
                      setError(null)
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    className="h-10 pr-10 pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="h-10 w-full"
              disabled={busy || !email || (mode === 'login' && !password)}
            >
              {busy && <Loader2 className="animate-spin" />}
              {mode === 'login' ? 'Sign in' : 'Send reset link'}
            </Button>
            {mode === 'reset' && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMode('login')}>
                Back to sign in
              </Button>
            )}
          </form>
          <p className="mt-8 text-center text-xs text-muted-foreground">
            New accounts are created by the owner only. <Link to="/" className="text-primary hover:underline">Browse the catalogue</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
