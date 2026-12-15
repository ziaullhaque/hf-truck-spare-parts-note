/** Availability is an informational note only — never a stock quantity. */
export type Availability = 'available' | 'not_available' | 'unknown'

export const AVAILABILITY: { value: Availability; label: string; labelBn: string }[] = [
  { value: 'available', label: 'Available', labelBn: 'পাওয়া যায়' },
  { value: 'not_available', label: 'Not Available', labelBn: 'পাওয়া যায় না' },
  { value: 'unknown', label: 'Unknown', labelBn: 'অজানা' },
]

export function availabilityLabel(a: Availability): string {
  return AVAILABILITY.find((x) => x.value === a)?.label ?? 'Unknown'
}

interface Timestamps {
  created_at: string
  updated_at: string
}

export interface Company extends Timestamps {
  id: string
  name: string
  name_bn: string | null
  sort_order: number
}

export interface Category extends Timestamps {
  id: string
  name: string
  name_bn: string | null
  sort_order: number
}

export interface VehicleBrand extends Timestamps {
  id: string
  name: string
  sort_order: number
}

export interface VehicleModel extends Timestamps {
  id: string
  brand_id: string
  name: string
  sort_order: number
  brand?: Pick<VehicleBrand, 'id' | 'name'> | null
}

/** Product as visitors can see it (personal_note is never included). */
export interface Product {
  id: string
  name: string
  name_bn: string | null
  company_id: string | null
  category_id: string | null
  part_number: string | null
  alt_part_number: string | null
  description: string | null
  specification: string | null
  price: number | null
  vehicle_brand_id: string | null
  image_path: string | null
  availability: Availability
  is_published: boolean
  created_at: string
  updated_at: string
}

export interface ProductWithRelations extends Product {
  company: Pick<Company, 'id' | 'name'> | null
  category: Pick<Category, 'id' | 'name' | 'name_bn'> | null
  vehicle_brand: Pick<VehicleBrand, 'id' | 'name'> | null
  compat: { vehicle_model: { id: string; name: string; brand: Pick<VehicleBrand, 'id' | 'name'> | null } | null }[]
}

export type ProductInput = Omit<Product, 'id' | 'created_at' | 'updated_at'> & { personal_note: string | null }

export interface AdminProfile {
  id: string
  email: string
  full_name: string | null
  is_active: boolean
}
