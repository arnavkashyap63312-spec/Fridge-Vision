import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { synthesizeSound, type SoundName } from '../audio/soundEffects'
import { SoundContext, type AudioCheckResult, type AudioStatusSnapshot, type AudioStatusState } from './soundContext'

const ENABLED_KEY = 'fv_sounds_enabled'
const VOLUME_KEY = 'fv_sounds_volume'
const VOLUME_85_RESET_KEY = 'fv_sounds_volume_85_reset_v1'
const MASTER_GAIN = 0.85

function storedEnabled() {
  try { return localStorage.getItem(ENABLED_KEY) !== 'false' } catch { return true }
}

function storedVolume() {
  try {
    if (localStorage.getItem(VOLUME_85_RESET_KEY) !== 'true') {
      localStorage.setItem(VOLUME_KEY, '0.85')
      localStorage.setItem(VOLUME_85_RESET_KEY, 'true')
      return 0.85
    }
    const stored = localStorage.getItem(VOLUME_KEY)
    if (stored === null) return 0.85
    const value = Number(stored)
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.85
  } catch { return 0.85 }
}

function buttonSound(target: Element): SoundName | null {
  const explicit = target.closest<HTMLElement>('[data-sound]')?.dataset.sound
  if (explicit === 'none') return null
  if (explicit === 'soundToggle') {
    const toggle = target.closest<HTMLElement>('[role="switch"]')
    return toggle?.getAttribute('aria-checked') === 'true' ? 'toggleOn' : 'toggleOff'
  }
  if (explicit) return explicit as SoundName

  const control = target.closest<HTMLElement>('button, [role="button"], [role="switch"], [role="radio"], [role="checkbox"], summary')
  if (!control || (control as HTMLButtonElement).disabled || control.getAttribute('aria-disabled') === 'true') return null
  const role = control.getAttribute('role')
  if (role === 'switch') return control.getAttribute('aria-checked') === 'true' ? 'toggleOn' : 'toggleOff'
  if (role === 'radio') return 'page'
  if (role === 'checkbox') return control.getAttribute('aria-checked') === 'true' ? 'toggleOn' : 'toggleOff'
  if (control.hasAttribute('aria-expanded')) return control.getAttribute('aria-expanded') === 'true' ? 'open' : 'close'
  if (control.hasAttribute('aria-pressed')) {
    const legend = control.closest('fieldset')?.querySelector('legend')?.textContent ?? ''
    if (/Scan type|Expiration view|Add method/.test(legend)) return 'page'
    return control.getAttribute('aria-pressed') === 'true' ? 'toggleOn' : 'toggleOff'
  }
  if (control instanceof HTMLElement && control.tagName === 'SUMMARY') {
    return control.parentElement?.matches('details[open]') ? 'open' : 'close'
  }

  const label = `${control.getAttribute('aria-label') ?? ''} ${control.innerText ?? ''}`.toLowerCase().replace(/\s+/g, ' ').trim()
  if (/^(inventory|expiration|add|consume|recipes|settings)$/.test(label) && control.closest('nav')) return 'page'
  if (/open .*options/.test(label)) return 'open'
  if (/generate|make recipes/.test(label)) return 'recipe'
  if (/analyze with ai|start scan/.test(label)) return 'scan'
  if (/delete|remove|consume|use up|mark as used/.test(label)) return 'delete'
  if (/save|edit|update/.test(label)) return 'editSave'
  if (/close|cancel|back|discard|done/.test(label)) return 'close'
  if (/watch .*tour|show onboarding|add item|add recipe|open .*options|replay .*guide/.test(label)) return 'open'
  return 'tap'
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabledState, setEnabledState] = useState(storedEnabled)
  const [volumeState, setVolumeState] = useState(storedVolume)
  const [appMuted, setAppMutedState] = useState(false)
  const contextRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const unlockedRef = useRef(false)
  const primedRef = useRef(false)
  const voicesRef = useRef<Set<{ stop: () => void }>>(new Set())
  const enabledRef = useRef(enabledState)
  const mutedRef = useRef(appMuted)
  const volumeRef = useRef(volumeState)

  const stopVoices = useCallback(() => {
    for (const voice of voicesRef.current) voice.stop()
    voicesRef.current.clear()
  }, [])

  const primeSilentBuffer = useCallback((context: AudioContext) => {
    try {
      const buffer = context.createBuffer(1, 1, context.sampleRate)
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.start(context.currentTime)
      primedRef.current = true
    } catch {
      // Ignore if the browser rejects buffer playback before resume completes.
    }
  }, [])

  const ensureAudio = useCallback((fromGesture = false) => {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!contextRef.current || contextRef.current.state === 'closed') {
      try {
        const context = new AudioCtx()
        const master = context.createGain()
        const safetyCompressor = context.createDynamicsCompressor()
        master.gain.value = volumeRef.current * MASTER_GAIN
        safetyCompressor.threshold.value = -12
        safetyCompressor.knee.value = 10
        safetyCompressor.ratio.value = 3
        safetyCompressor.attack.value = 0.003
        safetyCompressor.release.value = 0.16
        master.connect(safetyCompressor).connect(context.destination)
        context.addEventListener('statechange', () => {
          // iOS moves AudioContext to "interrupted" when switching apps or locking.
          if ((context.state as string) === 'interrupted' || context.state === 'suspended') {
            primedRef.current = false
          }
        })
        contextRef.current = context
        masterRef.current = master
        primedRef.current = false
      } catch {
        return null
      }
    }
    const context = contextRef.current
    if (fromGesture && !primedRef.current) {
      primeSilentBuffer(context)
    }
    if (context.state !== 'running') {
      void context.resume().catch(() => undefined)
    }
    return context
  }, [primeSilentBuffer])

  const unlockAudio = useCallback(() => {
    unlockedRef.current = true
    ensureAudio(true)
  }, [ensureAudio])

  const playSound = useCallback((name: SoundName, allowWhenDisabled = false, skipSeconds = 0): boolean => {
    const diagnostic = name === 'soundCheck'
    if ((!enabledRef.current && !allowWhenDisabled) || (!diagnostic && (mutedRef.current || !unlockedRef.current))) return false
    const context = contextRef.current
    const master = masterRef.current
    if (!context || !master || context.state === 'closed') return false

    let scheduled = false
    const trigger = () => {
      if (scheduled) return false
      // Sound check is a diagnostic: it must be audible even if the saved app
      // sound setting or volume is low, while still respecting Silent mode.
      if (!diagnostic && (mutedRef.current || (!enabledRef.current && !allowWhenDisabled) || document.hidden)) return false
      if (context.state !== 'running') return false
      scheduled = true
      if (import.meta.env.DEV) {
        window.dispatchEvent(new CustomEvent('fv:sound', { detail: name }))
      }
      if (name === 'recipeDone' || name === 'scanDone' || name === 'error') stopVoices()
      master.gain.setTargetAtTime(
        diagnostic ? MASTER_GAIN : volumeRef.current * MASTER_GAIN,
        context.currentTime,
        0.015,
      )

      if (voicesRef.current.size >= 5) {
        const oldest = voicesRef.current.values().next().value
        oldest?.stop()
        if (oldest) voicesRef.current.delete(oldest)
      }
      const voice = synthesizeSound(context, master, name, skipSeconds)
      voicesRef.current.add(voice)
      window.setTimeout(() => voicesRef.current.delete(voice), voice.durationMs ?? 950)
      return true
    }

    if (context.state === 'running') {
      return trigger()
    }

    // On iOS Safari, resume() inside a real tap can resolve asynchronously.
    // Give it a moment and play as soon as the context is actually running.
    if (!primedRef.current) primeSilentBuffer(context)
    const requestedAt = performance.now()
    void context.resume().then(() => {
      if (performance.now() - requestedAt <= 900) trigger()
    }).catch(() => undefined)
    return false
  }, [stopVoices, primeSilentBuffer])

  /** Plays only if the browser already permits audio, so nothing is queued for later. */
  const playSoundIfAllowed = useCallback(async (name: SoundName, skipSeconds = 0, claim: () => boolean = () => true) => {
    if (!enabledRef.current) return false
    const context = ensureAudio()
    if (!context) return false
    const requestedAt = performance.now()
    try {
      await context.resume()
    } catch {
      return false
    }
    // A resume that only succeeds after a later click would be out of sync.
    if (context.state !== 'running' || performance.now() - requestedAt > 900) return false
    // Some browsers report "running" while the audio clock is still frozen, which
    // would hold the sound back and release it later. Make sure time is moving.
    const clock = context.currentTime
    await new Promise((resolve) => window.setTimeout(resolve, 80))
    if (context.currentTime === clock || document.hidden) return false
    if (!claim()) return false
    unlockedRef.current = true
    playSound(name, false, skipSeconds)
    return true
  }, [ensureAudio, playSound])

  useEffect(() => {
    enabledRef.current = enabledState
    volumeRef.current = volumeState
    mutedRef.current = appMuted
    try {
      localStorage.setItem(ENABLED_KEY, String(enabledState))
      localStorage.setItem(VOLUME_KEY, String(volumeState))
    } catch { /* The sound controls still work for this visit if storage is unavailable. */ }
    if (!enabledState || appMuted) stopVoices()
    if (masterRef.current && contextRef.current) {
      masterRef.current.gain.setTargetAtTime(enabledState && !appMuted ? volumeState * MASTER_GAIN : 0, contextRef.current.currentTime, 0.015)
    }
  }, [enabledState, volumeState, appMuted, stopVoices])

  useEffect(() => {
    const unlock = () => {
      unlockAudio()
    }
    const resumeIfVisible = () => {
      if (document.hidden || !unlockedRef.current) return
      const context = contextRef.current
      if (!context || context.state === 'closed') return
      if (context.state !== 'running') {
        void context.resume().catch(() => undefined)
      }
    }
    const onClick = (event: MouseEvent) => {
      // Ensure audio is unlocked/resumed inside the click gesture on iOS Safari.
      unlockAudio()
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.matches('.fv-modal-overlay') || target instanceof HTMLDialogElement) {
        playSound('close')
        return
      }
      if (target.closest('select')) return
      const sound = buttonSound(target)
      const isSoundToggle = target.closest('[data-sound="soundToggle"]')
      if (sound) playSound(sound, Boolean(isSoundToggle))
    }
    const onChange = (event: Event) => {
      const target = event.target
      if (target instanceof HTMLSelectElement && !target.matches('[data-sound="none"]')) playSound('tap')
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && document.querySelector('.fv-modal-overlay, dialog[open]')) playSound('close')
    }
    document.addEventListener('touchstart', unlock, { capture: true, passive: true })
    document.addEventListener('touchend', unlock, { capture: true, passive: true })
    document.addEventListener('pointerdown', unlock, true)
    document.addEventListener('keydown', unlock, true)
    document.addEventListener('visibilitychange', resumeIfVisible)
    window.addEventListener('pageshow', resumeIfVisible)
    window.addEventListener('focus', resumeIfVisible)
    document.addEventListener('click', onClick)
    document.addEventListener('change', onChange)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('touchstart', unlock, true)
      document.removeEventListener('touchend', unlock, true)
      document.removeEventListener('pointerdown', unlock, true)
      document.removeEventListener('keydown', unlock, true)
      document.removeEventListener('visibilitychange', resumeIfVisible)
      window.removeEventListener('pageshow', resumeIfVisible)
      window.removeEventListener('focus', resumeIfVisible)
      document.removeEventListener('click', onClick)
      document.removeEventListener('change', onChange)
      document.removeEventListener('keydown', onKeyDown)
      stopVoices()
    }
  }, [unlockAudio, playSound, stopVoices])

  const setEnabled = useCallback((value: boolean) => {
    enabledRef.current = value
    setEnabledState(value)
  }, [])
  const setVolume = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(1, value))
    volumeRef.current = clamped
    setVolumeState(clamped)
  }, [])
  const setAppMuted = useCallback((value: boolean) => {
    mutedRef.current = value
    setAppMutedState(value)
    if (value) stopVoices()
  }, [stopVoices])

  const getAudioStatus = useCallback((): AudioStatusSnapshot => {
    const AudioCtor = typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined
    const context = contextRef.current
    let state: AudioStatusState = 'unsupported'
    if (AudioCtor) {
      state = !context ? 'not-started' : (context.state as AudioStatusState)
    }
    return {
      supported: Boolean(AudioCtor),
      savedEnabled: enabledRef.current,
      volume: volumeRef.current,
      state,
      sampleRate: context?.sampleRate ?? null,
      unlocked: unlockedRef.current,
      hidden: typeof document !== 'undefined' && document.hidden,
    }
  }, [])

  const playSoundCheck = useCallback(async (): Promise<AudioCheckResult> => {
    unlockedRef.current = true
    const context = ensureAudio(true)
    if (!context) return { ...getAudioStatus(), played: false }
    if (!primedRef.current) primeSilentBuffer(context)
    if (context.state !== 'running') {
      await Promise.race([
        context.resume().catch(() => undefined),
        new Promise((resolve) => window.setTimeout(resolve, 900)),
      ])
    }
    let played = false
    if (context.state === 'running') {
      played = playSound('soundCheck', true)
    }
    await new Promise((resolve) => window.setTimeout(resolve, 180))
    return { ...getAudioStatus(), played }
  }, [ensureAudio, getAudioStatus, playSound, primeSilentBuffer])

  return (
    <SoundContext.Provider value={{ enabled: enabledState, setEnabled, volume: volumeState, setVolume, playSound, unlockAudio, playSoundIfAllowed, getAudioStatus, playSoundCheck, stopSounds: stopVoices, setAppMuted }}>
      {children}
    </SoundContext.Provider>
  )
}
