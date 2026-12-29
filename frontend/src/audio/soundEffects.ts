import { INTRO_CUES } from '../components/introArt'

export type SoundName =
  | 'tap'
  | 'page'
  | 'toggleOn'
  | 'toggleOff'
  | 'add'
  | 'delete'
  | 'editSave'
  | 'open'
  | 'close'
  | 'scan'
  | 'scanDone'
  | 'recipe'
  | 'recipeDone'
  | 'intro'
  | 'error'

export const SOUND_PREVIEWS: { name: SoundName; label: string; detail: string }[] = [
  { name: 'tap', label: 'Wood tap', detail: 'One short, dry wooden tick' },
  { name: 'page', label: 'Leaf rustle', detail: 'An airy two-part leaf swish' },
  { name: 'toggleOn', label: 'Toggle on', detail: 'A cork pop that pitches upward' },
  { name: 'toggleOff', label: 'Toggle off', detail: 'A latch click that drops down' },
  { name: 'add', label: 'Add item', detail: 'A deep water bloop, then a bright chime' },
  { name: 'delete', label: 'Remove item', detail: 'A crisp, irregular dry-leaf crumple' },
  { name: 'editSave', label: 'Edit or save', detail: 'Two ringing ceramic clinks' },
  { name: 'open', label: 'Open panel', detail: 'A long, soft paper slide' },
  { name: 'close', label: 'Close panel', detail: 'A muted, cloth-like low thump' },
  { name: 'scan', label: 'Start scan', detail: 'A slowly rising glass shimmer' },
  { name: 'scanDone', label: 'Scan complete', detail: 'Three rising kalimba plucks' },
  { name: 'recipe', label: 'Generate recipes', detail: 'Irregular bubbles in a low pot' },
  { name: 'recipeDone', label: 'Recipes ready', detail: 'A cheerful four-note marimba phrase' },
  { name: 'intro', label: 'Branch intro', detail: 'A growing creak, leaf plucks, a warm chime and a snapping branch' },
  { name: 'error', label: 'Error', detail: 'Two hollow, low wooden knocks' },
]

type Voice = { stop: () => void; durationMs?: number }

function makeNoise(
  context: AudioContext,
  destination: AudioNode,
  start: number,
  duration: number,
  low: number,
  high: number,
  amount: number,
  type: BiquadFilterType = 'bandpass',
) {
  const frames = Math.max(1, Math.floor(context.sampleRate * duration))
  const buffer = context.createBuffer(1, frames, context.sampleRate)
  const channel = buffer.getChannelData(0)
  for (let i = 0; i < frames; i += 1) {
    const fade = 1 - i / frames
    channel[i] = (Math.random() * 2 - 1) * fade * fade
  }
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const envelope = context.createGain()
  source.buffer = buffer
  filter.type = type
  filter.frequency.setValueAtTime(Math.max(20, low), start)
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, high), start + duration)
  filter.Q.value = 0.7
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.linearRampToValueAtTime(amount, start + Math.min(0.018, duration / 4))
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(filter).connect(envelope).connect(destination)
  source.start(start)
  source.stop(start + duration + 0.015)
  return source
}

function makeTone(
  context: AudioContext,
  destination: AudioNode,
  start: number,
  duration: number,
  frequency: number,
  endFrequency: number,
  amount: number,
  type: OscillatorType = 'sine',
) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration)
  }
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.linearRampToValueAtTime(amount, start + Math.min(0.012, duration / 4))
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(envelope).connect(destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
  return oscillator
}

