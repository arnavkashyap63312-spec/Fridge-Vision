import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Camera, Loader2, ReceiptText, RefreshCw, Upload, X } from 'lucide-react'
import { previewScan } from '../api/client'
import type { ScanPreviewResponse, ScanType } from '../api/types'
import { Button } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  onPreview: (preview: ScanPreviewResponse) => void
  scanType?: ScanType
  hideToggle?: boolean
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function ScanUpload({ onPreview, scanType: controlledScanType, hideToggle = false }: Props) {
  const { t } = useTranslation()
  const [internalScanType, setInternalScanType] = useState<ScanType>('fridge_photo')
  const scanType = controlledScanType ?? internalScanType
  const setScanType = setInternalScanType
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busyRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const { playSound } = useSoundEffects()

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const selectFile = (candidate: File | null) => {
    setError(null)
    if (!candidate) {
      setFile(null)
      return
    }
    if (!ACCEPTED_TYPES.includes(candidate.type)) {
      setError(t('scanUpload.invalidImageType'))
      playSound('error')
      return
    }
    setFile(candidate)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files?.[0] ?? null
    selectFile(dropped)
  }

  async function submitScan() {
    if (busyRef.current) return
    if (!file) {
      playSound('error')
      return
    }
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const result = await previewScan(scanType, file)
      onPreview(result)
    } catch (err) {
      setError((err as Error).message || t('scanUpload.aiUnavailableFallback'))
      playSound('error')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await submitScan()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Fridge / Cart or Receipt toggle */}
      {!hideToggle && (
      <fieldset className="grid grid-cols-2 gap-2 rounded-[12px] border border-line bg-bg/70 p-1">
        <legend className="sr-only">{t('scanUpload.scanType')}</legend>
        {(
          [
            { id: 'fridge_photo', label: t('scanUpload.fridgeCart'), icon: Camera },
            { id: 'receipt', label: t('scanUpload.receipt'), icon: ReceiptText },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = scanType === id
          return (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => setScanType(id)}
              aria-pressed={active}
              className={[
                'flex items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50',
                active
                  ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Icon size={16} strokeWidth={1.85} />
              <span>{label}</span>
            </button>
          )
        })}
      </fieldset>
      )}

      {/* Drag & drop zone or image preview */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
        className="sr-only"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
        className="sr-only"
      />

      {!file ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
          }}
          className={[
            'flex flex-col items-center justify-center rounded-[14px] border border-dashed px-6 py-10 text-center transition-colors cursor-pointer',
            dragging
              ? 'border-primary bg-primary-soft/50'
              : 'border-line-strong bg-bg/50 hover:border-navy hover:bg-surface-hover',
          ].join(' ')}
        >
          <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-line bg-surface text-navy">
            <Upload size={20} strokeWidth={1.75} />
          </span>
          <p className="text-sm font-medium text-ink">
            {dragging ? t('scanUpload.dropImage') : t('scanUpload.dragAndDrop')}
          </p>
          <p className="mt-1 text-xs text-muted">{t('scanUpload.formats')}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
            >
              <Upload size={14} />
              <span>{t('scanUpload.chooseFile')}</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation()
                cameraInputRef.current?.click()
              }}
            >
              <Camera size={14} />
              <span>{t('scanUpload.takePhoto')}</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-[14px] border border-line bg-bg/60 p-2">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={t('scanUpload.previewAlt')}
                className="mx-auto max-h-72 w-auto rounded-[10px] object-contain"
              />
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => selectFile(null)}
              aria-label={t('scanUpload.removeSelectedImage')}
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface/95 text-ink shadow-[var(--shadow-card)] hover:bg-surface-hover cursor-pointer disabled:opacity-50"
            >
              <X size={15} />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span className="truncate">{file.name}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 font-medium text-navy hover:underline cursor-pointer disabled:opacity-50"
            >
              {t('scanUpload.replaceImage')}
            </button>
          </div>
        </div>
      )}

      {busy && (
        <div className="flex items-center gap-3 rounded-[12px] border border-line bg-bg/70 px-4 py-3 text-sm text-ink">
          <Loader2 size={17} className="shrink-0 animate-spin text-navy" />
          <div>
            <p className="font-medium">
              {scanType === 'receipt' ? t('scanUpload.readingReceipt') : t('scanUpload.lookingForGroceries')}
            </p>
            <p className="text-xs text-muted">
              {t('scanUpload.busyHint')}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-xs text-urgent-soft-ink"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t('scanUpload.errorTitle')}</p>
            <p className="mt-0.5 opacity-90">{error}</p>
            <button
              type="button"
              onClick={() => void submitScan()}
              disabled={busy || !file}
              className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] border border-urgent-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-urgent-soft-ink transition-colors hover:bg-surface-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={12} />
              <span>{t('scanUpload.tryAgain')}</span>
            </button>
          </div>
        </div>
      )}

      <Button type="submit" variant="primary" data-sound="scan" disabled={busy || !file} className="w-full py-3">
        {busy ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>{t('scanUpload.analyzing')}</span>
          </>
        ) : (
          <span>{t('scanUpload.analyzeWithAi')}</span>
        )}
      </Button>
    </form>
  )
}
