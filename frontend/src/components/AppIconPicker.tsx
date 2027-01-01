import { useTranslation } from 'react-i18next'
import { useSettings } from '../context/useSettings'
import type { AppIcon } from '../context/context'

const OPTIONS: { id: AppIcon; labelKey: string; src: string; bg: string }[] = [
  { id: 'light', labelKey: 'pwa.appIconLight', src: '/brand/fridge-vision-mark.png', bg: '#F7F4ED' },
  { id: 'dark', labelKey: 'pwa.appIconDark', src: '/brand/fridge-vision-mark-dark.png', bg: '#171B18' },
]

export default function AppIconPicker({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { appIcon, setAppIcon } = useSettings()

  return (
    <div
      role="radiogroup"
      aria-label={t('pwa.appIconPickerLabel')}
      className={`inline-grid grid-cols-2 gap-1 rounded-[12px] border border-line bg-bg/80 p-1 ${className}`}
    >
      {OPTIONS.map((option) => {
        const active = appIcon === option.id
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setAppIcon(option.id)}
            className={[
              'inline-flex max-md:min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-line"
              style={{ backgroundColor: option.bg }}
            >
              <img src={option.src} alt="" className="h-full w-full object-cover" draggable={false} />
            </span>
            <span>{t(option.labelKey)}</span>
          </button>
        )
      })}
    </div>
  )
}
