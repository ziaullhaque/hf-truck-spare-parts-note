import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('size-9', className)} aria-hidden="true">
      <rect width="48" height="48" rx="11" fill="currentColor" className="text-brand-gold" />
      <g fill="none" stroke="#0f1f45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 30V18h18v12" />
        <path d="M26 22h7l6 6v2h-13" />
        <circle cx="15" cy="33" r="3.5" fill="#0f1f45" />
        <circle cx="33" cy="33" r="3.5" fill="#0f1f45" />
      </g>
    </svg>
  )
}

export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <div className="leading-tight">
          <div className={cn('text-[15px] font-extrabold tracking-tight', dark ? 'text-white' : 'text-primary')}>
            HF TRUCK
          </div>
          <div className={cn('text-[10px] font-semibold tracking-[0.2em]', dark ? 'text-sidebar-muted' : 'text-muted-foreground')}>
            SPARE PARTS
          </div>
        </div>
      )}
    </div>
  )
}
