import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { Loader2, Pencil, Plus, Search, Trash2, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { FormField } from '@/components/shared/FormField'
import { deleteRow, insertRow, updateRow, type LookupTable } from '@/lib/api/lookups'
import { errorMessage } from '@/lib/utils'

export interface LookupField {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'number' | 'url' | 'select'
  required?: boolean
  placeholder?: string
  lang?: string
  options?: { value: string; label: string }[]
  /** column span in the 2-col form grid */
  wide?: boolean
  validate?: (value: string, all: Record<string, string>) => string | null
}

export interface LookupColumn<T> {
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

type Row = { id: string; name: string } & Record<string, unknown>

export function LookupManager<T extends Row>({
  table,
  queryKey,
  fetcher,
  usage,
  noun,
  icon,
  fields,
  columns,
  searchText,
  extraInvalidate = [],
  toolbar,
}: {
  table: LookupTable
  queryKey: QueryKey
  fetcher: () => Promise<T[]>
  /** product counts per row id, shown and used to block deletes */
  usage?: { queryKey: QueryKey; fetcher: () => Promise<Record<string, number>>; label: string }
  noun: string
  icon: LucideIcon
  fields: LookupField[]
  columns: LookupColumn<T>[]
  searchText: (row: T) => string
  extraInvalidate?: QueryKey[]
  toolbar?: ReactNode
}) {
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey, queryFn: fetcher })
  const counts = useQuery<Record<string, number>>({
    queryKey: usage?.queryKey ?? ['no-usage'],
    queryFn: usage?.fetcher ?? (async () => ({})),
    enabled: Boolean(usage),
  })
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<T | 'new' | null>(null)
  const [deleting, setDeleting] = useState<T | null>(null)

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const data = list.data ?? []
    return needle ? data.filter((r) => searchText(r).toLowerCase().includes(needle)) : data
  }, [list.data, q, searchText])

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey })
    if (usage) void queryClient.invalidateQueries({ queryKey: usage.queryKey })
    for (const k of extraInvalidate) void queryClient.invalidateQueries({ queryKey: k })
  }

  const Icon = icon

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${noun}s…`} className="h-10 bg-white pl-9" />
        </div>
        {toolbar}
        <Button className="h-10" onClick={() => setEditing('new')}>
          <Plus /> Add {noun}
        </Button>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        {list.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : list.isError ? (
          <div className="p-4">
            <ErrorState error={list.error} onRetry={() => void list.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Icon}
            title={q ? `No ${noun}s match “${q}”` : `No ${noun}s yet`}
            description={q ? undefined : `Add your first ${noun} to use it on products.`}
            action={
              !q && (
                <Button onClick={() => setEditing('new')}>
                  <Plus /> Add {noun}
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {columns.map((c) => (
                  <TableHead key={c.header} className={c.className}>
                    {c.header}
                  </TableHead>
                ))}
                {usage && <TableHead className="text-right">{usage.label}</TableHead>}
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  {columns.map((c) => (
                    <TableCell key={c.header} className={c.className}>
                      {c.cell(r)}
                    </TableCell>
                  ))}
                  {usage && (
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {counts.data ? (counts.data[r.id] ?? 0) : '…'}
                    </TableCell>
                  )}
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleting(r)}
                      aria-label={`Delete ${r.name}`}
                    >
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <p className="mt-2 text-xs text-muted-foreground">
        {list.data ? `${rows.length} of ${list.data.length} ${noun}s` : ''}
      </p>

      {editing && (
        <EditDialog
          key={editing === 'new' ? 'new' : editing.id}
          table={table}
          noun={noun}
          fields={fields}
          row={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate()
            setEditing(null)
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${noun}?`}
        description={
          deleting && usage && (counts.data?.[deleting.id] ?? 0) > 0 ? (
            <>
              <strong>{deleting.name}</strong> is used by {counts.data![deleting.id]} {usage.label.toLowerCase()}. Reassign
              those first — the database will refuse to delete it while it is in use.
            </>
          ) : (
            <>
              <strong>{deleting?.name}</strong> will be permanently deleted.
            </>
          )
        }
        onConfirm={async () => {
          if (!deleting) return
          try {
            await deleteRow(table, deleting.id)
            toast.success(`${deleting.name} deleted`)
            invalidate()
          } catch (e) {
            toast.error(errorMessage(e))
          }
        }}
      />
    </>
  )
}

function EditDialog({
  table,
  noun,
  fields,
  row,
  onClose,
  onSaved,
}: {
  table: LookupTable
  noun: string
  fields: LookupField[]
  row: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, row?.[f.name] == null ? '' : String(row[f.name])])),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    for (const f of fields) {
      const v = values[f.name]?.trim() ?? ''
      if (f.required && !v) errs[f.name] = `${f.label} is required`
      else if (f.type === 'number' && v && !/^-?\d+$/.test(v)) errs[f.name] = 'Enter a whole number'
      else if (f.type === 'url' && v && !/^https?:\/\/\S+$/i.test(v)) errs[f.name] = 'Enter a full URL starting with http(s)://'
      else {
        const custom = f.validate?.(v, values)
        if (custom) errs[f.name] = custom
      }
    }
    setErrors(errs)
    if (Object.keys(errs).length) return

    const payload = Object.fromEntries(
      fields.map((f) => {
        const v = values[f.name]?.trim() ?? ''
        if (f.type === 'number') return [f.name, v === '' ? (f.required ? 0 : null) : Number(v)]
        return [f.name, v === '' ? null : v]
      }),
    )
    setBusy(true)
    try {
      if (row) await updateRow(table, row.id, payload)
      else await insertRow(table, payload)
      toast.success(row ? `${noun[0].toUpperCase()}${noun.slice(1)} updated` : `${noun[0].toUpperCase()}${noun.slice(1)} added`)
      onSaved()
    } catch (err) {
      const msg = errorMessage(err)
      setErrors({ [fields[0].name]: msg })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={submit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>{row ? `Edit ${noun}` : `Add ${noun}`}</DialogTitle>
            <DialogDescription>{row ? row.name : `Create a new ${noun}.`}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f, i) => (
              <FormField
                key={f.name}
                label={f.label}
                htmlFor={`f-${f.name}`}
                required={f.required}
                error={errors[f.name]}
                className={f.wide || f.type === 'textarea' ? 'sm:col-span-2' : undefined}
              >
                {f.type === 'textarea' ? (
                  <Textarea
                    id={`f-${f.name}`}
                    rows={3}
                    lang={f.lang}
                    placeholder={f.placeholder}
                    value={values[f.name]}
                    onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                  />
                ) : f.type === 'select' ? (
                  <Select value={values[f.name] || undefined} onValueChange={(val) => setValues((v) => ({ ...v, [f.name]: val }))}>
                    <SelectTrigger id={`f-${f.name}`} aria-invalid={!!errors[f.name]}>
                      <SelectValue placeholder={f.placeholder ?? 'Select…'} />
                    </SelectTrigger>
                    <SelectContent>
                      {(f.options ?? []).map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={`f-${f.name}`}
                    autoFocus={i === 0}
                    type={f.type === 'number' ? 'number' : f.type === 'url' ? 'url' : 'text'}
                    inputMode={f.type === 'number' ? 'numeric' : undefined}
                    lang={f.lang}
                    placeholder={f.placeholder}
                    aria-invalid={!!errors[f.name]}
                    value={values[f.name]}
                    onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                  />
                )}
              </FormField>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} {row ? 'Save changes' : `Add ${noun}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
