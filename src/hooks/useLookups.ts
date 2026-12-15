import { useQuery } from '@tanstack/react-query'
import { listBrands, listCategories, listCompanies, listModels } from '@/lib/api/lookups'

export const qk = {
  companies: ['companies'] as const,
  categories: ['categories'] as const,
  brands: ['vehicle_brands'] as const,
  models: ['vehicle_models'] as const,
  products: ['products'] as const,
  product: (id: string) => ['product', id] as const,
  overview: ['overview'] as const,
  counts: ['catalogue-counts'] as const,
}

export const useCompanies = () => useQuery({ queryKey: qk.companies, queryFn: listCompanies })
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: listCategories })
export const useBrands = () => useQuery({ queryKey: qk.brands, queryFn: listBrands })
export const useModels = () => useQuery({ queryKey: qk.models, queryFn: listModels })
