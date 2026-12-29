import { Toaster as Sonner } from 'sonner'
import { useTheme } from '@/context/useTheme'

/**
 * Single application-level toast container themed with semantic tokens.
 * Leaves room above mobile persistent action bars (e.g., POS bottom summary).
 */
function Toaster(props) {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      duration={4000}
      mobileOffset={{ bottom: 88, left: 16, right: 16 }}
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
