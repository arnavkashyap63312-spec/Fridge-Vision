import { useState, type FormEvent } from 'react'
import { uploadScan } from '../api/client'
import type { FridgeItem, ScanType } from '../api/types'

interface Props {
  onScanned: (items: FridgeItem[]) => void
}

export default function ScanUpload({ onScanned }: Props) {
  const [scanType, setScanType] = useState<ScanType>('fridge_photo')
  const [file,     setFile]     = useState<File | null>(null)
  const [busy,     setBusy]     = useState(false)
  const [error,    setError]    = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      onScanned(await uploadScan(scanType, file))
      setFile(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Duolingo tactile segment selector */}
      <fieldset className="flex gap-2">
        {(['fridge_photo', 'receipt'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setScanType(t)}
            className={`flex-1 py-2.5 px-3 text-xs font-black cursor-pointer rounded-2xl ${
              scanType === t
                ? 'duo-btn-emerald'
                : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
            }`}
          >
            {t === 'fridge_photo' ? '📷 Fridge Photo' : '🧾 Receipt'}
          </button>
        ))}
      </fieldset>

      {/* File upload drop area */}
      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Select Image (JPEG, PNG, WEBP)</span>
        <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 p-6 text-center hover:border-emerald-500 hover:bg-emerald-50/20 dark:border-white/10 dark:hover:border-emerald-500/50 transition-all cursor-pointer">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <span className="text-3xl mb-1">📸</span>
          <span className="text-xs font-extrabold text-gray-700 dark:text-gray-200">
            {file ? file.name : 'Click or drag image to upload'}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5">
            Supports camera capture on mobile
          </span>
        </div>
      </label>

      {/* Image preview */}
      {file && (
        <div className="animate-jelly-pop overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10 max-h-64 flex justify-center bg-gray-50 dark:bg-black/20">
          <img
            src={URL.createObjectURL(file)}
            alt="preview"
            className="h-auto max-h-60 w-auto object-contain rounded-xl"
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="rounded-2xl bg-red-100 p-3 text-xs font-bold text-red-800 border border-red-300">
          ⚠️ {error}
        </p>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={busy || !file}
        className="duo-btn-emerald w-full py-3 text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {busy ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span>Scanning… AI is analyzing items</span>
          </>
        ) : (
          <span>✨ Analyze with AI</span>
        )}
      </button>
    </form>
  )
}
