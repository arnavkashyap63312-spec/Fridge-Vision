import { useTranslation } from 'react-i18next'

interface Props {
  onClick: () => void
  label: string
  className?: string
}

export default function HowToHelpButton({ onClick, label, className = '' }: Props) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={t('howToUi.helpTitle')}
      className={[
        "relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-sm font-semibold text-muted shadow-[var(--shadow-card)] transition-colors after:absolute after:-inset-1 after:content-[''] hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        className,
      ].join(' ')}
    >
      ?
    </button>
  )
}
