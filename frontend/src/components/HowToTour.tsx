import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useAnimatedExit } from '../hooks/useAnimatedExit'
import { GUIDED_TOUR_SELECTOR, markHowToSeen, skipAllHowTos } from '../utils/howTo'
import { Button } from './ui'

export interface HowToStep {
  id: string
  title: string
  body: string
  illustration: ReactNode
}

interface Props {
  steps: HowToStep[]
  storageKey: string
  onClose: () => void
  ariaLabel?: string
}

export default function HowToTour({
  steps,
  storageKey,
  onClose,
  ariaLabel,
}: Props) {
  const { t } = useTranslation()
  const [stepIndex, setStepIndex] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const { closing, dismiss } = useAnimatedExit(onClose)
  const finish = () => {
    markHowToSeen(storageKey)
    dismiss()
  }

  const total = steps.length
  const safeIndex = Math.min(stepIndex, Math.max(total - 1, 0))
  const step = steps[safeIndex]
  const isLast = safeIndex === total - 1

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [finish])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  // Never fight another guided tour for the screen: step aside if one starts.
  useEffect(() => {
    const checkForGuidedTour = () => {
      if (document.querySelector(GUIDED_TOUR_SELECTOR)) dismiss()
    }
    checkForGuidedTour()
    const observer = new MutationObserver(checkForGuidedTour)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-guided-tour'],
    })
    return () => observer.disconnect()
  }, [dismiss])

  if (!step) return null

  const dismissAll = () => {
    markHowToSeen(storageKey)
    skipAllHowTos()
    dismiss()
  }

  const goNext = () => {
    setDirection('forward')
    setStepIndex((prev) => Math.min(prev + 1, total - 1))
  }

  const goBack = () => {
    setDirection('back')
    setStepIndex((prev) => Math.max(prev - 1, 0))
  }

  const transitionClass =
    direction === 'forward' ? 'animate-step-forward' : 'animate-step-back'

  return createPortal(
    <div
      className={`fv-modal-overlay fv-sheet-overlay fixed inset-0 z-50 overflow-y-auto bg-black/45 backdrop-blur-xs ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) finish()
      }}
    >
      <div
        className="fv-safe-pad-sm fv-sheet-host flex min-h-full items-center justify-center"
        onClick={(event) => {
          if (event.target === event.currentTarget) finish()
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel ?? t('howToUi.defaultAriaLabel')}
          data-howto-tour="active"
          className="fv-howto-card fv-sheet-panel relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[430px] flex-col overflow-y-auto rounded-[22px] border border-line bg-surface p-4 text-ink shadow-[var(--shadow-modal)] sm:p-6"
        >
          <div className="flex shrink-0 items-center justify-end gap-1">
            <button
              type="button"
              onClick={dismissAll}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {t('howToUi.skipAll')}
            </button>
            <button
              type="button"
              onClick={finish}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-muted shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {t('howToUi.skip')}
            </button>
          </div>

          <div
            key={step.id}
            className={`${transitionClass} fv-howto-body flex flex-col items-center text-center`}
          >
            <div className="fv-howto-illustration mx-auto flex w-full items-center justify-center rounded-[20px] border border-line bg-surface p-2.5 shadow-[var(--shadow-soft)] sm:p-3.5">
              {step.illustration}
            </div>

            <h2 className="fv-howto-title mt-4 font-display text-xl font-semibold tracking-[-0.01em] text-navy sm:text-2xl">
              {step.title}
            </h2>
            <p className="fv-howto-text mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
              {step.body}
            </p>
          </div>

          <footer className="fv-howto-footer mt-4 shrink-0">
            <div className="grid grid-cols-3 items-center gap-2">
              <div className="justify-self-start">
                {safeIndex > 0 ? (
                  <Button size="sm" variant="ghost" onClick={goBack}>
                    <ArrowLeft size={15} />
                    <span>{t('howToUi.back')}</span>
                  </Button>
                ) : null}
              </div>

              <div
                className="flex items-center justify-center gap-1.5"
                role="status"
                aria-label={t('howToUi.stepOf', { current: safeIndex + 1, total })}
              >
                {steps.map((item, index) => (
                  <span
                    key={item.id}
                    aria-hidden="true"
                    className={[
                      'h-1.5 rounded-full transition-all duration-200',
                      index === safeIndex ? 'w-5 bg-primary' : 'w-1.5 bg-line-strong',
                    ].join(' ')}
                  />
                ))}
              </div>

              <div className="justify-self-end">
                {isLast ? (
                  <Button size="sm" variant="primary" onClick={finish}>
                    <Check size={14} />
                    <span>{t('howToUi.gotIt')}</span>
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={goNext}>
                    <span>{t('howToUi.next')}</span>
                    <ArrowRight size={15} />
                  </Button>
                )}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>,
    document.body,
  )
}
