import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const bdt = new Intl.NumberFormat('en-BD', {
  style: 'currency',
  currency: 'BDT',
  currencyDisplay: 'narrowSymbol',
  maximumFractionDigits: 2,
})

export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return bdt.format(Number(value))
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Extract a readable message from Supabase / unknown errors. */
export function errorMessage(err: unknown): string {
  if (!err) return 'Unknown error'
  if (typeof err === 'string') return err
  if (err instanceof Error) return friendlyDbError(err.message)
  if (typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return friendlyDbError((err as { message: string }).message)
  }
  return 'Unexpected error'
}

function friendlyDbError(msg: string): string {
  if (msg.includes('duplicate key value')) {
    if (msg.includes('part_number')) return 'A product with this part number already exists.'
    return 'This name already exists. Please use a different one.'
  }
  if (msg.includes('violates foreign key constraint')) {
    return 'This record is still used by other records and cannot be removed.'
  }
  if (msg.includes('row-level security')) return 'You do not have permission to perform this action.'
  if (msg.includes('Failed to fetch')) return 'Network error — check your connection and Supabase URL.'
  return msg
}
