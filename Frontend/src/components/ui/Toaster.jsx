import { Toaster as Sonner } from 'sonner'

/**
 * Application toast container themed with ExpressInventory semantic tokens.
 */
function Toaster(props) {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans)',
          fontSize: '13px',
          background: 'var(--color-surface)',
          color: 'var(--color-text)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-popover)',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
