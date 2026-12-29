import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PwaInstallContext } from './pwaInstallContext'

const INSTALL_TIP_DISMISSED_KEY = 'fv_install_tip_dismissed'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>
}

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return standalone || iosStandalone
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [isInstalled, setIsInstalled] = useState(isStandaloneDisplay)
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIos] = useState(detectIos)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(INSTALL_TIP_DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    const standaloneQuery = window.matchMedia('(display-mode: standalone)')
    const onDisplayModeChange = () => {
      if (isStandaloneDisplay()) setIsInstalled(true)
    }
    standaloneQuery.addEventListener('change', onDisplayModeChange)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
      standaloneQuery.removeEventListener('change', onDisplayModeChange)
    }
  }, [])

  const dismissTip = useCallback(() => {
    setDismissed(true)
    try {
      localStorage.setItem(INSTALL_TIP_DISMISSED_KEY, '1')
    } catch {
      // Storage can be unavailable in private/restricted browsing.
    }
  }, [])

  const promptInstall = useCallback(async () => {
    const event = promptEvent
    if (!event) return
    setPromptEvent(null)
    try {
      await event.prompt()
      const choice = await event.userChoice
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
      } else {
        dismissTip()
      }
    } catch {
      // The browser may reject a stale prompt; Settings keeps the manual instructions.
    }
  }, [dismissTip, promptEvent])

  const value = useMemo(
    () => ({
      isInstalled,
      isIos,
      canPromptInstall: promptEvent !== null,
      showTip: !isInstalled && !dismissed && (isIos || promptEvent !== null),
      promptInstall,
      dismissTip,
    }),
    [dismissTip, dismissed, isInstalled, isIos, promptEvent, promptInstall],
  )

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>
}
