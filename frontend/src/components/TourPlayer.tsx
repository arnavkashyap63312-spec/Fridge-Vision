import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { useAnimatedExit } from '../hooks/useAnimatedExit'

interface Props {
  open: boolean
  onClose: () => void
}

export default function TourPlayer({ open, onClose }: Props) {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerRef = useRef<HTMLElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const { closing, dismiss } = useAnimatedExit(onClose, open)

  const closeTour = useCallback(() => {
    // Stop audio at the click, while the app's short modal exit animation runs.
    videoRef.current?.pause()
    setPlaying(false)
    dismiss()
  }, [dismiss])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeTour()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, closeTour])

  useEffect(() => {
    if (!open) return
    setCurrentTime(0)
    setPlaying(false)
    if (videoRef.current) videoRef.current.currentTime = 0
  }, [open])

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === playerRef.current)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  if (!open) return null

  const togglePlayback = async () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      try {
        await video.play()
      } catch {
        setPlaying(false)
      }
    } else {
      video.pause()
    }
  }

  const seek = (time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time
    setCurrentTime(time)
  }

  const changeVolume = (value: number) => {
    setVolume(value)
    if (videoRef.current) videoRef.current.volume = value
    setMuted(value === 0)
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (playerRef.current?.requestFullscreen) await playerRef.current.requestFullscreen()
      else {
        const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
        video?.webkitEnterFullscreen?.()
      }
    } catch {
      // Fullscreen can be unavailable in embedded or restricted browser contexts.
    }
  }

  const formatTime = (value: number) => {
    const seconds = Math.max(0, Math.floor(value || 0))
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }

  return (
    <div
      className={`fv-modal-overlay fv-sheet-overlay fv-tour-pad fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#151914]/75 backdrop-blur-sm ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeTour()
      }}
      role="presentation"
    >
      <section
        ref={playerRef}
        className="fv-modal-panel fv-sheet-panel fv-tour-panel w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-modal)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 id="tour-title" className="font-display text-lg font-semibold text-navy">{t('tourPlayer.title')}</h2>
            <p className="text-xs text-muted">{t('tourPlayer.subtitle')}</p>
          </div>
          <button type="button" onClick={closeTour} aria-label={t('tourPlayer.closeTour')} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-subtle hover:text-ink">
            <X size={19} />
          </button>
        </header>
        <div className="bg-[#171B18]">
          <video
            ref={videoRef}
            className="aspect-video max-h-[62dvh] w-full bg-[#F7F4ED] object-contain"
            src="/videos/fridge-vision-tour.mp4"
            preload="metadata"
            playsInline
            muted={muted}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onLoadedMetadata={(event) => {
              setDuration(event.currentTarget.duration)
              setCurrentTime(event.currentTarget.currentTime)
              event.currentTarget.volume = volume
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
          />
          <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-2 sm:px-5 sm:pb-4 sm:pt-3">
            <input
              aria-label={t('tourPlayer.tourPosition')}
              type="range"
              min={0}
              max={duration || 1}
              step="0.1"
              value={Math.min(currentTime, duration || 1)}
              onChange={(event) => seek(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-[#AEB99A]"
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#F3F1E8] sm:gap-3">
              <button type="button" onClick={() => void togglePlayback()} aria-label={playing ? t('tourPlayer.pauseTour') : t('tourPlayer.playTour')} className="rounded-full p-2 hover:bg-white/10">
                {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
              </button>
              <span className="min-w-[4.5rem] text-xs tabular-nums text-[#D1D5C9]">{formatTime(currentTime)} / {formatTime(duration)}</span>
              <button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? t('tourPlayer.unmuteTour') : t('tourPlayer.muteTour')} className="rounded-full p-2 hover:bg-white/10">
                {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </button>
              <input
                aria-label={t('tourPlayer.tourVolume')}
                type="range"
                min={0}
                max={1}
                step="0.05"
                value={muted ? 0 : volume}
                onChange={(event) => changeVolume(Number(event.target.value))}
                className="h-2 w-20 cursor-pointer accent-[#AEB99A] sm:w-24"
              />
              <button type="button" onClick={() => seek(Math.min(duration || 0, currentTime + 12))} className="ml-auto rounded-full px-3 py-2 text-xs font-medium text-[#E1E5D7] hover:bg-white/10">
                {t('tourPlayer.skip12s')}
              </button>
              <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? t('tourPlayer.exitFullscreen') : t('tourPlayer.enterFullscreen')} className="rounded-full p-2 hover:bg-white/10">
                {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
