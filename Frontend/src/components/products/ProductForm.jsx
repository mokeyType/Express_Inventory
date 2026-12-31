import { useMemo, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { AlertCircle, Loader2, X } from 'lucide-react'
import { Button, Input, Label } from '@/components/ui'
import { cn } from '@/lib/utils'

function toInitialFormState(product) {
  if (!product) {
    return {
      name: '',
      category: '',
      brand: '',
      price: '',
      stock: '',
    }
  }

  return {
    name: String(product.name ?? ''),
    category: String(product.category ?? ''),
    brand: String(product.brand ?? ''),
    price: product.price !== null && product.price !== undefined ? String(product.price) : '',
    stock:
      product.physicalStock !== null && product.physicalStock !== undefined
        ? String(product.physicalStock)
        : product.stock !== null && product.stock !== undefined
          ? String(product.stock)
          : '',
  }
}

function validateProduct(formData, reservedStock = 0) {
  const errors = {}
  const name = formData.name.trim()
  const category = formData.category.trim()
  const brand = formData.brand.trim()
  const rawPrice = String(formData.price).trim()
  const rawStock = String(formData.stock).trim()
  const price = Number(rawPrice)
  const stock = Number(rawStock)

  if (!name) {
    errors.name = 'Product name is required.'
  } else if (name.length > 150) {
    errors.name = 'Product name must be 150 characters or less.'
  }

  if (!category) {
    errors.category = 'Category is required.'
  } else if (category.length > 100) {
    errors.category = 'Category must be 100 characters or less.'
  }

  if (!brand) {
    errors.brand = 'Brand is required.'
  } else if (brand.length > 100) {
    errors.brand = 'Brand must be 100 characters or less.'
  }

  if (!rawPrice || Number.isNaN(price)) {
    errors.price = 'Selling price is required.'
  } else if (price < 0.1) {
    errors.price = 'Selling price must be at least ₹0.10.'
  } else if (!/^\d{1,10}(\.\d{1,2})?$/.test(rawPrice)) {
    errors.price = 'Enter a valid price with up to 2 decimal places.'
  }

  if (rawStock === '' || Number.isNaN(stock)) {
    errors.stock = 'Stock quantity is required.'
  } else if (!Number.isInteger(stock)) {
    errors.stock = 'Stock quantity must be a whole number.'
  } else if (stock < 0) {
    errors.stock = 'Stock quantity cannot be negative.'
  } else if (stock < reservedStock) {
    errors.stock = `Physical stock cannot be less than reserved stock (${reservedStock}).`
  }

  return errors
}

/**
 * Right-side slide-over drawer (full-screen on mobile) for adding and editing products.
 * Built on Radix Dialog with focus management, Escape dismissal, and unsaved-changes guard.
 */
function ProductForm({ open, product, onSubmit, onClose, isSubmitting = false }) {
  const formKey = product ? `edit-${product.productId}` : 'add-new'

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          onClose()
        }
      }}
    >
      <DialogPrimitive.Portal>
        {open && (
          <ProductDrawerContent
            key={formKey}
            product={product}
            onSubmit={onSubmit}
            onClose={onClose}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function ProductDrawerContent({ product, onSubmit, onClose, isSubmitting }) {
  const isEditing = Boolean(product)
  const reservedStock = isEditing ? Number(product?.reservedStock ?? 0) : 0
  const initialState = useMemo(() => toInitialFormState(product), [product])
  const [formData, setFormData] = useState(initialState)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)

  const isDirty = useMemo(
    () =>
      formData.name !== initialState.name ||
      formData.category !== initialState.category ||
      formData.brand !== initialState.brand ||
      formData.price !== initialState.price ||
      formData.stock !== initialState.stock,
    [formData, initialState],
  )

  const requestClose = () => {
    if (isSubmitting) return
    if (isDirty) {
      setShowDiscardConfirm(true)
      return
    }
    onClose()
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: '' }))
    }
    if (apiError) {
      setApiError('')
    }
    if (showDiscardConfirm) {
      setShowDiscardConfirm(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors = validateProduct(formData, reservedStock)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setApiError('')
    try {
      await onSubmit({
        ...(product?.productId ? { productId: product.productId } : {}),
        ...(product?.productId && product?.version !== undefined && product?.version !== null
          ? { version: product.version }
          : {}),
        name: formData.name.trim(),
        category: formData.category.trim(),
        brand: formData.brand.trim(),
        price: Number(formData.price),
        physicalStock: Number(formData.stock),
      })
    } catch (error) {
      setApiError(error?.message || 'Unable to save product. Please try again.')
    }
  }

  return (
    <>
      <DialogPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 bg-overlay',
          'ei-transition data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
        )}
      />
      <DialogPrimitive.Content
        onEscapeKeyDown={(event) => {
          if (isSubmitting || isDirty) {
            event.preventDefault()
            requestClose()
          }
        }}
        onPointerDownOutside={(event) => {
          if (isSubmitting || isDirty) {
            event.preventDefault()
            requestClose()
          }
        }}
        className={cn(
          'fixed inset-y-0 right-0 z-[55] flex w-full flex-col sm:w-[440px]',
          'border-l border-border bg-surface text-foreground shadow-dialog',
          'focus:outline-none',
        )}
      >
      {/* Drawer header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
        <div className="flex flex-col gap-0.5">
          <DialogPrimitive.Title className="text-[18px] font-semibold leading-snug text-foreground">
            {isEditing ? 'Edit product' : 'Add product'}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="text-[13px] text-muted-foreground">
            {isEditing
              ? 'Update product details and stock quantity.'
              : 'Add a new product to your inventory.'}
          </DialogPrimitive.Description>
        </div>
        <button
          type="button"
          onClick={requestClose}
          disabled={isSubmitting}
          aria-label="Close product form"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Unsaved changes confirmation bar */}
      {showDiscardConfirm && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-3 border-b border-warning-border bg-warning-subtle px-6 py-3"
        >
          <span className="text-[13px] font-medium text-foreground">
            Discard unsaved changes?
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDiscardConfirm(false)}
            >
              Keep editing
            </Button>
            <Button variant="destructive" size="sm" onClick={onClose}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Form body */}
      <form
        id="product-drawer-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
      >
        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[13px] text-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        )}

        <FormField
          label="Product name"
          name="name"
          required
          value={formData.name}
          error={errors.name}
          maxLength={150}
          disabled={isSubmitting}
          onChange={handleChange}
          placeholder="e.g. OnePlus Buds 3R"
          autoFocus
        />

        <FormField
          label="Category"
          name="category"
          required
          value={formData.category}
          error={errors.category}
          maxLength={100}
          disabled={isSubmitting}
          onChange={handleChange}
          placeholder="e.g. Electronics"
        />

        <FormField
          label="Brand"
          name="brand"
          required
          value={formData.brand}
          error={errors.brand}
          maxLength={100}
          disabled={isSubmitting}
          onChange={handleChange}
          placeholder="e.g. OnePlus"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Selling price (₹)"
            name="price"
            type="number"
            required
            min="0.1"
            step="0.01"
            inputMode="decimal"
            value={formData.price}
            error={errors.price}
            disabled={isSubmitting}
            onChange={handleChange}
            placeholder="0.00"
            className="tabular-nums"
          />
          <FormField
            label={isEditing ? 'Physical stock quantity' : 'Initial stock quantity'}
            name="stock"
            type="number"
            required
            min={String(reservedStock)}
            step="1"
            inputMode="numeric"
            value={formData.stock}
            error={errors.stock}
            disabled={isSubmitting}
            onChange={handleChange}
            placeholder="0"
            className="tabular-nums"
          />
        </div>
        {isEditing && reservedStock > 0 && (
          <p className="rounded-sm border border-warning-border bg-warning-subtle px-3 py-2 text-[12px] text-foreground tabular-nums">
            Currently reserved: <strong>{reservedStock}</strong>. Available stock updates
            automatically to physical − reserved.
          </p>
        )}
      </form>

      {/* Drawer footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-6 py-4">
        <Button variant="outline" onClick={requestClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" form="product-drawer-form" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>
            {isSubmitting
              ? isEditing
                ? 'Saving…'
                : 'Adding…'
              : isEditing
                ? 'Save changes'
                : 'Add product'}
          </span>
        </Button>
      </div>
      </DialogPrimitive.Content>
    </>
  )
}

function FormField({
  label,
  name,
  type = 'text',
  required = false,
  value,
  error,
  onChange,
  className,
  ...inputProps
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`drawer-${name}`} required={required}>
        {label}
      </Label>
      <Input
        id={`drawer-${name}`}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `drawer-${name}-error` : undefined}
        className={className}
        {...inputProps}
      />
      {error && (
        <span id={`drawer-${name}-error`} className="text-[12px] text-error">
          {error}
        </span>
      )}
    </div>
  )
}

export default ProductForm
