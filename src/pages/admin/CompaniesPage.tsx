import { Link } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { LookupManager } from '@/components/shared/LookupManager'
import { qk } from '@/hooks/useLookups'
import { listCompanies, usageCounts } from '@/lib/api/lookups'
import type { Company } from '@/types/database'

type Row = Company & Record<string, unknown>

export default function CompaniesPage() {
  return (
    <>
      <PageHeader title="Companies" description="Manufacturers and brands of the parts (TATA Motors, Bosch, WABCO …)." />
      <LookupManager<Row>
        table="companies"
        queryKey={qk.companies}
        fetcher={listCompanies as () => Promise<Row[]>}
        usage={{ queryKey: ['usage', 'companies'], fetcher: () => usageCounts('companies'), label: 'Products' }}
        extraInvalidate={[qk.products, qk.counts]}
        noun="company"
        icon={Building2}
        searchText={(r) => `${r.name} ${r.name_bn ?? ''}`}
        fields={[
          { name: 'name', label: 'Company name', required: true, placeholder: 'e.g. Bosch' },
          { name: 'name_bn', label: 'নাম (বাংলা)', lang: 'bn' },
          { name: 'sort_order', label: 'Display order', type: 'number', placeholder: '0 = first' },
        ]}
        columns={[
          {
            header: 'Company',
            cell: (r) => (
              <Link to={`/parts?company=${r.id}`} className="group">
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
