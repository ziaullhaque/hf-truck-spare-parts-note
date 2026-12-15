import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Car, Check, ClipboardCopy, Copy, Lock, Pencil, Phone, Printer, SearchX, StickyNote } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { AvailabilityBadge } from '@/components/shared/AvailabilityBadge'
import { LogoMark } from '@/components/shared/Logo'
import { ProductImage } from '@/components/products/ProductImage'
import { PriceTag } from '@/components/products/ProductCard'
import { useAuth } from '@/context/auth-context'
import { compatLabels, getPersonalNote, getProduct } from '@/lib/api/products'
import { BUSINESS } from '@/lib/business'
import { copyText, productAsText } from '@/lib/product-text'
import { publicImageUrl } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'

/** One ruled line of the notebook entry. */
function Line({ label, labelBn, children }: { label: string; labelBn?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-dashed border-sky-200/80 py-2.5 sm:grid-cols-[11rem_1fr]">
      <dt className="text-sm text-slate-500">
        {label}
        {labelBn && (
          <span lang="bn" className="block text-xs text-slate-400">
            {labelBn}
          </span>
        )}
      </dt>
      <dd className="min-w-0 font-medium break-words text-slate-900">{children}</dd>
    </div>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const q = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id!), enabled: Boolean(id) })
  const note = useQuery({ queryKey: ['product-note', id], queryFn: () => getPersonalNote(id!), enabled: Boolean(id) && isAdmin })
  const [copied, setCopied] = useState<'part' | 'info' | null>(null)

  async function copy(kind: 'part' | 'info', text: string) {
    if (await copyText(text)) {
      setCopied(kind)
      toast.success(kind === 'part' ? 'Part number copied' : 'Product information copied')
      setTimeout(() => setCopied(null), 1800)
    } else toast.error('Could not copy — please copy manually.')
  }

  if (q.isLoading)
    return (
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[2fr_3fr]">
        <Skeleton className="aspect-square rounded-2xl" />
        <Skeleton className="h-[28rem] rounded-2xl" />
      </div>
    )
  if (q.isError)
    return (
      <div className="mx-auto max-w-3xl p-6">
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </div>
    )
  const p = q.data
  if (!p)
    return (
      <EmptyState
        icon={SearchX}
        title="Part not found"
        description="It may have been removed from the notebook."
        action={
          <Button asChild>
            <Link to="/parts">Browse all parts</Link>
          </Button>
        }
      />
    )

  const fits = compatLabels(p)
  const imgUrl = publicImageUrl(p.image_path)

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Print-only letterhead */}
      <div className="print-only mb-4 border-b-2 border-black pb-3">
        <div className="flex items-center gap-3">
          <LogoMark className="size-10" />
          <div>
            <p className="text-lg font-bold">{BUSINESS.name}</p>
            <p className="text-xs">
              {BUSINESS.altName} · {BUSINESS.location}
              {BUSINESS.phone ? ` · ${BUSINESS.phone}` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/parts'))}>
          <ArrowLeft /> Back
        </Button>
        <div className="ml-auto flex flex-wrap gap-2">
          {p.part_number && (
            <Button variant="outline" size="sm" className="bg-white" onClick={() => copy('part', p.part_number!)}>
              {copied === 'part' ? <Check className="text-emerald-600" /> : <Copy />} Copy part no.
            </Button>
          )}
          <Button variant="outline" size="sm" className="bg-white" onClick={() => copy('info', productAsText(p, window.location.href))}>
            {copied === 'info' ? <Check className="text-emerald-600" /> : <ClipboardCopy />} Copy info
          </Button>
          <Button variant="outline" size="sm" className="bg-white" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
          {isAdmin && (
            <Button asChild size="sm">
              <Link to={`/admin/products/${p.id}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_3fr] print:grid-cols-[1fr_2fr] print:gap-4">
        {/* Photo */}
        <div className="space-y-3">
          <a
            href={imgUrl ?? undefined}
            target="_blank"
            rel="noreferrer"
            className={imgUrl ? 'block cursor-zoom-in' : 'pointer-events-none block'}
            aria-label="Open full-size image"
          >
            <ProductImage path={p.image_path} alt={p.name} className="aspect-square rounded-2xl border bg-white print:rounded-none" imgClassName="p-4" />
          </a>
          {!p.is_published && (
            <p className="no-print rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Hidden — visitors cannot see this part.
            </p>
          )}
        </div>

        {/* Notebook entry */}
        <article
          className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#fffef8] shadow-sm print:rounded-none print:border-0 print:shadow-none"
          aria-labelledby="part-title"
        >
          <div className="absolute inset-y-0 left-8 w-px bg-rose-300/70 sm:left-10 print:hidden" aria-hidden />
          <div className="py-5 pr-5 pl-12 sm:py-7 sm:pr-8 sm:pl-16 print:p-0">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {p.company && (
                <Link to={`/parts?company=${p.company.id}`} className="font-semibold text-royal hover:underline">
                  {p.company.name}
                </Link>
              )}
              {p.category && (
                <Link to={`/parts?category=${p.category.id}`} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-200">
                  {p.category.name}
                </Link>
              )}
              {p.availability !== 'unknown' && <AvailabilityBadge value={p.availability} />}
            </div>
            <h1 id="part-title" className="mt-2 text-2xl leading-tight font-bold tracking-tight text-slate-900 sm:text-3xl">
              {p.name}
            </h1>
            {p.name_bn && (
              <p lang="bn" className="mt-1 text-lg text-slate-600">
                {p.name_bn}
              </p>
            )}
            <div className="mt-4">
              <PriceTag price={p.price} className="text-3xl" />
              {p.price !== null && <p className="text-xs text-muted-foreground">Price (BDT)</p>}
            </div>

            <dl className="mt-5 border-t border-dashed border-sky-200/80">
              {p.part_number && (
                <Line label="Part number" labelBn="পার্ট নম্বর">
                  <span className="font-mono text-base">{p.part_number}</span>
                </Line>
              )}
              {p.alt_part_number && (
                <Line label="Alternative part no." labelBn="বিকল্প পার্ট নম্বর">
                  <span className="font-mono">{p.alt_part_number}</span>
                </Line>
              )}
              {p.company && <Line label="Company" labelBn="কোম্পানি">{p.company.name}</Line>}
              {p.category && (
                <Line label="Category" labelBn="ক্যাটাগরি">
                  {p.category.name}
                  {p.category.name_bn && (
                    <span lang="bn" className="font-normal text-slate-500">
                      {' '}
                      · {p.category.name_bn}
                    </span>
                  )}
                </Line>
              )}
              {p.specification && <Line label="Size / Specification" labelBn="সাইজ / স্পেসিফিকেশন">{p.specification}</Line>}
              {p.vehicle_brand && <Line label="Vehicle brand" labelBn="গাড়ির ব্র্যান্ড">{p.vehicle_brand.name}</Line>}
              {fits.length > 0 && (
                <Line label="Fits vehicles" labelBn="যে গাড়িতে লাগে">
                  <div className="flex flex-wrap gap-1.5">
                    {p.compat.map(
                      (c) =>
                        c.vehicle_model && (
                          <Link
                            key={c.vehicle_model.id}
                            to={`/parts?model=${c.vehicle_model.id}${c.vehicle_model.brand ? `&brand=${c.vehicle_model.brand.id}` : ''}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-royal/20 bg-royal/5 px-2 py-0.5 text-sm text-royal hover:bg-royal hover:text-white print:border-black print:text-black"
                          >
                            <Car className="size-3.5" />
                            {`${c.vehicle_model.brand?.name ?? ''} ${c.vehicle_model.name}`.trim()}
                          </Link>
                        ),
                    )}
                  </div>
                </Line>
              )}
              {p.availability !== 'unknown' && (
                <Line label="Availability" labelBn="পাওয়া যায় কি না">
                  <span className="font-normal">{p.availability === 'available' ? 'Available' : 'Not available'}</span>
                  <span className="block text-xs font-normal text-muted-foreground">Information only — please call to confirm.</span>
                </Line>
              )}
              {p.description && (
                <Line label="Description" labelBn="বিবরণ">
                  <p className="leading-relaxed font-normal whitespace-pre-line text-slate-700">{p.description}</p>
                </Line>
              )}
              <Line label="Last updated">
                <span className="font-normal text-slate-600">{formatDate(p.updated_at)}</span>
              </Line>
            </dl>

            {BUSINESS.phone && (
              <Button asChild size="lg" className="no-print mt-6 w-full bg-royal hover:bg-royal/90 sm:w-auto">
                <a href={`tel:${BUSINESS.phone}`}>
                  <Phone /> Call to ask · {BUSINESS.phone}
                </a>
              </Button>
            )}
          </div>
        </article>
      </div>

      {/* Private note — admins only, never printed */}
      {isAdmin && (
        <aside className="no-print mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2 font-semibold text-amber-900">
            <StickyNote className="size-5" /> Personal note
            <span className="ml-auto flex items-center gap-1 text-xs font-normal text-amber-800/80">
              <Lock className="size-3" /> Only admins can see this
            </span>
          </div>
          {note.isLoading ? (
            <Skeleton className="h-5 w-2/3 bg-amber-100" />
          ) : note.isError ? (
            <p className="text-sm text-red-700">Could not load the note.</p>
          ) : note.data ? (
            <p className="whitespace-pre-line text-amber-950">{note.data}</p>
          ) : (
            <p className="text-sm text-amber-800/70 italic">
              No note yet.{' '}
              <Link to={`/admin/products/${p.id}/edit`} className="font-medium underline">
                Add one
              </Link>
            </p>
          )}
        </aside>
      )}
    </div>
  )
}
