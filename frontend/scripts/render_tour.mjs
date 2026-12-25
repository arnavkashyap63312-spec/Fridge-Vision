import { mkdir, rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import ffmpegPath from 'ffmpeg-static'

const exec = promisify(execFile)
const FPS = 30
const test = process.argv.includes('--test')
const seconds = test ? 5 : 52
const totalFrames = seconds * FPS
const frameDir = resolve(`/private/tmp/fridge-tour-${test ? 'test' : 'full'}-frames`)
const outputPath = resolve(`public/videos/fridge-vision-tour-${test ? 'test' : 'new'}.mp4`)
const audioPath = resolve('public/videos/fridge-vision-tour-original.wav')
await rm(frameDir, { recursive: true, force: true })
await mkdir(frameDir, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
try {
  await page.goto('http://127.0.0.1:5174/render-tour.html', { waitUntil: 'networkidle' })
  await page.evaluate(() => window.tourAssetsReady)
  for (let frame = 0; frame < totalFrames; frame += 1) {
    await page.evaluate(({ frame, testMode }) => {
      if (testMode) window.renderTourTestFrame(frame)
      else window.renderTourFrame(frame)
    }, { frame, testMode: test })
    await page.screenshot({ path: resolve(frameDir, `frame-${String(frame).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93, animations: 'disabled' })
    if (frame % 150 === 149 || frame === totalFrames - 1) console.log(`Rendered ${frame + 1}/${totalFrames} frames`)
  }
} finally {
  await browser.close()
}

await exec(ffmpegPath, [
  '-y', '-framerate', String(FPS), '-i', resolve(frameDir, 'frame-%05d.jpg'),
  '-i', audioPath, '-t', String(seconds), '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outputPath,
], { maxBuffer: 8 * 1024 * 1024 })
console.log(`Saved ${outputPath}`)
