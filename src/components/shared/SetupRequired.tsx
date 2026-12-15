import { Database, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/shared/Logo'

export function SetupRequired({ secretKey = false }: { secretKey?: boolean }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 p-4">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <Logo />
          <CardTitle className="mt-4 flex items-center gap-2 text-xl">
            <Database className="size-5 text-primary" /> {secretKey ? 'Unsafe key detected' : 'Connect Supabase to continue'}
          </CardTitle>
          <CardDescription>
            {secretKey ? (
              <span className="font-medium text-red-700">
                VITE_SUPABASE_PUBLISHABLE_KEY contains a SECRET / service_role key. It would bypass all security rules, so the
                app will not start. Replace it with the publishable key and rotate the secret key in Supabase.
              </span>
            ) : (
              'The app is built, but it does not know which Supabase project to use yet.'
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <ol className="list-decimal space-y-2 pl-5 text-slate-700">
            <li>
              Copy <code className="rounded bg-slate-100 px-1.5 py-0.5">.env.example</code> to{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">.env.local</code>.
            </li>
            <li>
              Fill in <code className="rounded bg-slate-100 px-1.5 py-0.5">VITE_SUPABASE_URL</code> and{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">VITE_SUPABASE_PUBLISHABLE_KEY</code> from Supabase →
              Project Settings → API Keys.
            </li>
            <li>Restart the dev server. On Netlify, add the same two variables and redeploy.</li>
          </ol>
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
            Use the <strong>publishable</strong> key only. Never put the secret / service_role key in the frontend.
          </p>
          <a
            href="https://supabase.com/dashboard/project/_/settings/api-keys"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Open Supabase API settings <ExternalLink className="size-3.5" />
          </a>
        </CardContent>
      </Card>
    </div>
  )
}
