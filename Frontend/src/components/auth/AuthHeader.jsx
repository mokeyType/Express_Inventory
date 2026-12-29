/**
 * Compact authentication page heading and supporting description.
 */
function AuthHeader({ title, description }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foreground">
        {title}
      </h1>
      {description && (
        <p className="text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      )}
    </div>
  )
}

export { AuthHeader }
