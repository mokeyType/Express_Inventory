import { AlertCircle, Loader2 } from 'lucide-react'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'

/**
 * Accessible product deletion confirmation dialog built on Phase 1 Dialog.
 * Reflects the backend's soft-delete behavior honestly without claiming historical sales are removed.
 */
function DeleteModal({
  product,
  isDeleting = false,
  error = '',
  onCancel,
  onConfirm,
}) {
  const handleOpenChange = (open) => {
    if (!open && !isDeleting) {
      onCancel()
    }
  }

  return (
    <Dialog open={Boolean(product)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[440px]" showClose={!isDeleting}>
        <DialogHeader>
          <DialogTitle>Delete product?</DialogTitle>
          <DialogDescription>
            Remove <strong className="font-medium text-foreground">{product?.name}</strong> from
            your active inventory? Historical sales records referencing this product will remain
            intact.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[13px] text-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isDeleting ? 'Deleting…' : 'Delete product'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DeleteModal
