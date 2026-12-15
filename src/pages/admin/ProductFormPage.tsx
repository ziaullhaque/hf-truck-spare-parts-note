import { useEffect, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Eye, Loader2, Lock, Plus, Save, StickyNote, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { FormField } from '@/components/shared/FormField'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { CompatibilityPicker } from '@/components/products/CompatibilityPicker'
import { ImageField, type ImageValue } from '@/components/products/ImageField'
import { QuickAddDialog } from '@/components/products/QuickAddDialog'
import { qk, useBrands, useCategories, useCompanies, useModels } from '@/hooks/useLookups'
import { createProduct, deleteProduct, getPersonalNote, getProduct, setCompatibleModels, updateProduct } from '@/lib/api/products'
import { removeImages, uploadImage } from '@/lib/api/images'
import { errorMessage } from '@/lib/utils'
import { AVAILABILITY, type ProductInput, type ProductWithRelations } from '@/types/database'

const NONE = '__none__'

const schema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(200, 'Max 200 characters'),
  name_bn: z.string().trim().max(300),
  company_id: z.string(),
  category_id: z.string(),
  part_number: z.string().trim().max(80, 'Max 80 characters'),
  alt_part_number: z.string().trim().max(200, 'Max 200 characters'),
  description: z.string().trim().max(5000),
  specification: z.string().trim().max(500),
  price: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+(\.\d{1,2})?$/.test(v.replace(/,/g, '')) && Number(v.replace(/,/g, '')) <= 9_999_999_999), 'Enter a valid price, e.g. 2450 or 2450.50'),
  vehicle_brand_id: z.string(),
  model_ids: z.array(z.string()),
  personal_note: z.string().trim().max(5000),
  availability: z.enum(['available', 'not_available', 'unknown']),
  is_published: z.boolean(),
})
type FormValues = z.infer<typeof schema>

const EMPTY: FormValues = {
  name: '',
  name_bn: '',
  company_id: '',
  category_id: '',
  part_number: '',
  alt_part_number: '',
  description: '',
  specification: '',
  price: '',
  vehicle_brand_id: '',
  model_ids: [],
  personal_note: '',
  availability: 'unknown',
  is_published: true,
}

function toValues(p: ProductWithRelations, note: string | null): FormValues {
  return {
    name: p.name,
    name_bn: p.name_bn ?? '',
    company_id: p.company_id ?? '',
    category_id: p.category_id ?? '',
    part_number: p.part_number ?? '',
    alt_part_number: p.alt_part_number ?? '',
    description: p.description ?? '',
    specification: p.specification ?? '',
    price: p.price === null ? '' : String(p.price),
    vehicle_brand_id: p.vehicle_brand_id ?? '',
    model_ids: p.compat.map((c) => c.vehicle_model?.id).filter((x): x is string => Boolean(x)),
    personal_note: note ?? '',
    availability: p.availability,
    is_published: p.is_published,
  }
}

function toInput(v: FormValues, imagePath: string | null): ProductInput {
  const t = (s: string) => s.trim() || null
  return {
    name: v.name.trim(),
    name_bn: t(v.name_bn),
    company_id: v.company_id || null,
    category_id: v.category_id || null,
    part_number: t(v.part_number),
    alt_part_number: t(v.alt_part_number),
    description: t(v.description),
    specification: t(v.specification),
    price: v.price.trim() === '' ? null : Number(v.price.replace(/,/g, '')),
    vehicle_brand_id: v.vehicle_brand_id || null,
    image_path: imagePath,
    personal_note: t(v.personal_note),
    availability: v.availability,
    is_published: v.is_published,
  }
}

export default function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const product = useQuery({ queryKey: qk.product(id ?? 'new'), queryFn: () => getProduct(id!), enabled: isEdit })
  const note = useQuery({ queryKey: ['product-note', id], queryFn: () => getPersonalNote(id!), enabled: isEdit })

  if (isEdit && (product.isLoading || note.isLoading))
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    )
  if (isEdit && (product.isError || note.isError))
    return <ErrorState error={product.error ?? note.error} onRetry={() => void Promise.all([product.refetch(), note.refetch()])} />
  if (isEdit && !product.data) return <ErrorState error="This product does not exist or was deleted." />

  return <ProductForm key={id ?? 'new'} product={product.data ?? null} note={note.data ?? null} />
}

