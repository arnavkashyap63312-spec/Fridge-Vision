import { useEffect, useState } from 'react'
import { ServerOff, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SERVER_REACHABLE_EVENT, SERVER_UNREACHABLE_EVENT } from '../utils/connectivity'

export default function ConnectionNotice() {
  const { t } = useTranslation()
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  )
  const [serverUnreachable, setServerUnreachable] = useState(false)

  useEffect(() => {
    const handleOffline = () => {
      setOffline(true)
      setServerUnreachable(false)
    }
    const handleOnline = () => {
      setOffline(false)
      setServerUnreachable(false)
    }
    const handleServerUnreachable = () => {
      if (navigator.onLine !== false) setServerUnreachable(true)
    }
    const handleServerReachable = () => {
      setServerUnreachable(false)
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    window.addEventListener(SERVER_UNREACHABLE_EVENT, handleServerUnreachable)
    window.addEventListener(SERVER_REACHABLE_EVENT, handleServerReachable)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener(SERVER_UNREACHABLE_EVENT, handleServerUnreachable)
      window.removeEventListener(SERVER_REACHABLE_EVENT, handleServerReachable)
    }
  }, [])

  const mode = offline ? 'offline' : serverUnreachable ? 'server' : null
  if (!mode) return null

  const isOffline = mode === 'offline'

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center px-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] md:top-auto md:bottom-6 md:px-4 md:pt-0">
      <div
        role="status"
        aria-live="polite"
        className="fv-safe-card pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-[16px] border border-soon-border bg-surface/95 px-4 py-3 text-ink shadow-[var(--shadow-float)] backdrop-blur-md"
      >
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soon-soft text-soon-soft-ink"
        >
          {isOffline ? <WifiOff size={16} /> : <ServerOff size={16} />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-navy">
            {t(isOffline ? 'pwa.offlineTitle' : 'pwa.serverTitle')}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {t(isOffline ? 'pwa.offlineBody' : 'pwa.serverBody')}
          </p>
        </div>
      </div>
    </div>
  )
}
