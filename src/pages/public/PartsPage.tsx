import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PackageSearch, X } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { Pagination } from '@/components/shared/Pagination'
import { CatalogueFilters } from '@/components/products/CatalogueFilters'
import { ProductCard, ProductRow } from '@/components/products/ProductCard'
import { useBrands, useCategories, useCompanies, useModels } from '@/hooks/useLookups'
import { useCatalogueParams } from '@/hooks/useCatalogueParams'
import { searchProducts } from '@/lib/api/products'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24

export default function PartsPage() {
  const { state, update, activeFilters } = useCatalogueParams()
  const companies = useCompanies()
  const categories = useCategories()
  const brands = useBrands()
  const models = useModels()

  const query = useMemo(
    () => ({
      search: state.q,
      companyId: state.company,
      categoryId: state.category,
      brandId: state.brand,
      modelId: state.model,
      sort: state.sort,
      publishedOnly: true,
      page: state.page,
      pageSize: PAGE_SIZE,
    }),
    [state],
  )
  const result = useQuery({ queryKey: ['parts', query], queryFn: () => searchProducts(query), placeholderData: keepPreviousData })
  const total = result.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // Heading reflects what the visitor is browsing (e.g. a category page).
  const category = categories.data?.find((c) => c.id === state.category)
  const company = companies.data?.find((c) => c.id === state.company)
  const brand = brands.data?.find((b) => b.id === state.brand)
  const model = models.data?.find((m) => m.id === state.model)
  const title = model
    ? `${model.brand?.name ?? ''} ${model.name}`.trim()
    : category?.name ?? company?.name ?? (brand ? `${brand.name} parts` : 'All Parts')
  const subtitle = category?.name_bn ?? (model || brand ? 'Parts that fit this vehicle' : company ? 'Parts from this company' : 'Complete spare parts notebook')

  const chips = [
    company && { key: 'company', label: company.name },
    category && { key: 'category', label: category.name },
    brand && { key: 'brand', label: brand.name },
    model && { key: 'model', label: model.name },
  ].filter(Boolean) as { key: 'company' | 'category' | 'brand' | 'model'; label: string }[]

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p lang={category?.name_bn ? 'bn' : undefined} className="mt-1 text-muted-foreground">
          {subtitle}
        </p>
      </div>

      <CatalogueFilters state={state} update={update} activeFilters={activeFilters} />

      <div className="mt-4 flex min-h-8 flex-wrap items-center gap-2">
        <p className="mr-1 text-sm text-muted-foreground">
          {result.data ? `${total.toLocaleString()} part${total === 1 ? '' : 's'}` : ' '}
          {state.q && result.data ? ` for “${state.q}”` : ''}
        </p>
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => update(c.key === 'brand' ? { brand: '', model: '' } : { [c.key]: '' })}
            className="flex items-center gap-1 rounded-full bg-royal/10 px-2.5 py-1 text-xs font-medium text-royal transition hover:bg-royal/20"
          >
            {c.label} <X className="size-3" />
          </button>
        ))}
      </div>

      <div className="mt-3">
        {result.isError ? (
          <ErrorState error={result.error} onRetry={() => void result.refetch()} />
        ) : result.isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
            ))}
          </div>
        ) : total === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No parts found"
            description="Try a shorter search, a different spelling, or clear the filters."
            action={
              (state.q || activeFilters > 0) && (
                <Button variant="outline" onClick={() => update({ q: '', company: '', category: '', brand: '', model: '' })}>
                  Clear search & filters
                </Button>
              )
            }
          />
        ) : state.view === 'list' ? (
          <div className={cn('space-y-2', result.isFetching && 'opacity-70')}>
            {result.data!.rows.map((p) => (
              <ProductRow key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4', result.isFetching && 'opacity-70')}>
            {result.data!.rows.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        <Pagination
          page={state.page}
          pages={pages}
          onPage={(page) => {
            update({ page }, { resetPage: false })
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      </div>
    </div>
  )
}
