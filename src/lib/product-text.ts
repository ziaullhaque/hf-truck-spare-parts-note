import { compatLabels } from '@/lib/api/products'
import { formatPrice } from '@/lib/utils'
import { availabilityLabel, type ProductWithRelations } from '@/types/database'

/** Plain-text summary used by "Copy product information" (good for WhatsApp / SMS). */
export function productAsText(p: ProductWithRelations, url?: string): string {
  const fits = compatLabels(p)
  const lines = [
    `*${p.name}*${p.name_bn ? ` (${p.name_bn})` : ''}`,
    p.part_number && `Part No: ${p.part_number}`,
    p.alt_part_number && `Alt. Part No: ${p.alt_part_number}`,
    p.company && `Company: ${p.company.name}`,
    p.category && `Category: ${p.category.name}`,
    p.specification && `Size/Spec: ${p.specification}`,
    (p.vehicle_brand || fits.length > 0) &&
      `Fits: ${fits.length ? fits.join(', ') : p.vehicle_brand?.name}`,
    `Price: ${p.price === null ? 'Ask for price' : formatPrice(p.price)}`,
    p.availability !== 'unknown' && `Availability: ${availabilityLabel(p.availability)}`,
    p.description && `\n${p.description}`,
    `\n— HF Truck Spare Parts, Mahipal, Feni`,
    url,
  ]
  return lines.filter(Boolean).join('\n')
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for older browsers / non-secure contexts
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
