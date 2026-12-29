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
 * Confirmation dialog shown when clearing a sale that contains multiple selected products.
 */
function ClearSaleDialog({ open, itemCount, onCancel, onConfirm }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel()
      }}
    >
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Clear current sale?</DialogTitle>
          <DialogDescription>
            Remove all {itemCount} selected products from this sale? This will not affect your
            inventory or saved sales.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Keep items
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Clear sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ClearSaleDialog
