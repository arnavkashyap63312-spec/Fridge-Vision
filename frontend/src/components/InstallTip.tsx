import { Download, Smartphone, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { usePwaInstall } from '../context/usePwaInstall'
import { Button } from './ui'
import IosInstallSteps from './IosInstallSteps'

export default function InstallTip() {
  const { t } = useTranslation()
  const { showTip, isIos, canPromptInstall, promptInstall, dismissTip } = usePwaInstall()

  if (!showTip) return null

  return (
    <aside
      aria-label={t('pwa.installTitle')}
      className="animate-fade-in mb-3 rounded-[16px] border border-primary-border bg-primary-soft px-3.5 py-2.5 text-primary-soft-ink shadow-[var(--shadow-card)] sm:mb-5 sm:px-4 sm:py-3"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-primary-border bg-surface text-primary-soft-ink"
        >
          {isIos ? <Smartphone size={17} /> : <Download size={17} />}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-navy">{t('pwa.installTitle')}</p>
          {isIos ? (
            <IosInstallSteps />
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-primary-soft-ink">
              {t('pwa.tipBody')}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-start gap-1">
          {canPromptInstall && !isIos && (
            <Button
              size="sm"
              variant="primary"
              className="min-h-11 sm:min-h-0"
              onClick={() => void promptInstall()}
            >
              <Download size={14} />
              <span>{t('pwa.installButton')}</span>
            </Button>
          )}
          <button
            type="button"
            onClick={dismissTip}
            aria-label={t('pwa.dismiss')}
            title={t('pwa.dismiss')}
            className="-mr-1 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary-soft-ink/80 transition-colors hover:bg-surface/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/35 sm:h-9 sm:w-9"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
