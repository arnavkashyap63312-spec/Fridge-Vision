import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const file = process.argv[2] || 'fridge-vision-tour.mp4'
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const failures = []
  page.on('pageerror', (error) => failures.push(error.message))
  await page.goto(`http://127.0.0.1:5174/videos/${file}`, { waitUntil: 'domcontentloaded' })
  const video = page.locator('video')
  await video.waitFor({ state: 'visible' })
  await video.evaluate((el) => new Promise((resolve, reject) => {
    el.addEventListener('canplay', resolve, { once: true })
    el.addEventListener('error', () => reject(new Error(`video error ${el.error?.code}`)), { once: true })
    el.load()
  }))
  const initial = await video.evaluate((el) => ({ duration: el.duration, width: el.videoWidth, height: el.videoHeight, readyState: el.readyState }))
  await video.evaluate((el) => el.play())
  await page.waitForTimeout(1100)
  const currentTime = await video.evaluate((el) => el.currentTime)
  if (initial.width !== 1920 || initial.height !== 1080 || initial.duration < 51.9 || currentTime < 0.7 || failures.length) {
    throw new Error(JSON.stringify({ initial, currentTime, failures }))
  }
  console.log(JSON.stringify({ ...initial, playbackReached: currentTime, pageErrors: failures }))
} finally {
  await browser.close()
}
