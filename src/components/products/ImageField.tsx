import { useRef, useState } from 'react'
import { Camera, ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ACCEPTED_IMAGE_TYPES } from '@/lib/api/images'
import { publicImageUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'

export type ImageValue = { kind: 'existing'; path: string } | { kind: 'new'; file: File; preview: string } | null

const MAX_RAW = 20 * 1024 * 1024 // phone photos are shrunk before upload

/** Single product photo: pick (or take with the phone camera), preview, replace, remove. */
export function ImageField({ value, onChange, disabled }: { value: ImageValue; onChange: (v: ImageValue) => void; disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  // Free the old preview URL when the photo is replaced or removed.
  function set(next: ImageValue) {
    if (value?.kind === 'new') URL.revokeObjectURL(value.preview)
    onChange(next)
  }

  function pick(file: File | undefined) {
    if (!file) return
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return void toast.error('Please choose a JPG, PNG, WebP or AVIF image.')
    if (file.size > MAX_RAW) return void toast.error('That image is too large (max 20 MB).')
    set({ kind: 'new', file, preview: URL.createObjectURL(file) })
  }

  const src = value?.kind === 'new' ? value.preview : value?.kind === 'existing' ? publicImageUrl(value.path) : null

  return (
    <div>
      {src ? (
        <div className="group relative aspect-square overflow-hidden rounded-xl border bg-slate-50">
          <img src={src} alt="Product" className="size-full object-contain p-2" />
          {value?.kind === 'new' && (
            <span className="absolute top-2 left-2 rounded-full bg-royal px-2 py-0.5 text-[10px] font-semibold text-white">NEW — saves with the product</span>
          )}
          <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-3">
            <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={() => inputRef.current?.click()}>
              <RefreshCw /> Replace
            </Button>
            <Button type="button" size="sm" variant="destructive" disabled={disabled} onClick={() => set(null)}>
              <Trash2 /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            pick(e.dataTransfer.files[0])
          }}
          className={cn(
            'flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-muted-foreground transition',
            drag ? 'border-royal bg-royal/5 text-royal' : 'border-slate-300 hover:border-royal/50 hover:bg-slate-50',
          )}
        >
          <ImagePlus className="size-9" />
          <span className="text-sm font-medium">Add product photo</span>
          <span className="flex items-center gap-1 text-xs">
            <Camera className="size-3.5" /> Tap to take or choose a photo
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <p className="mt-2 text-xs text-muted-foreground">JPG, PNG, WebP or AVIF. Large photos are resized automatically.</p>
    </div>
  )
}
