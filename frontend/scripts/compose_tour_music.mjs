import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const out = resolve(process.argv[2] || 'public/videos/fridge-vision-tour-original.wav')
const sampleRate = 44100
const seconds = 52
const frames = sampleRate * seconds
const bytes = Buffer.alloc(44 + frames * 4)
const chords = [
  [50, 57, 61, 64, 69], // D major 7
  [47, 54, 57, 62, 66], // B minor 7
  [43, 50, 54, 57, 62], // G major 7
  [45, 52, 55, 59, 64], // A sus
]
const midiHz = (note) => 440 * 2 ** ((note - 69) / 12)
const beat = 60 / 104

bytes.write('RIFF', 0)
bytes.writeUInt32LE(36 + frames * 4, 4)
bytes.write('WAVE', 8)
bytes.write('fmt ', 12)
bytes.writeUInt32LE(16, 16)
bytes.writeUInt16LE(1, 20)
bytes.writeUInt16LE(2, 22)
bytes.writeUInt32LE(sampleRate, 24)
bytes.writeUInt32LE(sampleRate * 4, 28)
bytes.writeUInt16LE(4, 32)
bytes.writeUInt16LE(16, 34)
bytes.write('data', 36)
bytes.writeUInt32LE(frames * 4, 40)

const notes = []
for (let start = 0; start < seconds; start += beat) {
  const chord = chords[Math.floor(start / (beat * 8)) % chords.length]
  const index = Math.floor(start / beat) % 4
  const note = chord[[1, 2, 3, 4][index]] + (start > 43 ? 12 : 0)
  notes.push({ start, end: start + 0.72, hz: midiHz(note), pan: [-0.35, 0.25, 0.05, -0.12][index] })
}

const delaySamples = Math.floor(sampleRate * 0.13)
let delayL = new Float32Array(delaySamples)
let delayR = new Float32Array(delaySamples)
let delayIndex = 0
let prevL = 0
let prevR = 0

for (let i = 0; i < frames; i += 1) {
  const t = i / sampleRate
  const chordIndex = Math.floor(t / (beat * 8)) % chords.length
  const local = t % (beat * 8)
  const chord = chords[chordIndex]
  const crossfade = Math.min(1, local / 0.4, (beat * 8 - local) / 0.35)
  const build = 0.58 + 0.42 * Math.min(1, Math.max(0, (t - 40) / 8))
  const fadeIn = Math.min(1, t / 1.2)
  const fadeOut = Math.min(1, Math.max(0, (seconds - t) / 2.1))
  let left = 0
  let right = 0

  for (let n = 0; n < 4; n += 1) {
    const hz = midiHz(chord[n])
    const phase = 2 * Math.PI * hz * t
    const pan = n % 2 ? 0.16 : -0.16
    const pad = Math.sin(phase) * 0.014 + Math.sin(phase * 2.003) * 0.0035
    left += pad * (1 - pan) * crossfade
    right += pad * (1 + pan) * crossfade
  }

  for (const note of notes) {
    if (t < note.start || t > note.end) continue
    const age = t - note.start
    const envelope = Math.exp(-age * 3.3) * Math.min(1, age * 36)
    const tone = Math.sin(2 * Math.PI * note.hz * t) * envelope * (0.073 + build * 0.032)
    left += tone * (1 - note.pan)
    right += tone * (1 + note.pan)
  }

  if ((Math.floor(t / beat) % 2 === 1)) {
    const age = t % beat
    const bell = Math.sin(2 * Math.PI * midiHz(81 + (Math.floor(t / beat) % 4) * 2) * t) * Math.exp(-age * 18) * 0.006
    left += bell * 0.85
    right += bell * 1.15
  }

  const pulseAge = t % beat
  const kick = Math.sin(2 * Math.PI * (75 - pulseAge * 25) * pulseAge) * Math.exp(-pulseAge * 20)
  const backbeat = Math.floor(t / beat) % 4 === 2 ? (Math.random() - .5) * Math.exp(-pulseAge * 34) : 0
  const groove = (kick * .018 + backbeat * .008) * build
  left += groove
  right += groove * .94

  left += delayL[delayIndex] * 0.2 + prevL * 0.035
  right += delayR[delayIndex] * 0.2 + prevR * 0.035
  delayL[delayIndex] = left
  delayR[delayIndex] = right
  delayIndex = (delayIndex + 1) % delaySamples
  prevL = left
  prevR = right

  left *= fadeIn * fadeOut
  right *= fadeIn * fadeOut
  const offset = 44 + i * 4
  bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left)) * 32767), offset)
  bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right)) * 32767), offset + 2)
}

await mkdir(dirname(out), { recursive: true })
await writeFile(out, bytes)
console.log(`Wrote original upbeat ${seconds}s stereo track: ${out}`)
