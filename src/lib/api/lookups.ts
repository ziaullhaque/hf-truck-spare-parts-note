import { supabase } from '@/lib/supabase'
import type { Category, Company, VehicleBrand, VehicleModel } from '@/types/database'

export type LookupTable = 'companies' | 'categories' | 'vehicle_brands' | 'vehicle_models'

export async function listCompanies(): Promise<Company[]> {
  const { data, error } = await supabase.from('companies').select('*').order('sort_order').order('name')
  if (error) throw error
  return data as Company[]
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('sort_order').order('name')
  if (error) throw error
  return data as Category[]
}

export async function listBrands(): Promise<VehicleBrand[]> {
  const { data, error } = await supabase.from('vehicle_brands').select('*').order('sort_order').order('name')
  if (error) throw error
  return data as VehicleBrand[]
}

export async function listModels(): Promise<VehicleModel[]> {
  const { data, error } = await supabase
    .from('vehicle_models')
    .select('*, brand:vehicle_brands(id,name,sort_order)')
  if (error) throw error
  type Row = VehicleModel & { brand: { id: string; name: string; sort_order: number } | null }
  return (data as Row[]).sort(
    (a, b) =>
      (a.brand?.sort_order ?? 0) - (b.brand?.sort_order ?? 0) ||
      (a.brand?.name ?? '').localeCompare(b.brand?.name ?? '') ||
      a.sort_order - b.sort_order ||
      a.name.localeCompare(b.name, undefined, { numeric: true }),
  )
}

/** Product counts per lookup row, used to warn before deleting. */
export async function usageCounts(
  table: 'companies' | 'categories',
): Promise<Record<string, number>> {
  const col = table === 'companies' ? 'company_id' : 'category_id'
  const counts: Record<string, number> = {}
  const pageSize = 1000
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('products').select(col).range(from, from + pageSize - 1)
    if (error) throw error
    for (const row of data as unknown as Record<string, string | null>[]) {
      const id = row[col]
      if (id) counts[id] = (counts[id] ?? 0) + 1
    }
    if (data.length < pageSize) break
  }
  return counts
}

export async function modelUsageCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  const pageSize = 1000
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('product_vehicle_models')
      .select('vehicle_model_id')
      .range(from, from + pageSize - 1)
    if (error) throw error
    for (const row of data as { vehicle_model_id: string }[]) {
      counts[row.vehicle_model_id] = (counts[row.vehicle_model_id] ?? 0) + 1
    }
    if (data.length < pageSize) break
  }
  return counts
}

export async function insertRow<T>(table: LookupTable, values: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.from(table).insert(values).select().single()
  if (error) throw error
  return data as T
}

export async function updateRow<T>(table: LookupTable, id: string, values: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.from(table).update(values).eq('id', id).select().single()
  if (error) throw error
  return data as T
}

export async function deleteRow(table: LookupTable, id: string): Promise<void> {
  const { error, count } = await supabase.from(table).delete({ count: 'exact' }).eq('id', id)
  if (error) throw error
  if (count === 0) throw new Error('Nothing was deleted — you may not have permission.')
}
