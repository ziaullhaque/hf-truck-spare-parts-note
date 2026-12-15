import { useMemo, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { VehicleModel } from '@/types/database'

/** Searchable multi-select of vehicle models, grouped by brand. */
export function CompatibilityPicker({
  models,
  value,
  onChange,
  brandId,
}: {
  models: VehicleModel[]
  value: string[]
  onChange: (ids: string[]) => void
  /** when set, only this brand's models are listed (already-selected ones stay as chips) */
  brandId?: string
}) {
  const [q, setQ] = useState('')
  const selected = useMemo(() => new Set(value), [value])

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const map = new Map<string, { brand: string; items: VehicleModel[] }>()
    for (const m of models) {
      if (brandId && m.brand_id !== brandId) continue
      const brand = m.brand?.name ?? 'Other'
      const hay = `${brand} ${m.name}`.toLowerCase()
      if (needle && !hay.includes(needle)) continue
      if (!map.has(brand)) map.set(brand, { brand, items: [] })
      map.get(brand)!.items.push(m)
    }
    return [...map.values()]
  }, [models, q, brandId])

  const byId = useMemo(() => new Map(models.map((m) => [m.id, m])), [models])

  function toggle(id: string) {
    onChange(selected.has(id) ? value.filter((v) => v !== id) : [...value, id])
  }
  function toggleBrand(items: VehicleModel[]) {
    const all = items.every((m) => selected.has(m.id))
    if (all) onChange(value.filter((v) => !items.some((m) => m.id === v)))
    else onChange([...new Set([...value, ...items.map((m) => m.id)])])
  }

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => {
            const m = byId.get(id)
            if (!m) return null
            return (
              <Badge key={id} variant="secondary" className="gap-1 py-1 pr-1 pl-2.5 text-xs">
                {m.brand?.name} {m.name}
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  className="rounded-full p-0.5 hover:bg-primary/10"
                  aria-label={`Remove ${m.name}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            )
          })}
        </div>
      )}
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search truck brand or model…" className="pl-9" />
      </div>
      <div className="max-h-72 overflow-y-auto rounded-lg border bg-slate-50/50">
        {models.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            No vehicle models yet. Add them under <strong>Vehicles</strong>.
          </p>
        ) : groups.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            {q ? `No models match “${q}”.` : 'This brand has no models yet. Add them under Vehicles.'}
          </p>
        ) : (
          groups.map((g) => {
            const allSel = g.items.every((m) => selected.has(m.id))
            return (
              <div key={g.brand} className="border-b last:border-0">
                <div className="sticky top-0 flex items-center justify-between bg-white/95 px-3 py-2 backdrop-blur">
                  <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">{g.brand}</span>
                  <button type="button" onClick={() => toggleBrand(g.items)} className="text-xs font-medium text-primary hover:underline">
                    {allSel ? 'Clear' : 'Select all'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1 p-2 sm:grid-cols-3">
                  {g.items.map((m) => {
                    const on = selected.has(m.id)
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => toggle(m.id)}
                        aria-pressed={on}
                        className={cn(
                          'flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-sm transition',
                          on ? 'border-royal bg-royal/5 text-royal' : 'border-transparent bg-white hover:border-slate-200',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded border',
                            on ? 'border-royal bg-royal text-white' : 'border-slate-300',
                          )}
                        >
                          {on && <Check className="size-3" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{m.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
