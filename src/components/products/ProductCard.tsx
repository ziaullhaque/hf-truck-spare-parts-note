import { Link } from 'react-router-dom'
import { Car, EyeOff } from 'lucide-react'
import { AvailabilityBadge } from '@/components/shared/AvailabilityBadge'
import { ProductImage } from '@/components/products/ProductImage'
import { compatLabels } from '@/lib/api/products'
import { cn, formatPrice } from '@/lib/utils'
import type { ProductWithRelations } from '@/types/database'

export function PriceTag({ price, className }: { price: number | null; className?: string }) {
  return price === null ? (
    <span className={cn('text-sm font-medium text-muted-foreground', className)}>Ask for price</span>
  ) : (
    <span className={cn('font-bold text-primary tabular-nums', className)}>{formatPrice(price)}</span>
  )
}

function Fits({ p, max = 3 }: { p: ProductWithRelations; max?: number }) {
  const fits = compatLabels(p)
  if (fits.length === 0 && !p.vehicle_brand) return null
  const shown = fits.length ? fits.slice(0, max).join(', ') + (fits.length > max ? ` +${fits.length - max}` : '') : p.vehicle_brand!.name
  return (
    <p className="flex items-start gap-1 text-xs text-slate-600">
      <Car className="mt-0.5 size-3.5 shrink-0 text-royal" />
      <span className="line-clamp-1">{shown}</span>
    </p>
  )
}

export function ProductCard({ p }: { p: ProductWithRelations }) {
  return (
    <Link
      to={`/parts/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-royal/30 hover:shadow-lg hover:shadow-royal/5 focus-visible:ring-2 focus-visible:ring-royal focus-visible:outline-none"
    >
      <div className="relative">
        <ProductImage path={p.image_path} alt={p.name} className="aspect-[4/3]" imgClassName="p-3 transition-transform duration-300 group-hover:scale-105" />
        {p.availability !== 'unknown' && <AvailabilityBadge value={p.availability} className="absolute top-2.5 left-2.5 shadow-sm" />}
        {!p.is_published && (
          <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
            <EyeOff className="size-3" /> Hidden
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 border-t border-slate-100 p-3.5">
        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-muted-foreground">
          {p.company && <span className="text-royal">{p.company.name}</span>}
          {p.company && p.category && <span>·</span>}
          {p.category && <span>{p.category.name}</span>}
        </div>
        <h3 className="line-clamp-2 leading-snug font-semibold text-slate-900 group-hover:text-primary">{p.name}</h3>
        {p.name_bn && (
          <p lang="bn" className="-mt-1 line-clamp-1 text-sm text-slate-500">
            {p.name_bn}
          </p>
        )}
        {p.part_number && (
          <p className="w-fit rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">#{p.part_number}</p>
        )}
        <Fits p={p} />
        <div className="mt-auto pt-1.5">
          <PriceTag price={p.price} className="text-lg" />
        </div>
      </div>
    </Link>
  )
}

export function ProductRow({ p }: { p: ProductWithRelations }) {
  return (
    <Link
      to={`/parts/${p.id}`}
      className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-2.5 transition hover:border-royal/30 hover:shadow-md sm:gap-4 sm:p-3"
    >
      <ProductImage path={p.image_path} alt={p.name} className="size-16 shrink-0 rounded-lg sm:size-20" imgClassName="p-1" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <h3 className="truncate font-semibold text-slate-900 group-hover:text-primary">{p.name}</h3>
          {p.name_bn && (
            <span lang="bn" className="truncate text-sm text-slate-500">
              {p.name_bn}
            </span>
          )}
          {!p.is_published && <EyeOff className="size-3.5 text-muted-foreground" aria-label="Hidden" />}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {p.part_number && <span className="font-mono text-slate-700">#{p.part_number}</span>}
          {p.part_number && (p.company || p.category) && ' · '}
          {[p.company?.name, p.category?.name].filter(Boolean).join(' · ')}
        </p>
        <Fits p={p} max={5} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <PriceTag price={p.price} />
        {p.availability !== 'unknown' && <AvailabilityBadge value={p.availability} className="hidden sm:inline-flex" />}
      </div>
    </Link>
  )
}
