import { useContext } from 'react'
import { SoundContext } from './soundContext'

export function useSoundEffects() {
  const context = useContext(SoundContext)
  if (!context) throw new Error('useSoundEffects must be used within SoundProvider')
  return context
}
