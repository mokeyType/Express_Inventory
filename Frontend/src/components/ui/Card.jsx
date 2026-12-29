import { cn } from '@/lib/utils'

function Card({ className, ref, ...props }) {
  return (
    <div
      ref={ref}
      className={cn('rounded-md border border-border bg-surface text-foreground', className)}
      {...props}
    />
  )
}

function CardHeader({ className, ref, ...props }) {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col gap-1 p-5 pb-3', className)}
      {...props}
    />
  )
}

function CardTitle({ className, ref, ...props }) {
  return (
    <h3
      ref={ref}
      className={cn('text-[16px] font-semibold leading-snug text-foreground', className)}
      {...props}
    />
  )
}

function CardDescription({ className, ref, ...props }) {
  return (
    <p
      ref={ref}
      className={cn('text-[13px] leading-relaxed text-muted-foreground', className)}
      {...props}
    />
  )
}

function CardContent({ className, ref, ...props }) {
  return <div ref={ref} className={cn('p-5 pt-0', className)} {...props} />
}

function CardFooter({ className, ref, ...props }) {
  return (
    <div
      ref={ref}
      className={cn('flex items-center gap-2 border-t border-border px-5 py-3', className)}
      {...props}
    />
  )
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }
