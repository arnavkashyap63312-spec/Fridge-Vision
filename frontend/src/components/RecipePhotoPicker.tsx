import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, ExternalLink, ImageUp, Loader2, X } from 'lucide-react'
import { searchRecipePhotos } from '../api/client'
import type { Recipe, RecipePhotoOption } from '../api/types'
import { useAnimatedExit } from '../hooks/useAnimatedExit'
import { Button } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  recipe: Recipe
  onClose: () => void
  onChoosePhoto: (recipeId: string, photoId: number) => Promise<Recipe>
  onUploadPhoto: (recipeId: string, file: File) => Promise<Recipe>
}

export default function RecipePhotoPicker({
  recipe,
  onClose,
  onChoosePhoto,
  onUploadPhoto,
}: Props) {
  const [loading, setLoading] = useState(true)
  const [photos, setPhotos] = useState<RecipePhotoOption[]>([])
  const [query, setQuery] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectingId, setSelectingId] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { closing, dismiss } = useAnimatedExit(onClose)
  const { playSound } = useSoundEffects()

  const busy = selectingId !== null || uploading

  useEffect(() => {
    let cancelled = false
    searchRecipePhotos(recipe.id)
      .then((result) => {
        if (cancelled) return
        setPhotos(result.photos)
        setQuery(result.query)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError((err as Error)?.message || 'Could not load photos right now.')
        playSound('error')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [recipe.id, playSound])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectingId === null && !uploading) dismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dismiss, selectingId, uploading])

  const handleSelect = async (photo: RecipePhotoOption) => {
    if (busy) return
    setSelectingId(photo.id)
    setError(null)
    try {
      await onChoosePhoto(recipe.id, photo.id)
      playSound('editSave')
      dismiss()
    } catch (err) {
      setError((err as Error)?.message || 'Could not use that photo right now.')
      playSound('error')
      setSelectingId(null)
    }
  }

  const handleUpload = async (file: File | undefined) => {
    if (!file || busy) return
    setUploading(true)
    setError(null)
    try {
      await onUploadPhoto(recipe.id, file)
      playSound('editSave')
      dismiss()
    } catch (err) {
      setError((err as Error)?.message || 'Could not upload that photo right now.')
      playSound('error')
      setUploading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change recipe photo"
      className={`fv-modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-xs ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) dismiss()
      }}
    >
      <div className="fv-modal-panel relative my-8 w-full max-w-2xl rounded-[16px] border border-line bg-surface p-5 text-ink shadow-[var(--shadow-modal)] sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">Change photo</h2>
            <p className="mt-1 text-xs text-muted">
              Pick a free food photo{query ? ` for “${query}”` : ''} or upload your own.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            disabled={busy}
            aria-label="Close photo picker"
            className="rounded-[10px] p-1.5 text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-line bg-surface-subtle/50 text-muted">
              <Loader2 size={22} className="animate-spin text-navy" />
              <span className="text-xs font-medium">Finding photos…</span>
            </div>
          ) : photos.length === 0 ? (
            <div className="flex min-h-[160px] flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-line bg-surface-subtle/50 px-4 text-center">
              <p className="text-sm font-medium text-ink">
                {error ? 'Photo search is unavailable right now.' : 'No photos matched this recipe.'}
              </p>
              <p className="text-xs text-muted">
                {error
                  ? 'You can still upload your own photo with the button below.'
                  : 'Try uploading your own photo with the button below.'}
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {photos.map((photo) => {
                const selected = selectingId === photo.id
                const disabled = busy && !selected
                return (
                  <li key={photo.id}>
                    <button
                      type="button"
                      data-sound="none"
                      onClick={() => handleSelect(photo)}
                      disabled={disabled}
                      aria-label={
                        photo.tags
                          ? `Choose photo of ${photo.tags}`
                          : 'Choose this photo'
                      }
                      className={[
                        'group relative block aspect-[4/3] w-full overflow-hidden rounded-[12px] border bg-surface-subtle cursor-pointer transition-all',
                        selected
                          ? 'border-navy ring-2 ring-navy/25'
                          : 'border-line hover:border-line-strong hover:shadow-[var(--shadow-card)]',
                        disabled ? 'cursor-not-allowed opacity-55' : '',
                      ].join(' ')}
                    >
                      <img
                        src={photo.preview_url}
                        alt={photo.tags || recipe.title}
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {selected && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <Loader2 size={22} className="animate-spin text-white" />
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <a
            href="https://pixabay.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-navy"
          >
            <span>Photo from Pixabay</span>
            <ExternalLink size={11} />
          </a>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                void handleUpload(file)
              }}
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <ImageUp size={14} />
              )}
              <span>{uploading ? 'Uploading…' : 'Upload my own'}</span>
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={onClose}>
              <Check size={14} />
              <span>Done</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
