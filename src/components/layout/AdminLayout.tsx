import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ExternalLink, LogOut, Menu, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Logo } from '@/components/shared/Logo'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav'

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
              isActive
                ? 'bg-white text-primary shadow-sm'
                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              <item.icon className={cn('size-[18px] shrink-0', isActive ? 'text-primary' : 'text-sidebar-muted group-hover:text-white')} />
              <span className="flex-1 whitespace-nowrap">{item.label}</span>
              <span
                lang="bn"
                className={cn('text-[11px]', isActive ? 'text-primary/60' : 'text-sidebar-muted/70')}
              >
                {item.labelBn}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, signOut } = useAuth()
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center px-5">
        <Link to="/admin" onClick={onNavigate}>
          <Logo dark />
        </Link>
      </div>
      <div className="px-3 pb-4">
        <Button asChild className="w-full bg-royal font-semibold text-white hover:bg-royal/90">
          <Link to="/admin/products/new" onClick={onNavigate}>
            <Plus /> Add product
          </Link>
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <p className="px-6 pb-2 text-[10px] font-semibold tracking-[0.18em] text-sidebar-muted uppercase">Manage</p>
        <SidebarNav onNavigate={onNavigate} />
      </div>
      <div className="space-y-1 border-t border-sidebar-border p-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
        >
          <ExternalLink className="size-4" /> View website
        </a>
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold text-white uppercase">
            {(profile?.full_name || profile?.email || '?').slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{profile?.full_name || 'Admin'}</p>
            <p className="truncate text-xs text-sidebar-muted">{profile?.email}</p>
          </div>
          <button
            onClick={() => void signOut()}
            className="rounded-md p-1.5 text-sidebar-muted transition hover:bg-sidebar-accent hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function AdminLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const current = NAV_ITEMS.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarBody />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0 text-white [&>button]:text-white">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main admin navigation</SheetDescription>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-white/85 px-4 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </Button>
          <Logo compact />
          <span className="truncate font-semibold text-slate-800">{current?.label ?? 'HF Truck'}</span>
          <Button asChild size="icon-sm" className="ml-auto" aria-label="Add product">
            <Link to="/admin/products/new">
              <Plus />
            </Link>
          </Button>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
