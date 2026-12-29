import { Download, Smartphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { usePwaInstall } from '../context/usePwaInstall'
import { Button, Card } from './ui'
import IosInstallSteps from './IosInstallSteps'

export default function InstallAppCard() {
  const { t } = useTranslation()
  const { isInstalled, isIos, canPromptInstall, promptInstall } = usePwaInstall()

  if (isInstalled) return null

  return (
    <section className="space-y-2">
      <h2 className="px-1 text-[13px] font-semibold text-muted">
        {t('pwa.settingsSection')}
      </h2>
      <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-primary-border bg-primary-soft text-primary-soft-ink"
          >
            {isIos ? <Smartphone size={15} /> : <Download size={15} />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">{t('pwa.installTitle')}</p>
            {isIos ? (
              <IosInstallSteps />
            ) : canPromptInstall ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {t('pwa.settingsInstallDesc')}
              </p>
            ) : (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {t('pwa.installFallback')}
              </p>
            )}
          </div>
        </div>

        {!isIos && canPromptInstall && (
          <Button
            variant="secondary"
            size="sm"
            className="min-h-11 shrink-0 sm:min-h-0"
            onClick={() => void promptInstall()}
          >
            <Download size={14} />
            <span>{t('pwa.installButton')}</span>
          </Button>
        )}
      </Card>
    </section>
  )
}
