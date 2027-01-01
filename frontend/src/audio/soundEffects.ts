import { INTRO_DRIPS, INTRO_TIMELINE } from '../utils/introTimeline'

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
  | 'soundCheck'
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
  { name: 'intro', label: 'Fade intro', detail: 'A soft chime and airy pad that gently fade away' },
  { name: 'soundCheck', label: 'Sound check', detail: 'A loud, clear test beep' },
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
): AudioScheduledSourceNode[] {
  const created: AudioScheduledSourceNode[] = []
  const add = (mult: number, level: number, oscType: OscillatorType) => {
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    oscillator.type = oscType
    const from = frequency * mult
    const to = endFrequency * mult
    oscillator.frequency.setValueAtTime(from, start)
    if (to !== from) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration)
    }
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.linearRampToValueAtTime(amount * level, start + Math.min(0.012, duration / 4))
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(envelope).connect(destination)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.02)
    created.push(oscillator)
  }
  add(1, 1, type)
  // Phone speakers roll off low notes, so low tones get upper harmonics.
  const lowest = Math.min(frequency, endFrequency)
  if ((type === 'sine' || type === 'triangle') && lowest < 420) {
    add(2, 0.32, 'triangle')
    if (lowest < 260) add(3, 0.16, 'triangle')
  }
  return created
}

