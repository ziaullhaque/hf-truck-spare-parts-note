import { supabase, PRODUCT_IMAGES_BUCKET } from '@/lib/supabase'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

/**
 * Shrink large phone photos to at most `maxSize` px and re-encode as WebP before upload.
 * Falls back to the original file if the browser cannot decode it.
 */
export async function prepareImage(file: File, maxSize = 1600, quality = 0.85): Promise<File> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) throw new Error('Only JPG, PNG, WebP or AVIF images are allowed.')
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size < 900 * 1024) {
      bitmap.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', quality))
    if (!blob) return file
    const out = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
    return out.size < file.size ? out : file
  } catch {
    return file
  }
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }

/** Upload a product photo and return its storage path. */
export async function uploadImage(productId: string, file: File): Promise<string> {
  const prepared = await prepareImage(file)
  if (prepared.size > MAX_IMAGE_BYTES) throw new Error('Image is larger than 5 MB even after compression.')
  const path = `${productId}/${crypto.randomUUID()}.${EXT[prepared.type] ?? 'jpg'}`
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, prepared, { contentType: prepared.type, cacheControl: '31536000', upsert: false })
  if (error) throw error
  return path
}

export async function removeImages(paths: (string | null | undefined)[]): Promise<void> {
  const list = paths.filter((p): p is string => Boolean(p))
  if (list.length === 0) return
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(list)
  if (error) throw error
}
