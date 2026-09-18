import { useState, type FormEvent } from 'react'
import { uploadScan } from '../api/client'
import type { FridgeItem, ScanType } from '../api/types'

interface Props {
  onScanned: (items: FridgeItem[]) => void
}

export default function ScanUpload({ onScanned }: Props) {
  const [scanType, setScanType] = useState<ScanType>('fridge_photo')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      <fieldset className="flex gap-2">
        {(['fridge_photo', 'receipt'] as const).map((t) => (
          <label
            key={t}
            className={`flex-1 cursor-pointer rounded-md border px-3 py-2 text-center text-sm ${
              scanType === t ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-gray-300'
            }`}
          >
            <input type="radio" className="sr-only" checked={scanType === t} onChange={() => setScanType(t)} />
            {t === 'fridge_photo' ? 'Fridge photo' : 'Receipt'}
          </label>
        ))}
      </fieldset>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Image (JPEG, PNG, WEBP)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm hover:file:bg-gray-200"
        />
      </label>

      {file && <img src={URL.createObjectURL(file)} alt="preview" className="max-h-64 rounded-md object-contain" />}

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={busy || !file}
        className="w-full rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? 'Scanning… this can take a few seconds' : 'Scan'}
      </button>
    </form>
  )
}
