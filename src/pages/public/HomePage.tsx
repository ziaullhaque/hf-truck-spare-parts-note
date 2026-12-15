import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Building2, Car, MapPin, Search, Tags } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/shared/ErrorState'
import { LogoMark } from '@/components/shared/Logo'
import { ProductCard } from '@/components/products/ProductCard'
import { qk, useBrands, useCategories, useCompanies, useModels } from '@/hooks/useLookups'
import { getCatalogueCounts, searchProducts } from '@/lib/api/products'
import { BUSINESS } from '@/lib/business'
import { cn } from '@/lib/utils'

function SectionTitle({ icon: Icon, title, titleBn, to }: { icon: typeof Tags; title: string; titleBn: string; to?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-royal/10 text-royal">
          <Icon className="size-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
          <p lang="bn" className="text-sm text-muted-foreground">
            {titleBn}
          </p>
        </div>
      </div>
      {to && (
        <Button asChild variant="ghost" size="sm" className="text-royal hover:text-royal">
          <Link to={to}>
            View all <ArrowRight />
          </Link>
        </Button>
      )}
    </div>
  )
}

const Count = ({ n }: { n: number | undefined }) => (
  <span className="text-xs text-muted-foreground tabular-nums">{n === undefined ? '' : `${n} part${n === 1 ? '' : 's'}`}</span>
)

export default function HomePage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const companies = useCompanies()
  const categories = useCategories()
  const brands = useBrands()
  const models = useModels()
  const counts = useQuery({ queryKey: qk.counts, queryFn: getCatalogueCounts })
  const latest = useQuery({
    queryKey: ['latest-parts'],
    queryFn: () => searchProducts({ sort: 'newest', pageSize: 8, publishedOnly: true }),
  })
  const c = counts.data

  function onSearch(e: FormEvent) {
    e.preventDefault()
    navigate(q.trim() ? `/parts?q=${encodeURIComponent(q.trim())}` : '/parts')
  }

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-white">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-royal/40 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-16 sm:pb-20">
          <LogoMark className="mx-auto size-16 shadow-lg shadow-black/20" />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">{BUSINESS.name}</h1>
          <p className="mt-2 text-base text-blue-100/90 sm:text-lg">
            {BUSINESS.altName} · <span lang="bn">{BUSINESS.nameBn}</span>
          </p>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-blue-100/70">
            <MapPin className="size-4" /> {BUSINESS.location}
          </p>

          <form onSubmit={onSearch} className="mx-auto mt-8 flex max-w-2xl gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-black/25">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                type="search"
                enterKeyHint="search"
                placeholder="Search part name, part number, vehicle…"
                aria-label="Search parts"
                className="h-12 w-full rounded-xl bg-transparent pr-2 pl-11 text-base text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <Button type="submit" className="h-12 rounded-xl bg-royal px-5 text-base hover:bg-royal/90 sm:px-7">
              Search
            </Button>
          </form>
          <p className="mt-4 text-sm text-blue-100/70">
            {c ? (
              <>
                <strong className="text-white">{c.total.toLocaleString()}</strong> parts in the notebook
              </>
            ) : (
              ' '
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 sm:py-14">
        {counts.isError && <ErrorState error={counts.error} onRetry={() => void counts.refetch()} />}

        {/* Companies */}
        <section>
          <SectionTitle icon={Building2} title="Browse by Company" titleBn="কোম্পানি অনুযায়ী" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
            {companies.isLoading
              ? Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
              : (companies.data ?? []).map((co) => (
                  <Link
                    key={co.id}
                    to={`/parts?company=${co.id}`}
                    className="group flex flex-col justify-between rounded-2xl border bg-white p-4 transition hover:-translate-y-0.5 hover:border-royal/40 hover:shadow-md"
                  >
                    <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white transition group-hover:bg-royal">
                      {co.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="leading-tight font-semibold text-slate-900">{co.name}</p>
                      <Count n={c ? (c.companies[co.id] ?? 0) : undefined} />
                    </div>
                  </Link>
                ))}
          </div>
        </section>

        {/* Categories */}
        <section>
          <SectionTitle icon={Tags} title="Browse by Category" titleBn="ক্যাটাগরি অনুযায়ী" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {categories.isLoading
              ? Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
              : (categories.data ?? []).map((k) => (
                  <Link
                    key={k.id}
                    to={`/parts?category=${k.id}`}
                    className="group flex items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-3 transition hover:border-royal/40 hover:bg-royal/[0.03] hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-royal">{k.name}</p>
                      {k.name_bn && (
                        <p lang="bn" className="truncate text-xs text-muted-foreground">
                          {k.name_bn}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums group-hover:bg-royal/10 group-hover:text-royal">
                      {c ? (c.categories[k.id] ?? 0) : '–'}
                    </span>
                  </Link>
                ))}
          </div>
        </section>

        {/* Vehicles */}
        <section>
          <SectionTitle icon={Car} title="Browse by Vehicle" titleBn="গাড়ি অনুযায়ী" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {brands.isLoading
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
              : (brands.data ?? []).map((b) => {
                  const list = (models.data ?? []).filter((m) => m.brand_id === b.id)
                  return (
                    <div key={b.id} className="rounded-2xl border bg-white p-4">
                      <Link to={`/parts?brand=${b.id}`} className="group flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/5 text-primary">
                            <Car className="size-5" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 group-hover:text-royal">{b.name}</p>
                            <Count n={c ? (c.brands[b.id] ?? 0) : undefined} />
                          </div>
                        </div>
                        <ArrowRight className="size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-royal" />
                      </Link>
                      {list.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
                          {list.map((m) => {
                            const n = c?.models[m.id] ?? 0
                            return (
                              <Link
                                key={m.id}
                                to={`/parts?brand=${b.id}&model=${m.id}`}
                                className={cn(
                                  'rounded-lg border px-2.5 py-1 text-sm font-medium transition hover:border-royal hover:bg-royal hover:text-white',
                                  n === 0 ? 'text-slate-500' : 'text-slate-800',
                                )}
                              >
                                {m.name}
                                {n > 0 && <span className="ml-1 text-xs opacity-60">{n}</span>}
                              </Link>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
          </div>
        </section>

        {/* Latest */}
        <section>
          <SectionTitle icon={Search} title="Recently Added Parts" titleBn="নতুন যোগ করা পার্টস" to="/parts" />
          {latest.isError ? (
            <ErrorState error={latest.error} onRetry={() => void latest.refetch()} />
          ) : latest.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
              ))}
            </div>
          ) : (latest.data?.rows.length ?? 0) === 0 ? (
            <p className="rounded-2xl border border-dashed bg-white py-12 text-center text-muted-foreground">No parts have been added yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {latest.data!.rows.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
