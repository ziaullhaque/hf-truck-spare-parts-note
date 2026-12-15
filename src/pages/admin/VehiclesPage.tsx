import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Car, Truck } from 'lucide-react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { PageHeader } from '@/components/shared/PageHeader'
import { LookupManager } from '@/components/shared/LookupManager'
import { qk, useBrands } from '@/hooks/useLookups'
import { listBrands, listModels, modelUsageCounts } from '@/lib/api/lookups'
import { cn } from '@/lib/utils'
import type { VehicleBrand, VehicleModel } from '@/types/database'

export default function VehiclesPage() {
  const [tab, setTab] = useState('models')
  const brands = useBrands()

  // Brand counts for the brands tab are derived from models.
  const brandModelCounts = async () => {
    const models = await listModels()
    const counts: Record<string, number> = {}
    for (const m of models) counts[m.brand_id] = (counts[m.brand_id] ?? 0) + 1
    return counts
  }

  return (
    <>
      <PageHeader title="Vehicles" description="Truck brands and models. Each part can fit many models." />
      <TabsPrimitive.Root value={tab} onValueChange={setTab}>
        <TabsPrimitive.List className="mb-4 inline-flex rounded-lg border bg-white p-1 shadow-xs">
          {[
            { v: 'models', label: 'Models', icon: Car },
            { v: 'brands', label: 'Brands', icon: Truck },
          ].map((t) => (
            <TabsPrimitive.Trigger
              key={t.v}
              value={t.v}
              className={cn(
                'flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium text-muted-foreground transition',
                'data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm',
              )}
            >
              <t.icon className="size-4" /> {t.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>

        <TabsPrimitive.Content value="models">
          {brands.data && brands.data.length === 0 && (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Add a truck brand first (Brands tab), then add its models here.
            </p>
          )}
          <LookupManager<VehicleModel & Record<string, unknown>>
            table="vehicle_models"
            queryKey={qk.models}
            fetcher={listModels as () => Promise<(VehicleModel & Record<string, unknown>)[]>}
            usage={{ queryKey: ['usage', 'models'], fetcher: modelUsageCounts, label: 'Products' }}
            extraInvalidate={[qk.products, qk.counts, ['usage', 'brands']]}
            noun="model"
            icon={Car}
            searchText={(r) => `${r.brand?.name ?? ''} ${r.name}`}
            fields={[
              {
                name: 'brand_id',
                label: 'Brand',
                type: 'select',
                required: true,
                placeholder: 'Select brand',
                options: (brands.data ?? []).map((b) => ({ value: b.id, label: b.name })),
              },
              { name: 'name', label: 'Model name', required: true, placeholder: 'e.g. 1615, Dost+' },
              { name: 'sort_order', label: 'Display order', type: 'number', placeholder: '0 = first' },
            ]}
            columns={[
              { header: 'Brand', cell: (r) => <span className="font-medium">{r.brand?.name ?? '—'}</span> },
              {
                header: 'Model',
                cell: (r) => (
                  <Link to={`/admin/products?brand=${r.brand_id}&model=${r.id}`} className="hover:text-royal">
                    {r.name}
                  </Link>
                ),
              },
              { header: 'Order', cell: (r) => <span className="tabular-nums text-muted-foreground">{r.sort_order}</span>, className: 'hidden sm:table-cell w-20' },
            ]}
          />
        </TabsPrimitive.Content>

        <TabsPrimitive.Content value="brands">
          <LookupManager<VehicleBrand & Record<string, unknown>>
            table="vehicle_brands"
            queryKey={qk.brands}
            fetcher={listBrands as () => Promise<(VehicleBrand & Record<string, unknown>)[]>}
            usage={{ queryKey: ['usage', 'brands'], fetcher: brandModelCounts, label: 'Models' }}
            extraInvalidate={[qk.models]}
            noun="brand"
            icon={Truck}
            searchText={(r) => r.name}
            fields={[
              { name: 'name', label: 'Brand name', required: true, placeholder: 'e.g. TATA' },
              { name: 'sort_order', label: 'Display order', type: 'number', placeholder: '0 = first' },
            ]}
            columns={[
              { header: 'Brand', cell: (r) => <span className="font-medium">{r.name}</span> },
              { header: 'Order', cell: (r) => <span className="tabular-nums text-muted-foreground">{r.sort_order}</span>, className: 'w-20' },
            ]}
          />
        </TabsPrimitive.Content>
      </TabsPrimitive.Root>
    </>
  )
}
