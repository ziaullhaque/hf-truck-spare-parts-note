import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SORT_OPTIONS, type SortOption } from '@/lib/api/products'

export type ViewMode = 'grid' | 'list'

export interface CatalogueParams {
  q: string
  company: string
  category: string
  brand: string
  model: string
  sort: SortOption
  view: ViewMode
  page: number
}

const SORTS = SORT_OPTIONS.map((s) => s.value)

/** Search/filter state kept in the URL, so views can be bookmarked, shared and navigated back to. */
export function useCatalogueParams() {
  const [params, setParams] = useSearchParams()

  const state: CatalogueParams = useMemo(() => {
    const sort = params.get('sort') as SortOption
    return {
      q: params.get('q') ?? '',
      company: params.get('company') ?? '',
      category: params.get('category') ?? '',
      brand: params.get('brand') ?? '',
      model: params.get('model') ?? '',
      sort: SORTS.includes(sort) ? sort : 'newest',
      view: params.get('view') === 'list' ? 'list' : 'grid',
      page: Math.max(1, Number(params.get('page')) || 1),
    }
  }, [params])

  const update = useCallback(
    (patch: Partial<CatalogueParams>, opts: { resetPage?: boolean } = { resetPage: true }) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            const empty = v === '' || v === undefined || (k === 'sort' && v === 'newest') || (k === 'view' && v === 'grid') || (k === 'page' && v === 1)
            if (empty) next.delete(k)
            else next.set(k, String(v))
          }
          if (opts.resetPage && !('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const activeFilters = [state.company, state.category, state.brand, state.model].filter(Boolean).length
  return { state, update, activeFilters }
}
