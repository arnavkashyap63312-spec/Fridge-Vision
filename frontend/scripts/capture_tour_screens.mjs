import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const baseUrl = process.env.TOUR_APP_URL || 'http://127.0.0.1:5174/?tourDemo=1'
const outputDir = resolve('public/tour-scenes')
await mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' })
const page = await context.newPage()
page.setDefaultTimeout(12_000)
page.on('pageerror', (error) => console.error('App page error:', error.message))

async function settle() {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(280)
}
async function save(name) {
  await settle()
  const file = resolve(outputDir, `${name}.png`)
  await page.screenshot({ path: file, type: 'png', animations: 'disabled' })
  console.log(`Captured ${file}`)
}
async function go(label) {
  await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: label, exact: true }).click()
  await settle()
}

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Inventory', exact: true }).waitFor()
  await save('inventory')

  await go('Add')
  await page.getByRole('textbox').first().fill('Organic eggs')
  await save('add')

  await go('Scan')
  await save('scan')
  const demoJpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAGf/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABAf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPxB//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPxB//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxB//9k=', 'base64')
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'demo-fridge.jpg', mimeType: 'image/jpeg', buffer: demoJpeg })
  await page.getByRole('button', { name: 'Analyze with AI' }).click()
  await page.getByRole('heading', { name: /Review 3 items/i }).waitFor()
  await save('scan-review')

  await go('Recipes')
  await save('recipes')
  await page.getByRole('textbox', { name: 'What do you feel like eating?' }).fill('Use what expires first for a quick dinner')
  await page.getByRole('button', { name: 'Generate', exact: true }).click()
  await page.getByText('Green garden omelette', { exact: true }).waitFor()
  await save('recipes-generated')
  await page.getByRole('button', { name: 'Save', exact: true }).first().click()
  await page.getByRole('button', { name: 'Saved', exact: true }).first().waitFor()
  await save('recipes-saved')

  await go('Settings')
  await save('settings')
  await page.getByRole('radio', { name: 'Dark' }).click()
  await save('settings-dark')
} finally {
  await browser.close()
}
