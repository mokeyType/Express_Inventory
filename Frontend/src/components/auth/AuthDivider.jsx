/**
 * Subtle horizontal divider separating social sign-in and email/password forms.
 */
function AuthDivider({ text = 'or continue with email' }) {
  return (
    <div className="relative flex items-center py-0.5" role="separator">
      <div className="flex-1 border-t border-border" />
      <span className="shrink-0 px-3 text-[12px] text-muted-foreground">{text}</span>
      <div className="flex-1 border-t border-border" />
    </div>
  )
}

export { AuthDivider }
