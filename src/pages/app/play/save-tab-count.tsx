// Something waiting to enter the game stands out; a plain total doesn't.
export function SaveTabCount ({ value, highlight = false }: { value?: number, highlight?: boolean }) {
  if (!value) return null

  return (
    <span className={highlight
      ? 'ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[0.65rem] font-bold leading-none text-primary-foreground'
      : 'ml-1.5 text-xs text-muted-foreground'}
    >
      {value}
    </span>
  )
}
