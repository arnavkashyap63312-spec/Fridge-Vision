import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, UtensilsCrossed } from 'lucide-react'
import type { Recipe } from '../api/types'

interface Props {
  recipe: Recipe
  onGenerateImage: (id: string) => Promise<Recipe>
  aspectClass?: string
  roundedClass?: string
  autoGenerate?: boolean
  showRetryOnFailure?: boolean
}

// Track attempted IDs at module level so tab switches / re-renders never
// trigger duplicate paid image generation calls.
const attemptedIds = new Set<string>()
const failedErrors = new Map<string, string>()

export default function RecipeImage({
  recipe,
  onGenerateImage,
  aspectClass = 'aspect-[16/10]',
  roundedClass = 'rounded-[14px]',
  autoGenerate = true,
  showRetryOnFailure = true,
}: Props) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgBroken, setImgBroken] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(
    () => failedErrors.get(recipe.id) ?? null
  )

  const hasValidUrl = Boolean(
    recipe.image_url && recipe.image_url !== 'string' && !imgBroken
  )

  useEffect(() => {
    setImgBroken(false)
    setImgLoaded(false)
    setErrorMsg(failedErrors.get(recipe.id) ?? null)
  }, [recipe.id, recipe.image_url])

  useEffect(() => {
    if (!autoGenerate) return
    if (recipe.image_url && recipe.image_url !== 'string') return
    if (attemptedIds.has(recipe.id)) return

    attemptedIds.add(recipe.id)
    let cancelled = false
    setGenerating(true)
    setErrorMsg(null)

    onGenerateImage(recipe.id)
      .then(() => {
        if (!cancelled) {
          failedErrors.delete(recipe.id)
          setErrorMsg(null)
        }
      })
      .catch((err) => {
        const msg = (err as Error)?.message || 'Image unavailable'
        failedErrors.set(recipe.id, msg)
        if (!cancelled) setErrorMsg(msg)
      })
      .finally(() => {
        if (!cancelled) setGenerating(false)
      })

    return () => {
      cancelled = true
    }
  }, [autoGenerate, recipe.id, recipe.image_url, onGenerateImage])

  const handleRetry = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (generating) return
    attemptedIds.add(recipe.id)
    failedErrors.delete(recipe.id)
    setGenerating(true)
    setErrorMsg(null)
    setImgBroken(false)
    setImgLoaded(false)
    try {
      await onGenerateImage(recipe.id)
    } catch (err) {
      const msg = (err as Error)?.message || 'Image unavailable'
      failedErrors.set(recipe.id, msg)
      setErrorMsg(msg)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div
      className={[
        'relative w-full overflow-hidden border border-line bg-surface-subtle/80',
        aspectClass,
        roundedClass,
      ].join(' ')}
    >
      {hasValidUrl && (
        <img
          src={recipe.image_url!}
          alt={recipe.title}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgBroken(true)}
          className={[
            'h-full w-full object-cover transition-opacity duration-300',
            imgLoaded ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
          loading="lazy"
        />
      )}

      {(!hasValidUrl || !imgLoaded) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-muted bg-gradient-to-br from-surface-subtle via-bg to-surface-subtle">
          {generating ? (
            <>
              <Loader2 size={22} className="animate-spin text-navy" />
              <span className="text-xs font-medium">Creating photo…</span>
            </>
          ) : (
            <>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/80 text-navy">
                <UtensilsCrossed size={18} strokeWidth={1.6} />
              </span>
              {errorMsg ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-muted">
                    Photo unavailable
                  </p>
                  {showRetryOnFailure && (
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-navy hover:bg-surface-hover cursor-pointer"
                    >
                      <RefreshCw size={11} />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              ) : !hasValidUrl ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-navy hover:bg-surface-hover cursor-pointer"
                >
                  <RefreshCw size={11} />
                  <span>Generate photo</span>
                </button>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  )
}