/** Small procedural, non-stock kitchen and botanical sounds. */
export function synthesizeSound(context: AudioContext, output: AudioNode, name: SoundName, skip = 0): Voice {
  const now = context.currentTime + 0.008
  const pitch = 1 + (Math.random() - 0.5) * 0.045
  const gain = context.createGain()
  // Level the effects for small phone speakers while keeping the intro balanced.
  gain.gain.value = name === 'intro' ? 1.9 : name === 'soundCheck' ? 2.8 : 2.4
  gain.connect(output)
  let meltGain: GainNode | null = null
  const sources: AudioScheduledSourceNode[] = []
  let duration = 0.14
  const tone = (offset: number, length: number, hz: number, to: number, amount: number, type: OscillatorType = 'sine') => {
    if (offset < skip) return
    sources.push(...makeTone(context, gain, now + offset - skip, length, hz * pitch, to * pitch, amount, type))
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
      noise(0, 0.39, 520, 2800, 0.11, 'bandpass')
      noise(0.075, 0.29, 2600, 820, 0.075, 'lowpass')
      duration = 0.42
      break
    case 'close':
      noise(0, 0.105, 360, 95, 0.105, 'lowpass')
      noise(0, 0.075, 1400, 430, 0.048, 'bandpass')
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
      const { quoteAt, fadeOutAt, fadeOutDuration } = INTRO_TIMELINE
      const fadeEnd = fadeOutAt + fadeOutDuration
      if (skip >= fadeEnd) {
        gain.gain.value = 0
        duration = 0.05
        break
      }

      // Fade the whole intro voice out in step with the visual fade-away.
      const fadeStart = Math.max(0, fadeOutAt - skip)
      gain.gain.setValueAtTime(1.9, now + fadeStart)
      gain.gain.linearRampToValueAtTime(0.0001, now + Math.max(fadeStart + 0.05, fadeEnd - skip))

      // A soft, slowly breathing pad that holds underneath the wordmark.
      const pad = (offset: number, length: number, hz: number, amount: number) => {
        const end = offset + length - skip
        if (end <= 0) return
        const start = Math.max(0, offset - skip)
        const dur = end - start
        const oscillator = context.createOscillator()
        const envelope = context.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.setValueAtTime(hz * pitch, now + start)
        envelope.gain.setValueAtTime(0.0001, now + start)
        envelope.gain.linearRampToValueAtTime(amount, now + start + Math.min(0.5, dur * 0.5))
        oscillator.connect(envelope).connect(gain)
        oscillator.start(now + start)
        oscillator.stop(now + end + 0.02)
        sources.push(oscillator)
        duration = Math.max(duration, end)
      }
      pad(0.05, fadeEnd - 0.05, 196.0, 0.018)
      pad(0.3, fadeEnd - 0.3, 293.66, 0.014)
      pad(0.55, fadeEnd - 0.55, 392.0, 0.01)
      pad(0.8, fadeEnd - 0.8, 587.33, 0.005)

      // Airy leaf-like swells carry the scene in and out instead of knocks.
      noise(0.08, 1.6, 340, 760, 0.012)
      noise(1.3, 1.7, 520, 1050, 0.01)
      noise(fadeOutAt, fadeOutDuration, 1300, 420, 0.022)

      // Warm, glassy chimes land as the wordmark and quote appear.
      const chime = (at: number, hz: number, amount: number, length = 1.25) => {
        tone(at, length, hz, hz * 0.99, amount, 'sine')
        tone(at, length * 0.72, hz * 2.01, hz * 1.97, amount * 0.28, 'sine')
      }
      chime(0.25, 392.0, 0.038)
      chime(0.3, 587.33, 0.022, 1.4)
      chime(1.2, 440.0, 0.034)
      chime(1.25, 659.25, 0.019, 1.45)
      chime(quoteAt, 493.88, 0.036, 1.5)
      chime(quoteAt + 0.05, 783.99, 0.018, 1.35)

      // The melt gets its own gain so the old intro fade never silences it.
      // It has an independent schedule so it joins in mid-melt after an iOS tap.
      if (skip < fadeEnd) {
        const meltOutput = context.createGain()
        meltOutput.gain.value = 3.1
        meltOutput.connect(output)
        meltGain = meltOutput

        const addMeltHarmonics = (startTime: number, dur: number, hz: number, toHz: number, amount: number) => {
          const base = Math.min(hz, toHz) * pitch
          if (base >= 420) return
          const parts: [number, number, OscillatorType][] = [[2, 0.34, 'triangle'], [3, 0.18, 'triangle']]
          for (const [mult, level, oscType] of parts) {
            if (base * mult > 4200) continue
            const osc = context.createOscillator()
            const env = context.createGain()
            osc.type = oscType
            osc.frequency.setValueAtTime(hz * mult * pitch, startTime)
            if (toHz !== hz) {
              osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz * mult * pitch), startTime + dur)
            }
            env.gain.setValueAtTime(0.0001, startTime)
            env.gain.linearRampToValueAtTime(amount * level, startTime + Math.min(0.014, dur * 0.3))
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)
            osc.connect(env).connect(meltOutput)
            osc.start(startTime)
            osc.stop(startTime + dur + 0.02)
            sources.push(osc)
          }
        }

        const meltTone = (at: number, len: number, hz: number, to: number, amount: number, type: OscillatorType = 'sine') => {
          const meltAt = fadeOutAt + at
          const end = meltAt + len
          if (end <= skip) return
          const start = Math.max(meltAt, skip)
          const dur = end - start
          const frac = len > 0 ? (start - meltAt) / len : 0
          const f0 = hz * Math.pow(to / hz, frac) * pitch
          const f1 = to * pitch
          const startTime = now + start - skip
          const osc = context.createOscillator()
          const env = context.createGain()
          osc.type = type
          osc.frequency.setValueAtTime(f0, startTime)
          if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), startTime + dur)
          env.gain.setValueAtTime(0.0001, startTime)
          env.gain.linearRampToValueAtTime(amount, startTime + Math.min(0.014, dur * 0.3))
          env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)
          osc.connect(env).connect(meltOutput)
          osc.start(startTime)
          osc.stop(startTime + dur + 0.02)
          sources.push(osc)
          if (type === 'sine' || type === 'triangle') addMeltHarmonics(startTime, dur, f0 / pitch, f1 / pitch, amount)
          duration = Math.max(duration, end - skip)
        }

        const meltNoise = (
          at: number,
          len: number,
          fromHz: number,
          toHz: number,
          amount: number,
          filterType: BiquadFilterType = 'bandpass',
          q = 0.8,
          shape: 'burst' | 'pour' = 'burst',
        ) => {
          const meltAt = fadeOutAt + at
          const end = meltAt + len
          if (end <= skip) return
          const start = Math.max(meltAt, skip)
          const dur = end - start
          const frac = len > 0 ? (start - meltAt) / len : 0
          const startTime = now + start - skip
          const frames = Math.max(1, Math.floor(context.sampleRate * dur))
          const buffer = context.createBuffer(1, frames, context.sampleRate)
          const channel = buffer.getChannelData(0)
          for (let i = 0; i < frames; i += 1) {
            const t = i / frames
            const shapeFade = shape === 'burst' ? (1 - t) * (1 - t) : 0.65 + Math.sin(t * Math.PI) * 0.35
            channel[i] = (Math.random() * 2 - 1) * shapeFade
          }
          const src = context.createBufferSource()
          src.buffer = buffer
          const filter = context.createBiquadFilter()
          filter.type = filterType
          filter.Q.value = q
          const f0 = fromHz * Math.pow(toHz / fromHz, frac) * pitch
          const f1 = toHz * pitch
          filter.frequency.setValueAtTime(Math.max(20, f0), startTime)
          if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), startTime + dur)
          const env = context.createGain()
          env.gain.setValueAtTime(0.0001, startTime)
          if (shape === 'burst') {
            env.gain.linearRampToValueAtTime(amount, startTime + Math.min(0.014, dur * 0.3))
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)
          } else {
            env.gain.linearRampToValueAtTime(amount, startTime + Math.min(0.1, dur * 0.3))
            env.gain.setValueAtTime(amount, startTime + dur * 0.6)
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)
          }
          src.connect(filter).connect(env).connect(meltOutput)
          src.start(startTime)
          src.stop(startTime + dur + 0.015)
          sources.push(src)
          duration = Math.max(duration, end - skip)
        }

        // Gooey pour: wet band-limited stream + low viscous body and soft glugs.
        meltNoise(0, fadeOutDuration, 540, 210, 0.085, 'bandpass', 1.1, 'pour')
        meltNoise(0.02, fadeOutDuration * 0.95, 1500, 520, 0.055, 'bandpass', 0.8, 'pour')
        meltNoise(0, fadeOutDuration, 300, 120, 0.08, 'lowpass', 0.7, 'pour')
        ;[
          { at: 0.03, len: 0.22, hz: 250, to: 118, amount: 0.095 },
          { at: 0.21, len: 0.2, hz: 188, to: 90, amount: 0.085 },
          { at: 0.4, len: 0.22, hz: 232, to: 104, amount: 0.088 },
          { at: 0.58, len: 0.2, hz: 174, to: 84, amount: 0.078 },
          { at: 0.76, len: 0.21, hz: 206, to: 94, amount: 0.074 },
        ].forEach(({ at, len, hz, to, amount }) => meltTone(at, len, hz, to, amount))
        ;[
          { at: 0.12, len: 0.15, from: 980, to: 460, amount: 0.038 },
          { at: 0.47, len: 0.17, from: 820, to: 380, amount: 0.034 },
          { at: 0.8, len: 0.16, from: 700, to: 320, amount: 0.03 },
        ].forEach(({ at, len, from, to, amount }) => {
          meltNoise(at, len, from, to, amount, 'bandpass', 1.6, 'burst')
        })

        // Separate drip chirps and plops matched to the six visible drips.
        const dripPitches = [1050, 880, 1250, 760, 1400, 960]
        INTRO_DRIPS.forEach((drip, index) => {
          const dropAt = drip.delay + drip.duration * 0.3 + index * 0.012
          const dropHz = dripPitches[index]
          meltTone(dropAt, 0.12, dropHz, dropHz * 0.44, 0.07)
          meltNoise(dropAt, 0.07, 2600, 1150, 0.032, 'bandpass', 1.5, 'burst')
          const plopAt = drip.delay + drip.duration * 0.8 + (index % 3) * 0.028
          const plopHz = dropHz * 0.52
          meltTone(plopAt, 0.085, plopHz, plopHz * 1.85, 0.068)
          meltNoise(plopAt, 0.06, 760, 260, 0.04, 'lowpass', 0.9, 'burst')
        })

        // Soft final splash right as the app underneath finishes revealing.
        const splashAt = fadeOutDuration - 0.24
        meltNoise(splashAt, 0.26, 2100, 420, 0.09, 'bandpass', 0.75, 'burst')
        meltNoise(splashAt, 0.23, 640, 170, 0.07, 'lowpass', 0.7, 'burst')
        meltTone(splashAt, 0.25, 310, 128, 0.07)
        meltTone(splashAt + 0.012, 0.17, 1150, 580, 0.027)
      }

      duration = Math.max(duration, fadeEnd - skip + 0.1)
      break
    }
    case 'soundCheck': {
      // A loud, sustained beep with harmonics in the phone-speaker sweet spot.
      const beep = (hz: number, amount: number, length: number, type: OscillatorType = 'sine') => {
        const oscillator = context.createOscillator()
        const envelope = context.createGain()
        oscillator.type = type
        oscillator.frequency.setValueAtTime(hz, now)
        envelope.gain.setValueAtTime(0.0001, now)
        envelope.gain.linearRampToValueAtTime(amount, now + 0.012)
        envelope.gain.setValueAtTime(amount, now + length - 0.06)
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + length)
        oscillator.connect(envelope).connect(gain)
        oscillator.start(now)
        oscillator.stop(now + length + 0.02)
        sources.push(oscillator)
      }
      beep(880, 0.24, 0.46)
      beep(1760, 0.075, 0.46)
      beep(2640, 0.018, 0.44, 'triangle')
      duration = 0.5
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
  const timer = window.setTimeout(() => {
    gain.disconnect()
    meltGain?.disconnect()
  }, durationMs)
  return {
    stop: () => {
      window.clearTimeout(timer)
      const stopAt = context.currentTime + 0.01
      for (const source of sources) {
        try { source.stop(stopAt) } catch { /* already stopped */ }
      }
      gain.disconnect()
      meltGain?.disconnect()
    },
    durationMs,
  }
}
