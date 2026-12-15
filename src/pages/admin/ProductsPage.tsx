import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, MoreHorizontal, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Pagination } from '@/components/shared/Pagination'
import { AvailabilityBadge } from '@/components/shared/AvailabilityBadge'
import { CatalogueFilters } from '@/components/products/CatalogueFilters'
import { ProductImage } from '@/components/products/ProductImage'
import { PriceTag } from '@/components/products/ProductCard'
import { qk } from '@/hooks/useLookups'
import { useCatalogueParams } from '@/hooks/useCatalogueParams'
import { compatLabels, deleteProduct, searchProducts, updateProduct } from '@/lib/api/products'
import { errorMessage } from '@/lib/utils'
import type { ProductWithRelations } from '@/types/database'

const PAGE_SIZE = 25

function RowMenu({
  p,
  onDelete,
  onTogglePublish,
}: {
  p: ProductWithRelations
  onDelete: () => void
  onTogglePublish: () => void
}) {
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => navigate(`/admin/products/${p.id}/edit`)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(`/parts/${p.id}`)}>
          <Eye /> View page
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onTogglePublish}>
          {p.is_published ? <EyeOff /> : <Eye />} {p.is_published ? 'Hide from website' : 'Show on website'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function ProductsPage() {
  const queryClient = useQueryClient()
  const { state, update, activeFilters } = useCatalogueParams()
  const [toDelete, setToDelete] = useState<ProductWithRelations | null>(null)

  const query = useMemo(
    () => ({
      search: state.q,
      companyId: state.company,
      categoryId: state.category,
      brandId: state.brand,
      modelId: state.model,
      sort: state.sort,
      page: state.page,
      pageSize: PAGE_SIZE,
    }),
    [state],
  )
  const result = useQuery({ queryKey: [...qk.products, 'admin', query], queryFn: () => searchProducts(query), placeholderData: keepPreviousData })
  const rows = result.data?.rows ?? []
  const total = result.data?.total ?? 0

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: qk.products })
    void queryClient.invalidateQueries({ queryKey: qk.overview })
    void queryClient.invalidateQueries({ queryKey: qk.counts })
    void queryClient.invalidateQueries({ queryKey: ['parts'] })
  }

  async function togglePublish(p: ProductWithRelations) {
    try {
      await updateProduct(p.id, { is_published: !p.is_published })
      toast.success(p.is_published ? 'Hidden from website' : 'Now visible on website')
      invalidate()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        description={result.data ? `${total.toLocaleString()} product${total === 1 ? '' : 's'} in your notebook` : 'All saved spare parts'}
        actions={
          <Button asChild className="bg-royal hover:bg-royal/90">
            <Link to="/admin/products/new">
              <Plus /> Add product
            </Link>
          </Button>
        }
      />

      <CatalogueFilters state={state} update={update} activeFilters={activeFilters} showViewToggle={false} />

      <Card className="mt-4 gap-0 overflow-hidden py-0">
        {result.isError ? (
          <div className="p-4">
            <ErrorState error={result.error} onRetry={() => void result.refetch()} />
          </div>
        ) : result.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Package}
            title={state.q || activeFilters ? 'No matching products' : 'No products yet'}
            description={state.q || activeFilters ? 'Try a different search or clear the filters.' : 'Start filling your digital notebook.'}
            action={
              <Button asChild>
                <Link to="/admin/products/new">
                  <Plus /> Add product
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className={`hidden md:block ${result.isFetching ? 'opacity-70' : ''}`}>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Product</TableHead>
                    <TableHead>Company / Category</TableHead>
                    <TableHead>Fits</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => {
                    const fits = compatLabels(p)
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <Link to={`/admin/products/${p.id}/edit`} className="flex items-center gap-3">
                            <ProductImage path={p.image_path} alt={p.name} className="size-12 shrink-0 rounded-lg border" imgClassName="p-0.5" />
                            <div className="min-w-0">
                              <p className="flex max-w-[280px] items-center gap-1.5 truncate font-medium text-slate-900 hover:text-royal">
                                {p.name}
                                {!p.is_published && <EyeOff className="size-3.5 shrink-0 text-muted-foreground" aria-label="Hidden" />}
                              </p>
                              {p.name_bn && (
                                <p lang="bn" className="max-w-[280px] truncate text-xs text-muted-foreground">
                                  {p.name_bn}
                                </p>
                              )}
                              {p.part_number && <p className="font-mono text-xs text-slate-600">#{p.part_number}</p>}
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{p.company?.name ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">{p.category?.name ?? '—'}</p>
                        </TableCell>
                        <TableCell className="max-w-[220px]">
                          <p className="line-clamp-2 text-sm text-slate-600">{fits.length ? fits.join(', ') : (p.vehicle_brand?.name ?? '—')}</p>
                        </TableCell>
                        <TableCell className="text-right">
                          <PriceTag price={p.price} className="text-sm" />
                          {p.availability !== 'unknown' && (
                            <div className="mt-1 flex justify-end">
                              <AvailabilityBadge value={p.availability} />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <RowMenu p={p} onDelete={() => setToDelete(p)} onTogglePublish={() => void togglePublish(p)} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <ul className="divide-y md:hidden">
              {rows.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-3">
                  <Link to={`/admin/products/${p.id}/edit`} className="flex min-w-0 flex-1 items-center gap-3">
                    <ProductImage path={p.image_path} alt={p.name} className="size-14 shrink-0 rounded-lg border" imgClassName="p-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate font-medium">
                        <span className="truncate">{p.name}</span>
                        {!p.is_published && <EyeOff className="size-3.5 shrink-0 text-muted-foreground" aria-label="Hidden" />}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.part_number ? `#${p.part_number}` : p.company?.name ?? ''}
                      </p>
                      <PriceTag price={p.price} className="text-sm" />
                    </div>
                  </Link>
                  <RowMenu p={p} onDelete={() => setToDelete(p)} onTogglePublish={() => void togglePublish(p)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <div className="mt-4">
        <Pagination page={state.page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} onPage={(page) => update({ page }, { resetPage: false })} />
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete product?"
        description={
          <>
            <strong>{toDelete?.name}</strong> and its photo will be permanently deleted. This cannot be undone.
          </>
        }
        onConfirm={async () => {
          if (!toDelete) return
          try {
            await deleteProduct(toDelete.id, toDelete.image_path)
            toast.success('Product deleted')
          } catch (e) {
            toast.error(errorMessage(e))
          } finally {
            invalidate()
          }
        }}
      />
    </>
  )
}
