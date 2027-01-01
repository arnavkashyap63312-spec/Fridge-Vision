import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useAnimatedExit } from '../hooks/useAnimatedExit'
import { Button } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  isOpen: boolean
  title: string
  description: string
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation()
  const { closing, dismiss } = useAnimatedExit(onCancel, isOpen)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const { playSound } = useSoundEffects()

  if (!isOpen) return null

  const handleConfirm = async () => {
    setConfirmError(null)
    try {
      await onConfirm()
      dismiss()
    } catch (err) {
      setConfirmError((err as Error).message || t('confirmDialog.errorFallback'))
      playSound('error')
    }
  }

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className={`fv-modal-overlay fv-sheet-overlay fv-safe-pad fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) dismiss()
      }}
    >
      <div className="fv-modal-panel fv-sheet-panel w-full max-w-sm rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-modal)]">
        <h2 id="confirm-dialog-title" className="text-base font-semibold text-navy">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-muted leading-relaxed">{description}</p>
        {confirmError && (
          <p className="mt-3 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-xs font-medium text-urgent-soft-ink">
            {confirmError}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={dismiss} disabled={busy || closing}>
            {t('confirmDialog.cancel')}
          </Button>
          <Button size="sm" variant="danger" data-sound="delete" onClick={handleConfirm} disabled={busy || closing}>
            {busy ? t('confirmDialog.deleting') : confirmLabel ?? t('confirmDialog.defaultConfirmLabel')}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
