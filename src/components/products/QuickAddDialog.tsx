import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/FormField'
import { insertRow } from '@/lib/api/lookups'
import { errorMessage } from '@/lib/utils'

/** Small dialog to create a company or category without leaving the product form. */
export function QuickAddDialog({
  table,
  open,
  onOpenChange,
  onCreated,
}: {
  table: 'companies' | 'categories'
  open: boolean
  onOpenChange: (o: boolean) => void
  onCreated: (row: { id: string; name: string }) => void
}) {
  const [name, setName] = useState('')
  const [nameBn, setNameBn] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const noun = table === 'companies' ? 'company' : 'category'

  async function submit(e: FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!name.trim()) return setError('Name is required')
    setBusy(true)
    setError(null)
    try {
      const row = await insertRow<{ id: string; name: string }>(table, {
        name: name.trim(),
        name_bn: nameBn.trim() || null,
      })
      toast.success(`${noun[0].toUpperCase()}${noun.slice(1)} “${row.name}” added`)
      onCreated(row)
      setName('')
      setNameBn('')
      onOpenChange(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>New {noun}</DialogTitle>
            <DialogDescription>It will be selected on the product automatically.</DialogDescription>
          </DialogHeader>
          <FormField label="Name (English)" htmlFor="qa-name" required error={error ?? undefined}>
            <Input id="qa-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Name (বাংলা)" htmlFor="qa-bn">
            <Input id="qa-bn" lang="bn" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Add {noun}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
