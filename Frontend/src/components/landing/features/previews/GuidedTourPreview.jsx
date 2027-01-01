import { useState } from 'react'
import { cn } from '@/lib/utils'

const DEMO_STEPS = [
  {
    id: 'products',
    target: 'products',
    title: 'Explore your products',
    body: 'Learn how to organize your inventory and manage available stock.',
  },
  {
    id: 'sales',
    target: 'sales',
    title: 'Record your first sale',
    body: 'Select products, adjust quantities, and accept Cash or UPI payments.',
  },
  {
    id: 'analytics',
    target: 'analytics',
    title: 'Track daily insights',
    body: 'Review revenue, completed sales, and low-stock alerts anytime.',
  },
]

/**
 * Isolated miniature Driver.js-style interactive tooltip preview.
 * Does NOT launch the authenticated app tour or modify user preferences.
 */
function GuidedTourPreview() {
  const [stepIdx, setStepIdx] = useState(0)
  const current = DEMO_STEPS[stepIdx]

  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[13px] font-semibold text-foreground">Guided walkthrough preview</p>
          <p className="text-[11px] text-muted-foreground">Try stepping through the tooltip</p>
        </div>
      </div>

      {/* Miniature mocked workspace chrome */}
      <div className="relative flex flex-1 flex-col justify-between gap-3 rounded-sm border border-border bg-canvas/80 p-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'products', label: 'Products' },
            { key: 'sales', label: 'New sale' },
            { key: 'analytics', label: 'Overview' },
          ].map((tile) => {
            const highlighted = current.target === tile.key
            return (
              <div
                key={tile.key}
                className={cn(
                  'rounded-sm border px-2 py-2.5 text-center text-[11px] font-medium transition-all duration-200',
                  highlighted
                    ? 'border-primary bg-surface text-primary ring-2 ring-primary/25'
                    : 'border-border bg-surface-subtle/60 text-muted-foreground opacity-55',
                )}
              >
                {tile.label}
              </div>
            )
          })}
        </div>

        {/* Tooltip popover inspired by Driver.js */}
        <div className="rounded-md border border-border bg-surface p-3.5 shadow-popover">
          <span className="inline-block rounded-sm bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary tabular-nums">
            Step {stepIdx + 1} of {DEMO_STEPS.length}
          </span>
          <h4 className="mt-2 text-[14px] font-semibold text-foreground">{current.title}</h4>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{current.body}</p>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="h-7 rounded-sm border border-border bg-surface px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() =>
                setStepIdx((i) => (i === DEMO_STEPS.length - 1 ? 0 : i + 1))
              }
              className="h-7 rounded-sm bg-primary px-3 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              {stepIdx === DEMO_STEPS.length - 1 ? 'Replay' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export { GuidedTourPreview }
