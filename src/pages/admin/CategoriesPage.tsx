import { Link } from 'react-router-dom'
import { Tags } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { LookupManager } from '@/components/shared/LookupManager'
import { qk } from '@/hooks/useLookups'
import { listCategories, usageCounts } from '@/lib/api/lookups'
import type { Category } from '@/types/database'

type Row = Category & Record<string, unknown>

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" description="Groups for organising parts. Click a category to see its products." />
      <LookupManager<Row>
        table="categories"
        queryKey={qk.categories}
        fetcher={listCategories as () => Promise<Row[]>}
        usage={{ queryKey: ['usage', 'categories'], fetcher: () => usageCounts('categories'), label: 'Products' }}
        extraInvalidate={[qk.products, qk.counts]}
        noun="category"
        icon={Tags}
        searchText={(r) => `${r.name} ${r.name_bn ?? ''}`}
        fields={[
          { name: 'name', label: 'Category name', required: true, placeholder: 'e.g. Brake System' },
          { name: 'name_bn', label: 'নাম (বাংলা)', lang: 'bn', placeholder: 'যেমন: ব্রেক সিস্টেম' },
          { name: 'sort_order', label: 'Display order', type: 'number', placeholder: '0 = first' },
        ]}
        columns={[
          {
            header: 'Category',
            cell: (r) => (
              <Link to={`/admin/products?category=${r.id}`} className="group">
                <p className="font-medium group-hover:text-royal">{r.name}</p>
                {r.name_bn && <p lang="bn" className="text-xs text-muted-foreground">{r.name_bn}</p>}
              </Link>
            ),
          },
          { header: 'Order', cell: (r) => <span className="tabular-nums text-muted-foreground">{r.sort_order}</span>, className: 'hidden sm:table-cell w-20' },
        ]}
      />
    </>
  )
}