function ProductForm({ product, note }: { product: ProductWithRelations | null; note: string | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const companies = useCompanies()
  const categories = useCategories()
  const brands = useBrands()
  const models = useModels()
  const isEdit = product !== null

  const initialImage: ImageValue = product?.image_path ? { kind: 'existing', path: product.image_path } : null
  const [image, setImage] = useState<ImageValue>(initialImage)
  const imageDirty = image?.kind === 'new' || (image === null) !== (initialImage === null)

  const [saving, setSaving] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [quickAdd, setQuickAdd] = useState<'companies' | 'categories' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: product ? toValues(product, note) : EMPTY })
  const { register, handleSubmit, control, formState, reset, setValue } = form
  const errors = formState.errors
  const brandId = useWatch({ control, name: 'vehicle_brand_id' })
  const dirty = (formState.isDirty || imageDirty) && !leaving

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  async function save(values: FormValues, then: 'list' | 'new') {
    setSaving(true)
    let productId = product?.id ?? null
    const oldPath = product?.image_path ?? null
    let stage = 'saving the product'
    try {
      // 1. product row (image handled after we know the id)
      // Keep the current photo linked until a replacement has uploaded successfully.
      const keepPath = image?.kind === 'existing' ? image.path : image?.kind === 'new' ? oldPath : null
      if (productId) await updateProduct(productId, toInput(values, keepPath))
      else productId = await createProduct(toInput(values, null))

      // 2. compatible vehicles
      stage = 'saving compatible vehicles'
      await setCompatibleModels(productId, values.model_ids)

      // 3. photo
      if (image?.kind === 'new') {
        stage = 'uploading the photo'
        const path = await uploadImage(productId, image.file)
        await updateProduct(productId, { image_path: path })
        if (oldPath) await removeImages([oldPath]).catch(() => undefined)
      } else if (image === null && oldPath) {
        await removeImages([oldPath]).catch(() => undefined)
      }

      await Promise.all(
        [qk.products, qk.overview, qk.counts, qk.product(productId), ['product', productId], ['product-note', productId], ['parts']].map((k) =>
          queryClient.invalidateQueries({ queryKey: k }),
        ),
      )
      toast.success(isEdit ? 'Product updated' : 'Product saved to the notebook')

      if (then === 'new' && !isEdit) {
        // keep company/category/brand for fast entry of similar parts
        reset({ ...EMPTY, company_id: values.company_id, category_id: values.category_id, vehicle_brand_id: values.vehicle_brand_id })
        setImage(null)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setLeaving(true)
        setTimeout(() => navigate(then === 'new' ? '/admin/products/new' : '/admin/products'), 0)
      }
    } catch (e) {
      const msg = errorMessage(e)
      if (productId && !isEdit) {
        toast.error(`Product was saved, but there was a problem ${stage}: ${msg}. You can fix it now.`)
        setLeaving(true)
        setTimeout(() => navigate(`/admin/products/${productId}/edit`, { replace: true }), 0)
      } else {
        toast.error(stage === 'saving the product' ? msg : `Problem ${stage}: ${msg}`)
      }
    } finally {
      setSaving(false)
    }
  }

  const submit = (then: 'list' | 'new') => handleSubmit((v) => save(v, then), () => toast.error('Please check the highlighted fields.'))

  return (
    <form onSubmit={submit('list')} noValidate>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" aria-label="Back to products">
            <Link to="/admin/products">
              <ArrowLeft />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{isEdit ? 'Edit product' : 'Add new product'}</h1>
            <p className="text-sm text-muted-foreground">{isEdit ? product!.name : 'Write it down once — find it any time.'}</p>
          </div>
        </div>
        {isEdit && (
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/parts/${product!.id}`}>
                <Eye /> View page
              </Link>
            </Button>
            <Button type="button" variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Delete
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Basic information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField label="Product name" htmlFor="name" required error={errors.name?.message} className="sm:col-span-2">
                <Input id="name" placeholder="e.g. Clutch Plate 380mm" aria-invalid={!!errors.name} {...register('name')} />
              </FormField>
              <FormField label="পণ্যের নাম (বাংলা)" htmlFor="name_bn" hint="Optional" className="sm:col-span-2">
                <Input id="name_bn" lang="bn" placeholder="যেমন: ক্লাচ প্লেট" {...register('name_bn')} />
              </FormField>
              <FormField label="Company / Manufacturer" htmlFor="company">
                <div className="flex gap-2">
                  <Controller
                    control={control}
                    name="company_id"
                    render={({ field }) => (
                      <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                        <SelectTrigger id="company">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>— Not set —</SelectItem>
                          {(companies.data ?? []).map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Button type="button" variant="outline" size="icon" onClick={() => setQuickAdd('companies')} aria-label="Add new company" title="Add new company">
                    <Plus />
                  </Button>
                </div>
              </FormField>
              <FormField label="Category" htmlFor="category">
                <div className="flex gap-2">
                  <Controller
                    control={control}
                    name="category_id"
                    render={({ field }) => (
                      <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                        <SelectTrigger id="category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>— Not set —</SelectItem>
                          {(categories.data ?? []).map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                              {c.name_bn ? ` · ${c.name_bn}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Button type="button" variant="outline" size="icon" onClick={() => setQuickAdd('categories')} aria-label="Add new category" title="Add new category">
                    <Plus />
                  </Button>
                </div>
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Part numbers & details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField label="Part number" htmlFor="part_number" error={errors.part_number?.message}>
                <Input id="part_number" className="font-mono" placeholder="e.g. 2654 4200 0101" {...register('part_number')} />
              </FormField>
              <FormField label="Alternative part number" htmlFor="alt_part_number" error={errors.alt_part_number?.message} hint="Other numbers for the same part, comma separated">
                <Input id="alt_part_number" className="font-mono" {...register('alt_part_number')} />
              </FormField>
              <FormField label="Description" htmlFor="description" error={errors.description?.message} className="sm:col-span-2">
                <Textarea id="description" rows={4} placeholder="What it is, where it fits, anything customers should know…" {...register('description')} />
              </FormField>
              <FormField label="Size / Specification" htmlFor="specification" error={errors.specification?.message} className="sm:col-span-2">
                <Input id="specification" placeholder="e.g. 380mm, 10 teeth, 24V" {...register('specification')} />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vehicles</CardTitle>
              <CardDescription>Which trucks does this part fit? Choose a brand to narrow the list.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField label="Vehicle brand" htmlFor="brand" className="sm:max-w-xs">
                <Controller
                  control={control}
                  name="vehicle_brand_id"
                  render={({ field }) => (
                    <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                      <SelectTrigger id="brand">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>— Any / not set —</SelectItem>
                        {(brands.data ?? []).map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">Compatible vehicle models</p>
                {models.isLoading ? (
                  <Skeleton className="h-32" />
                ) : (
                  <Controller
                    control={control}
                    name="model_ids"
                    render={({ field }) => (
                      <CompatibilityPicker models={models.data ?? []} value={field.value} onChange={field.onChange} brandId={brandId || undefined} />
                    )}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-950">
                <StickyNote className="size-5" /> Personal note
              </CardTitle>
              <CardDescription className="flex items-center gap-1 text-amber-900/70">
                <Lock className="size-3.5" /> Private — never shown to visitors.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                id="personal_note"
                rows={4}
                className="bg-white"
                placeholder="Supplier, buying price, reminders… (only you can see this)"
                aria-label="Personal note"
                {...register('personal_note')}
              />
              {errors.personal_note && <p className="mt-1 text-xs text-destructive">{errors.personal_note.message}</p>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Product photo</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageField value={image} onChange={setImage} disabled={saving} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Price & availability</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField label="Price (BDT ৳)" htmlFor="price" error={errors.price?.message} hint="Leave empty to show “Ask for price”.">
                <div className="relative">
                  <span className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">৳</span>
                  <Input id="price" inputMode="decimal" className="h-11 pl-8 text-right text-lg font-semibold tabular-nums" placeholder="0" aria-invalid={!!errors.price} {...register('price')} />
                </div>
              </FormField>
              <FormField label="Availability (information only)" htmlFor="availability" hint="Just a note for customers — not stock tracking.">
                <Controller
                  control={control}
                  name="availability"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="availability">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AVAILABILITY.map((a) => (
                          <SelectItem key={a.value} value={a.value}>
                            {a.label} · <span lang="bn">{a.labelBn}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <Controller
                control={control}
                name="is_published"
                render={({ field }) => (
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition hover:bg-slate-50">
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
                    <span>
                      <span className="block text-sm font-medium">Show on website</span>
                      <span className="block text-xs text-muted-foreground">Untick to keep this entry private.</span>
                    </span>
                  </label>
                )}
              />
            </CardContent>
          </Card>

          <div className="sticky bottom-0 -mx-4 space-y-2 border-t bg-white/95 p-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border lg:static">
            <Button type="submit" className="h-11 w-full bg-royal text-base hover:bg-royal/90" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save product'}
            </Button>
            {!isEdit && (
              <Button type="button" variant="outline" className="w-full" disabled={saving} onClick={submit('new')}>
                Save & add another
              </Button>
            )}
            {dirty && <p className="text-center text-xs text-amber-700">Unsaved changes</p>}
          </div>
        </div>
      </div>

      {quickAdd && (
        <QuickAddDialog
          table={quickAdd}
          open
          onOpenChange={(o) => !o && setQuickAdd(null)}
          onCreated={(row) => {
            void queryClient.invalidateQueries({ queryKey: quickAdd === 'companies' ? qk.companies : qk.categories })
            setValue(quickAdd === 'companies' ? 'company_id' : 'category_id', row.id, { shouldDirty: true })
          }}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete product?"
        description={
          <>
            <strong>{product?.name}</strong> and its photo will be permanently deleted. This cannot be undone.
          </>
        }
        onConfirm={async () => {
          try {
            await deleteProduct(product!.id, product!.image_path)
            setLeaving(true)
            ;[qk.products, qk.overview, qk.counts, ['parts']].forEach((k) => void queryClient.invalidateQueries({ queryKey: k }))
            toast.success('Product deleted')
            setTimeout(() => navigate('/admin/products', { replace: true }), 0)
          } catch (e) {
            toast.error(errorMessage(e))
          }
        }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(o) => {
          if (!o && blocker.state === 'blocked') blocker.reset()
        }}
        title="Leave without saving?"
        description="Your changes to this product have not been saved."
        confirmLabel="Discard changes"
        onConfirm={() => {
          if (blocker.state === 'blocked') blocker.proceed()
        }}
      />
    </form>
  )
}
