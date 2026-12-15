import { CircleCheck, CircleHelp, CircleX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { availabilityLabel, type Availability } from '@/types/database'

const look: Record<Availability, { variant: 'success' | 'danger' | 'muted'; icon: typeof CircleCheck }> = {
  available: { variant: 'success', icon: CircleCheck },
  not_available: { variant: 'danger', icon: CircleX },
  unknown: { variant: 'muted', icon: CircleHelp },
}

/** Informational availability note — not stock. */
export function AvailabilityBadge({ value, className }: { value: Availability; className?: string }) {
  const { variant, icon: Icon } = look[value]
  return (
    <Badge variant={variant} className={className}>
      <Icon /> {availabilityLabel(value)}
    </Badge>
  )
}
