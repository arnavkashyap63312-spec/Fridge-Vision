import { Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface MobileSettingsButtonProps {
  onClick?: () => void
  active?: boolean
}

/** Inline Settings gear shown beside each page title on phones (<768px). */
export default function MobileSettingsButton({ onClick, active = false }: MobileSettingsButtonProps) {
  const { t } = useTranslation()
  if (!onClick) return null

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('nav.settings')}
      aria-current={active ? 'page' : undefined}
      data-sound="page"
      className={[
        'inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors md:hidden',
        active
          ? 'border-primary-border bg-primary text-primary-ink shadow-[var(--shadow-card)]'
          : 'border-line bg-surface text-muted shadow-[var(--shadow-card)] hover:border-line-strong hover:bg-surface-hover hover:text-ink',
      ].join(' ')}
    >
      <Settings size={18} strokeWidth={active ? 2.2 : 1.9} />
    </button>
  )
}
