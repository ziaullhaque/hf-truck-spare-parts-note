import { useState } from 'react'
import { Wrench } from 'lucide-react'
import { publicImageUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'

/** Product photo with a tidy placeholder when there is no image (or it fails to load). */
export function ProductImage({
  path,
  alt,
  className,
  imgClassName,
}: {
  path: string | null | undefined
  alt: string
  className?: string
  imgClassName?: string
}) {
  const url = publicImageUrl(path)
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100', className)}>
      {url && !failed ? (
        <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn('size-full object-contain', imgClassName)} />
      ) : (
        <Wrench className="size-1/4 max-h-10 max-w-10 text-slate-300" aria-label="No image" />
      )}
    </div>
  )
}
