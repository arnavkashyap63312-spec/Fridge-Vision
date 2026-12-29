import { createContext } from 'react'
import type { SoundName } from '../audio/soundEffects'

export interface SoundContextValue {
  enabled: boolean
  setEnabled: (enabled: boolean) => void
  volume: number
  setVolume: (volume: number) => void
  playSound: (name: SoundName, allowWhenDisabled?: boolean) => void
  unlockAudio: () => void
  playSoundIfAllowed: (name: SoundName, skipSeconds?: number, claim?: () => boolean) => Promise<boolean>
  stopSounds: () => void
  setAppMuted: (muted: boolean) => void
}

export const SoundContext = createContext<SoundContextValue | null>(null)
