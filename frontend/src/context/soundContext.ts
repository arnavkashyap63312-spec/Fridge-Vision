import { createContext } from 'react'
import type { SoundName } from '../audio/soundEffects'

export type AudioStatusState =
  | 'running'
  | 'suspended'
  | 'interrupted'
  | 'closed'
  | 'not-started'
  | 'unsupported'

export interface AudioStatusSnapshot {
  supported: boolean
  savedEnabled: boolean
  volume: number
  state: AudioStatusState
  sampleRate: number | null
  unlocked: boolean
  hidden: boolean
}

export interface AudioCheckResult extends AudioStatusSnapshot {
  played: boolean
}

export interface SoundContextValue {
  enabled: boolean
  setEnabled: (enabled: boolean) => void
  volume: number
  setVolume: (volume: number) => void
  playSound: (name: SoundName, allowWhenDisabled?: boolean) => boolean
  unlockAudio: () => void
  playSoundIfAllowed: (name: SoundName, skipSeconds?: number, claim?: () => boolean) => Promise<boolean>
  getAudioStatus: () => AudioStatusSnapshot
  playSoundCheck: () => Promise<AudioCheckResult>
  stopSounds: () => void
  setAppMuted: (muted: boolean) => void
}

export const SoundContext = createContext<SoundContextValue | null>(null)
