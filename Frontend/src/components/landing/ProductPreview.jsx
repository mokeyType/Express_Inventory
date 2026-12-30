import { useState } from 'react'
import { Monitor } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Clean browser-styled frame intended for real product screenshots placed in
 * public/screenshots/<file>. When the screenshot file is not yet available,
 * displays an honest, neutral placeholder without inventing fake business data.
 */
function ProductPreview({
  src,
  alt,
  caption,
  featureLabel,
  eager = false,
  className,
}) {
  const [imageError, setImageError] = useState(false)

  return (
    <figure className={cn('flex flex-col gap-2.5', className)}>
      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-popover">
        {/* Subtle browser-style frame bar */}
        <div className="flex h-9 items-center gap-2 border-b border-border bg-surface-subtle px-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          </div>
          <span className="mx-auto truncate text-[12px] font-medium text-muted-foreground">
            {caption || 'ExpressInventory'}
          </span>
          <span className="w-10 shrink-0" aria-hidden="true" />
        </div>

        {/* Exact captured aspect ratio (1600x782) prevents cropping and layout shift */}
        <div className="relative aspect-[1600/782] w-full bg-canvas">
          {!imageError ? (
            <img
              src={src}
              alt={alt}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              width={1600}
              height={782}
              onError={() => setImageError(true)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-surface text-primary">
                <Monitor className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex max-w-sm flex-col gap-1">
                <p className="text-[14px] font-medium text-foreground">
                  {featureLabel || 'Application preview'}
                </p>
                <p className="text-[12px] leading-relaxed text-muted-foreground">
                  Product screenshot will appear here once captured from an isolated demo account.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}

export { ProductPreview }
