import { useTranslation } from 'react-i18next'

export default function IosInstallSteps() {
  const { t } = useTranslation()

  return (
    <ol className="mt-1.5 space-y-1 text-xs leading-relaxed text-muted">
      <li className="flex items-start gap-2">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-semibold text-primary-soft-ink"
        >
          1
        </span>
        <span>{t('pwa.iosStep1')}</span>
      </li>
      <li className="flex items-start gap-2">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-semibold text-primary-soft-ink"
        >
          2
        </span>
        <span>{t('pwa.iosStep2')}</span>
      </li>
    </ol>
  )
}
