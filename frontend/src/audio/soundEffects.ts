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
  { name: 'intro', label: 'Branch intro', detail: 'Wooden knocks, a cracking trunk and a heavy thud' },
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
      const { letters, quoteAt, dropAt, branchImpactAt, treeAt, impactAt, secondImpactAt } = INTRO_CUES
      // A thud has a deep body plus a higher knock that small speakers can play.
      const thud = (at: number, power: number) => {
        tone(at, 0.42, 105, 38, 0.3 * power)
        tone(at, 0.16, 210, 82, 0.17 * power, 'triangle')
        noise(at, 0.2, 520, 90, 0.26 * power, 'lowpass')
      }

      // The trunk shoves up out of the ground.
      thud(0.05, 0.3)
      thud(0.36, 0.38)
      thud(0.68, 0.46)

      // One hollow wooden knock per letter, climbing as the name appears.
      letters.forEach((at, index) => {
        const hz = 230 + index * 17
        tone(at + 0.12, 0.09, hz, hz * 0.82, 0.085)
        tone(at + 0.12, 0.035, hz * 2.7, hz * 2.3, 0.03)
      })

      // A breath of wind while the quote is on screen.
      noise(quoteAt, 1.3, 380, 950, 0.03)

      // The branch splinters off, rushes down and hits first.
      ;[0, 0.055, 0.09, 0.17].forEach((offset, index) => {
        noise(dropAt + offset, 0.03, 2400 - index * 350, 800, 0.2 - index * 0.025)
        tone(dropAt + offset, 0.04, 640 - index * 90, 260, 0.06, 'square')
      })
      noise(dropAt + 0.25, branchImpactAt - dropAt - 0.25, 2200, 500, 0.06)
      thud(branchImpactAt, 0.6)
      noise(branchImpactAt + 0.03, 0.25, 4200, 1800, 0.04, 'highpass')

      // Then the trunk groans, tips and lands much harder.
      tone(treeAt, 0.34, 150, 86, 0.08, 'sawtooth')
      noise(treeAt + 0.2, impactAt - treeAt - 0.2, 1200, 220, 0.09)
      thud(impactAt, 1)
      noise(impactAt + 0.03, 0.45, 4200, 1500, 0.05, 'highpass')
      thud(secondImpactAt, 0.5)
      duration = secondImpactAt + 0.45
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