/** Small procedural, non-stock kitchen and botanical sounds. */
export function synthesizeSound(context: AudioContext, output: AudioNode, name: SoundName, skip = 0): Voice {
  const now = context.currentTime + 0.008
  const pitch = 1 + (Math.random() - 0.5) * 0.045
  const gain = context.createGain()
  // The intro is layered from very soft parts, so it gets extra level.
  gain.gain.value = name === 'intro' ? 4 : 0.58
  gain.connect(output)
  const sources: AudioScheduledSourceNode[] = []
  let duration = 0.14
  const tone = (offset: number, length: number, hz: number, to: number, amount: number, type: OscillatorType = 'sine') => {
    if (offset < skip) return
    sources.push(makeTone(context, gain, now + offset - skip, length, hz * pitch, to * pitch, amount, type))
    duration = Math.max(duration, offset + length)
  }
  const noise = (offset: number, length: number, low: number, high: number, amount: number, filter: BiquadFilterType = 'bandpass') => {
    if (offset < skip) return
    sources.push(makeNoise(context, gain, now + offset - skip, length, low * pitch, high * pitch, amount, filter))
    duration = Math.max(duration, offset + length)
  }

  switch (name) {
    case 'tap':
      noise(0, 0.034, 1800, 430, 0.09, 'lowpass')
      tone(0, 0.052, 185, 116, 0.11, 'triangle')
      break
    case 'page':
      noise(0, 0.34, 2800, 620, 0.075, 'bandpass')
      noise(0.09, 0.25, 4100, 1250, 0.045, 'highpass')
      duration = 0.36
      break
    case 'toggleOn':
      noise(0, 0.065, 1100, 300, 0.13, 'lowpass')
      tone(0, 0.085, 155, 105, 0.11, 'sine')
      tone(0.075, 0.18, 430, 680, 0.075, 'triangle')
      duration = 0.27
      break
    case 'toggleOff':
      noise(0, 0.026, 3900, 1050, 0.095, 'highpass')
      tone(0.008, 0.12, 510, 170, 0.065, 'triangle')
      tone(0.012, 0.075, 145, 82, 0.07, 'sine')
      break
    case 'add':
      tone(0, 0.2, 168, 76, 0.15, 'sine')
      tone(0.065, 0.15, 92, 68, 0.075, 'sine')
      tone(0.24, 0.34, 1046, 880, 0.068, 'sine')
      tone(0.255, 0.42, 1568, 1318, 0.032, 'sine')
      noise(0, 0.045, 750, 230, 0.045, 'lowpass')
      duration = 0.68
      break
    case 'delete':
      noise(0, 0.085, 3200, 1050, 0.105, 'highpass')
      noise(0.105, 0.105, 2500, 620, 0.09, 'bandpass')
      noise(0.255, 0.07, 3700, 1350, 0.095, 'highpass')
      noise(0.365, 0.12, 1900, 450, 0.085, 'bandpass')
      duration = 0.51
      break
    case 'editSave':
      noise(0, 0.018, 5200, 2100, 0.055, 'highpass')
      tone(0, 0.34, 1175, 1130, 0.075, 'sine')
      tone(0.004, 0.42, 1810, 1720, 0.037, 'sine')
      noise(0.285, 0.02, 4900, 1900, 0.05, 'highpass')
      tone(0.285, 0.38, 940, 900, 0.072, 'sine')
      tone(0.29, 0.46, 1460, 1390, 0.038, 'sine')
      duration = 0.76
      break
    case 'open':
      noise(0, 0.39, 520, 2800, 0.065, 'bandpass')
      noise(0.075, 0.29, 2600, 820, 0.045, 'lowpass')
      duration = 0.42
      break
    case 'close':
      noise(0, 0.105, 360, 95, 0.105, 'lowpass')
      tone(0, 0.19, 118, 52, 0.12, 'sine')
      tone(0.016, 0.11, 205, 82, 0.045, 'triangle')
      break
    case 'scan':
      tone(0, 0.52, 620, 1320, 0.055, 'sine')
      tone(0.085, 0.48, 940, 2080, 0.036, 'sine')
      tone(0.19, 0.4, 1480, 2420, 0.023, 'sine')
      noise(0.035, 0.44, 4300, 1850, 0.042, 'bandpass')
      duration = 0.61
      break
    case 'scanDone':
      ;[523.25, 659.25, 783.99].forEach((hz, i) => {
        const offset = [0, 0.16, 0.35][i]
        tone(offset, 0.26 + i * 0.035, hz, hz, 0.082, 'triangle')
        tone(offset, 0.32 + i * 0.04, hz * 2.01, hz * 1.98, 0.027, 'sine')
      })
      duration = 0.75
      break
    case 'recipe':
      ;[
        { at: 0, hz: 126, len: 0.19 },
        { at: 0.17, hz: 178, len: 0.16 },
        { at: 0.43, hz: 112, len: 0.23 },
        { at: 0.62, hz: 205, len: 0.17 },
        { at: 0.85, hz: 145, len: 0.2 },
      ].forEach(({ at, hz, len }) => {
        tone(at, len, hz, hz * 0.56, 0.085, 'sine')
        noise(at, Math.min(0.095, len * 0.65), hz * 3.2, hz * 1.2, 0.042, 'lowpass')
      })
      duration = 1.06
      break
    case 'recipeDone':
      ;[392, 493.88, 587.33, 783.99].forEach((hz, i) => {
        const offset = [0, 0.16, 0.34, 0.58][i]
        const length = [0.33, 0.31, 0.38, 0.5][i]
        tone(offset, length, hz, hz * 0.98, 0.075, 'triangle')
        tone(offset, length * 0.8, hz * 2, hz * 1.92, 0.026, 'sine')
      })
      duration = 1.08
      break
    case 'intro': {
      // Soft wooden ticks follow the growing stems.
      INTRO_CUES.stems.forEach((cue, index) => {
        const amount = 0.026 + cue.weight * 0.022
        const base = 158 + ((index * 37) % 58)
        const tick = (at: number, strength: number, hz: number) => {
          tone(at, 0.045, hz, hz * 0.62, amount * strength, 'triangle')
          noise(at, 0.024, hz * 5.2, hz * 2.1, amount * strength * 0.5, 'bandpass')
        }
        tick(cue.time, 1, base)
        if (cue.duration > 0.8) {
          tick(cue.time + cue.duration * 0.5, 0.55, base * 0.84)
        }
      })

      // Lighter ticks on twigs, thinned out so the texture stays soft.
      INTRO_CUES.twigs.forEach((cue, index) => {
        if (index % 3 !== 0) return
        const amount = 0.012 + cue.weight * 0.012
        const base = 360 + ((index * 53) % 140)
        noise(cue.time, 0.018, base * 4, base * 2, amount * 0.62, 'bandpass')
        tone(cue.time, 0.028, base * 0.72, base * 0.48, amount, 'triangle')
      })

      // Gentle plucked notes as leaves unfold.
      const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99]
      const melody = [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 4, 5, 3, 4, 2, 3, 1, 2, 0, 1, 3]
      let pluckIndex = 0
      INTRO_CUES.leaves.forEach((cue, index) => {
        if (index % 2 !== 0) return
        const hz = scale[melody[pluckIndex % melody.length]]
        pluckIndex += 1
        const amount = 0.036 + cue.scale * 0.032
        tone(cue.time + 0.06, 0.46, hz, hz * 0.994, amount, 'triangle')
        tone(cue.time + 0.06, 0.2, hz * 2.01, hz * 1.99, amount * 0.28, 'sine')
      })

      // Warm chime for the quote.
      ;[
        { at: 0, hz: 293.66, len: 1.12, amount: 0.036 },
        { at: 0.05, hz: 440, len: 1.22, amount: 0.046 },
        { at: 0.12, hz: 587.33, len: 1.34, amount: 0.054 },
        { at: 0.22, hz: 739.99, len: 1.46, amount: 0.042 },
      ].forEach(({ at, hz, len, amount }) => {
        tone(INTRO_CUES.quoteAt + at, len, hz, hz * 0.998, amount, 'sine')
        tone(INTRO_CUES.quoteAt + at, len * 0.7, hz * 1.005, hz * 0.996, amount * 0.42, 'triangle')
      })

      // Low creak while the trunk pushes up.
      tone(0.05, 0.9, 74, 112, 0.05, 'triangle')
      noise(0.05, 0.85, 180, 620, 0.035, 'bandpass')

      // The branch cracks off, whooshes down and lands softly off screen.
      const drop = INTRO_CUES.dropAt
      noise(drop, 0.05, 2600, 900, 0.22, 'bandpass')
      tone(drop, 0.09, 420, 130, 0.12, 'square')
      noise(drop + 0.09, 0.04, 3400, 1400, 0.13, 'highpass')
      noise(drop + 0.2, 0.75, 3200, 420, 0.09, 'bandpass')
      noise(drop + 0.27, 0.6, 5200, 1100, 0.04, 'highpass')
      tone(drop + 0.85, 0.28, 92, 46, 0.11, 'sine')
      duration = drop + 1.15
      break
    }
    case 'error':
      noise(0, 0.065, 720, 150, 0.12, 'lowpass')
      tone(0, 0.19, 112, 76, 0.125, 'triangle')
      noise(0.25, 0.07, 610, 120, 0.11, 'lowpass')
      tone(0.25, 0.21, 94, 58, 0.115, 'triangle')
      duration = 0.49
      break
  }

  const durationMs = (duration + 0.15) * 1000
  const timer = window.setTimeout(() => gain.disconnect(), durationMs)
  return {
    stop: () => {
      window.clearTimeout(timer)
      const stopAt = context.currentTime + 0.01
      for (const source of sources) {
        try { source.stop(stopAt) } catch { /* already stopped */ }
      }
      gain.disconnect()
    },
    durationMs,
  }
}
