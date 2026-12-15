import { Link, NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, LogIn, MapPin, Phone } from 'lucide-react'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { BUSINESS } from '@/lib/business'
import { cn } from '@/lib/utils'

export function PublicLayout() {
  const { isAdmin } = useAuth()
  const link = ({ isActive }: { isActive: boolean }) =>
    cn('rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white')
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-primary text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link to="/" className="mr-2 shrink-0" aria-label="Home">
            <Logo dark />
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={link}>
              Home
            </NavLink>
            <NavLink to="/parts" className={link}>
              All Parts
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {BUSINESS.phone && (
              <a href={`tel:${BUSINESS.phone}`} className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 md:flex">
                <Phone className="size-4" /> {BUSINESS.phone}
              </a>
            )}
            <Button asChild size="sm" variant="secondary" className="bg-white/10 text-white hover:bg-white/20">
              <Link to={isAdmin ? '/admin' : '/login'} aria-label={isAdmin ? 'Admin panel' : 'Admin login'}>
                {isAdmin ? <LayoutDashboard /> : <LogIn />}
                <span className="hidden sm:inline">{isAdmin ? 'Admin' : 'Admin login'}</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="no-print border-t bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Logo compact />
            <div>
              <p className="font-semibold text-slate-900">{BUSINESS.name}</p>
              <p className="text-muted-foreground">{BUSINESS.altName}</p>
            </div>
          </div>
          <div className="space-y-1 text-muted-foreground sm:text-right">
            <p className="flex items-center gap-1.5 sm:justify-end">
              <MapPin className="size-4 text-royal" /> {BUSINESS.location} · <span lang="bn">{BUSINESS.locationBn}</span>
            </p>
            {BUSINESS.phone && (
              <a href={`tel:${BUSINESS.phone}`} className="flex items-center gap-1.5 hover:text-primary sm:justify-end">
                <Phone className="size-4 text-royal" /> {BUSINESS.phone}
              </a>
            )}
            <p className="text-xs">© {new Date().getFullYear()} {BUSINESS.name}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
