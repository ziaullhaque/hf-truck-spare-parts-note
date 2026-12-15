import { supabase } from '@/lib/supabase'
import { removeImages } from '@/lib/api/images'
import type { ProductInput, ProductWithRelations } from '@/types/database'

/**
 * Columns visitors may read. personal_note is deliberately NOT here: the database
 * refuses to return it (column privileges); admins load it with getPersonalNote().
 */
const PRODUCT_COLUMNS =
  'id,name,name_bn,company_id,category_id,part_number,alt_part_number,description,specification,price,vehicle_brand_id,image_path,availability,is_published,created_at,updated_at'

export const PRODUCT_SELECT = `${PRODUCT_COLUMNS},
  company:companies(id,name),
  category:categories(id,name,name_bn),
  vehicle_brand:vehicle_brands!vehicle_brand_id(id,name),
  compat:product_vehicle_models(vehicle_model:vehicle_models(id,name,brand:vehicle_brands(id,name)))`

export type SortOption = 'newest' | 'name' | 'price_asc' | 'price_desc'

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest added' },
  { value: 'name', label: 'Alphabetical (A–Z)' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
]

export interface ProductQuery {
  search?: string
  companyId?: string
  categoryId?: string
  brandId?: string
  modelId?: string
  sort?: SortOption
  /** visitors' view even when an admin is signed in */
  publishedOnly?: boolean
  page?: number
  pageSize?: number
}

function normalize(rows: unknown[]): ProductWithRelations[] {
  return (rows as ProductWithRelations[]).map((p) => ({
    ...p,
    price: p.price === null ? null : Number(p.price),
    compat: p.compat ?? [],
  }))
}

/** Search + filter + sort + paginate (all done in the database by search_products). */
export async function searchProducts(q: ProductQuery): Promise<{ rows: ProductWithRelations[]; total: number }> {
  const page = q.page ?? 1
  const pageSize = q.pageSize ?? 24
  const from = (page - 1) * pageSize
  let query = supabase
    .rpc(
      'search_products',
      {
        p_query: q.search?.trim() || null,
        p_company: q.companyId || null,
        p_category: q.categoryId || null,
        p_brand: q.brandId || null,
        p_model: q.modelId || null,
        p_published_only: q.publishedOnly ?? false,
      },
      { count: 'exact' },
    )
    .select(PRODUCT_SELECT)

  switch (q.sort ?? 'newest') {
    case 'name':
      query = query.order('name', { ascending: true })
      break
    case 'price_asc':
      query = query.order('price', { ascending: true, nullsFirst: false }).order('name')
      break
    case 'price_desc':
      query = query.order('price', { ascending: false, nullsFirst: false }).order('name')
      break
    default:
      query = query.order('created_at', { ascending: false })
  }

  const { data, error, count } = await query.range(from, from + pageSize - 1)
  if (error) throw error
  return { rows: normalize((data ?? []) as unknown[]), total: count ?? 0 }
}

export async function getProduct(id: string): Promise<ProductWithRelations | null> {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? normalize([data])[0] : null
}

/** Admin only — the database rejects everyone else. */
export async function getPersonalNote(id: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('get_product_note', { p_product_id: id })
  if (error) throw error
  return (data as string | null) ?? null
}

export async function createProduct(input: ProductInput): Promise<string> {
  const { data, error } = await supabase.from('products').insert(input).select('id').single()
  if (error) throw error
  return (data as { id: string }).id
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<void> {
  const { error, count } = await supabase.from('products').update(input, { count: 'exact' }).eq('id', id)
  if (error) throw error
  if (count === 0) throw new Error('Product not found, or you do not have permission to edit it.')
}

export async function setCompatibleModels(productId: string, modelIds: string[]): Promise<void> {
  const { error } = await supabase.rpc('set_product_vehicle_models', { p_product_id: productId, p_model_ids: modelIds })
  if (error) throw error
}

/** Delete the product row and its image file. */
export async function deleteProduct(id: string, imagePath: string | null): Promise<void> {
  const { error, count } = await supabase.from('products').delete({ count: 'exact' }).eq('id', id)
  if (error) throw error
  if (count === 0) throw new Error('Nothing was deleted — you may not have permission.')
  try {
    await removeImages([imagePath])
  } catch (e) {
    throw new Error(`Product deleted, but its image file could not be removed: ${(e as Error).message}`, { cause: e })
  }
}

export interface CatalogueCounts {
  total: number
  companies: Record<string, number>
  categories: Record<string, number>
  brands: Record<string, number>
  models: Record<string, number>
}

/** Published-product counts per company / category / brand / model. */
export async function getCatalogueCounts(): Promise<CatalogueCounts> {
  const { data, error } = await supabase.rpc('catalogue_counts')
  if (error) throw error
  return data as CatalogueCounts
}

async function countRows(table: string, filter?: (q: ReturnType<typeof head>) => ReturnType<typeof head>) {
  let q = head(table)
  if (filter) q = filter(q)
  const { count, error } = await q
  if (error) throw error
  return count ?? 0
}
function head(table: string) {
  return supabase.from(table).select('id', { count: 'exact', head: true })
}

export interface AdminOverview {
  products: number
  hidden: number
  categories: number
  companies: number
  models: number
  noImage: number
  noPrice: number
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const [products, hidden, categories, companies, models, noImage, noPrice] = await Promise.all([
    countRows('products'),
    countRows('products', (q) => q.eq('is_published', false)),
    countRows('categories'),
    countRows('companies'),
    countRows('vehicle_models'),
    countRows('products', (q) => q.is('image_path', null)),
    countRows('products', (q) => q.is('price', null)),
  ])
  return { products, hidden, categories, companies, models, noImage, noPrice }
}

export async function listRecentProducts(limit = 6): Promise<ProductWithRelations[]> {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .order('updated_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return normalize(data ?? [])
}

export function compatLabels(p: ProductWithRelations): string[] {
  return p.compat
    .map((c) => c.vehicle_model)
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => `${m.brand?.name ?? ''} ${m.name}`.trim())
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}
