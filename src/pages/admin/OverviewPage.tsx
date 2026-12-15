import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Building2, Car, EyeOff, ImageOff, Package, Plus, Tags, Tag, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/shared/ErrorState'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { ProductImage } from '@/components/products/ProductImage'
import { PriceTag } from '@/components/products/ProductCard'
import { useAuth } from '@/context/auth-context'
import { qk } from '@/hooks/useLookups'
import { getAdminOverview, listRecentProducts } from '@/lib/api/products'

function Stat({ label, labelBn, value, icon: Icon, to }: { label: string; labelBn: string; value?: number; icon: LucideIcon; to: string }) {
  return (
    <Link to={to} className="group rounded-2xl border bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-royal/30 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-slate-600">{label}</p>
          <p lang="bn" className="text-xs text-muted-foreground">
            {labelBn}
          </p>
        </div>
        <div className="flex size-11 items-center justify-center rounded-xl bg-royal/10 text-royal transition group-hover:bg-royal group-hover:text-white">
          <Icon className="size-5" />
        </div>
      </div>
      {value === undefined ? (
        <Skeleton className="mt-3 h-9 w-16" />
      ) : (
        <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">{value.toLocaleString()}</p>
      )}
    </Link>
  )
}

export default function OverviewPage() {
  const { profile } = useAuth()
  const overview = useQuery({ queryKey: qk.overview, queryFn: getAdminOverview })
  const recent = useQuery({ queryKey: [...qk.products, 'recent'], queryFn: () => listRecentProducts(6) })
  const o = overview.data

  return (
    <>
      <PageHeader
        title={`Assalamu Alaikum${profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}`}
        description="Your digital spare parts notebook."
        actions={
          <Button asChild size="lg" className="bg-royal hover:bg-royal/90">
            <Link to="/admin/products/new">
              <Plus /> Add new product
            </Link>
          </Button>
        }
      />

      {overview.isError ? (
        <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Saved products" labelBn="সংরক্ষিত পণ্য" value={o?.products} icon={Package} to="/admin/products" />
          <Stat label="Categories" labelBn="ক্যাটাগরি" value={o?.categories} icon={Tags} to="/admin/categories" />
          <Stat label="Companies" labelBn="কোম্পানি" value={o?.companies} icon={Building2} to="/admin/companies" />
          <Stat label="Vehicle models" labelBn="গাড়ির মডেল" value={o?.models} icon={Car} to="/admin/vehicles" />
        </div>
      )}

      {o && (o.noImage > 0 || o.noPrice > 0 || o.hidden > 0) && (
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {o.noImage > 0 && (
            <span className="flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-slate-600">
              <ImageOff className="size-4 text-amber-600" /> {o.noImage} without photo
            </span>
          )}
          {o.noPrice > 0 && (
            <span className="flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-slate-600">
              <Tag className="size-4 text-amber-600" /> {o.noPrice} without price
            </span>
          )}
          {o.hidden > 0 && (
            <span className="flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-slate-600">
              <EyeOff className="size-4 text-slate-500" /> {o.hidden} hidden from website
            </span>
          )}
        </div>
      )}

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recently updated</CardTitle>
          <Button asChild variant="ghost" size="sm" className="text-royal hover:text-royal">
            <Link to="/admin/products">
              All products <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="px-2 sm:px-5">
          {recent.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : recent.isError ? (
            <ErrorState error={recent.error} onRetry={() => void recent.refetch()} />
          ) : recent.data?.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Your notebook is empty"
              description="Add your first spare part — name, part number, price and a photo."
              action={
                <Button asChild>
                  <Link to="/admin/products/new">
                    <Plus /> Add product
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y">
              {recent.data!.map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}/edit`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-slate-50">
                    <ProductImage path={p.image_path} alt={p.name} className="size-12 shrink-0 rounded-lg border" imgClassName="p-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.part_number && <span className="font-mono">#{p.part_number} · </span>}
                        {[p.company?.name, p.category?.name].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    {!p.is_published && <EyeOff className="size-4 text-muted-foreground" aria-label="Hidden" />}
                    <PriceTag price={p.price} className="text-sm" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  )
}
