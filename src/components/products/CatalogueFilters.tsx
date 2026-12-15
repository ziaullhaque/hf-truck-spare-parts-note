import { useEffect, useState } from 'react'
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useBrands, useCategories, useCompanies, useModels } from '@/hooks/useLookups'
import type { CatalogueParams } from '@/hooks/useCatalogueParams'
import { SORT_OPTIONS, type SortOption } from '@/lib/api/products'
import { cn } from '@/lib/utils'

const ALL = '__all__'

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: { value: string; label: string }[]
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
      <SelectTrigger className={cn('h-10 bg-white', value && 'border-royal/40 bg-royal/5 text-royal')} aria-label={placeholder}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Search box + Company / Category / Vehicle brand / Vehicle model filters + sort + grid/list toggle. */
export function CatalogueFilters({
  state,
  update,
  activeFilters,
  showViewToggle = true,
}: {
  state: CatalogueParams
  update: (patch: Partial<CatalogueParams>) => void
  activeFilters: number
  showViewToggle?: boolean
}) {
  const companies = useCompanies()
  const categories = useCategories()
  const brands = useBrands()
  const models = useModels()
  const [open, setOpen] = useState(activeFilters > 0)

  // Local text so typing feels instant; pushed to the URL after a short pause.
  const [text, setText] = useState(state.q)
  useEffect(() => {
    const t = setTimeout(() => {
      if (text !== state.q) update({ q: text })
    }, 300)
    return () => clearTimeout(t)
  }, [text, state.q, update])

  const modelOptions = (models.data ?? [])
    .filter((m) => !state.brand || m.brand_id === state.brand)
    .map((m) => ({ value: m.id, label: `${m.brand?.name ?? ''} ${m.name}`.trim() }))

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400" />
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search name, part no., company, vehicle… (যেমন: ব্রেক, 1615)"
            className="h-12 rounded-xl border-slate-200 bg-white pr-10 pl-11 text-base shadow-xs"
            aria-label="Search parts"
            type="search"
            enterKeyHint="search"
          />
          {text && (
            <button
              onClick={() => {
                setText('')
                update({ q: '' })
              }}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <Select value={state.sort} onValueChange={(v) => update({ sort: v as SortOption })}>
            <SelectTrigger className="h-12 flex-1 rounded-xl bg-white md:w-52 md:flex-none" aria-label="Sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className={cn('h-12 rounded-xl bg-white px-4', open && 'border-royal/40 text-royal')}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            <SlidersHorizontal /> <span className="hidden sm:inline">Filters</span>
            {activeFilters > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-royal text-[11px] text-white">{activeFilters}</span>
            )}
          </Button>
          {showViewToggle && (
            <div className="hidden rounded-xl border bg-white p-1 sm:flex" role="group" aria-label="View">
              {(['grid', 'list'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => update({ view: v })}
                  aria-pressed={state.view === v}
                  aria-label={v === 'grid' ? 'Card view' : 'List view'}
                  className={cn(
                    'flex size-10 items-center justify-center rounded-lg transition',
                    state.view === v ? 'bg-primary text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100',
                  )}
                >
                  {v === 'grid' ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={cn('grid transition-all duration-300', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
        <div className="min-h-0 overflow-hidden">
          <div className="grid gap-2 rounded-xl border bg-white/70 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect
              value={state.company}
              onChange={(company) => update({ company })}
              placeholder="All companies"
              options={(companies.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
            />
            <FilterSelect
              value={state.category}
              onChange={(category) => update({ category })}
              placeholder="All categories"
              options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name_bn ? `${c.name} · ${c.name_bn}` : c.name }))}
            />
            <FilterSelect
              value={state.brand}
              onChange={(brand) => update({ brand, model: '' })}
              placeholder="All vehicle brands"
              options={(brands.data ?? []).map((b) => ({ value: b.id, label: b.name }))}
            />
            <FilterSelect value={state.model} onChange={(model) => update({ model })} placeholder="All vehicle models" options={modelOptions} />
          </div>
          {activeFilters > 0 && (
            <div className="mt-2 flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => update({ company: '', category: '', brand: '', model: '' })}>
                <X /> Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
