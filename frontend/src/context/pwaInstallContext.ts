import { createContext } from 'react'

export interface PwaInstallContextValue {
  isInstalled: boolean
  isIos: boolean
  canPromptInstall: boolean
  showTip: boolean
  promptInstall: () => Promise<void>
  dismissTip: () => void
}

export const PwaInstallContext = createContext<PwaInstallContextValue | null>(null)
