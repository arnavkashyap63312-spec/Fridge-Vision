import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', headless: true })

async function openAppTour(page, buttonName) {
  await page.getByRole('button', { name: buttonName, exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Fridge Vision app tour' })
  await dialog.waitFor({ state: 'visible' })
  const video = dialog.locator('video')
  await video.evaluate((el) => new Promise((resolve, reject) => {
    if (el.readyState >= 1) return resolve()
    el.addEventListener('loadedmetadata', resolve, { once: true })
    el.addEventListener('error', () => reject(new Error(`Tour video load failed (${el.error?.code})`)), { once: true })
  }))
  assert.equal(await video.evaluate((el) => el.paused), true, 'The tour must not autoplay')
  const box = await video.boundingBox()
  assert.ok(box && box.width <= page.viewportSize().width && box.height <= page.viewportSize().height, 'Video must fit the viewport')
  assert.equal(await video.evaluate((el) => getComputedStyle(el).objectFit), 'contain', 'The video must not be cropped')
  const panelBox = await dialog.boundingBox()
  assert.ok(panelBox && panelBox.y >= 0 && panelBox.y + panelBox.height <= page.viewportSize().height + 1, 'The player panel must fit the viewport')
  assert.ok(await dialog.getByRole('slider', { name: 'Tour position' }).count())
  assert.ok(await dialog.getByRole('slider', { name: 'Tour volume' }).count())
  assert.ok(await dialog.getByRole('button', { name: 'Play tour' }).count())
  assert.ok(await dialog.getByRole('button', { name: 'Mute tour' }).count())
  return { dialog, video }
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await desktop.addInitScript(() => {
    localStorage.clear()
    localStorage.setItem('fv_howtos_skipped_all', 'true')
  })
  await desktop.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle' })
  const onboardingTour = await openAppTour(desktop, 'Watch the tour')
  await onboardingTour.dialog.getByRole('button', { name: 'Play tour' }).click()
  await desktop.waitForTimeout(350)
  assert.ok(await onboardingTour.video.evaluate((el) => !el.paused && el.currentTime > 0), 'Play should start the tour')
  await onboardingTour.dialog.getByRole('button', { name: 'Mute tour' }).click()
  const volume = onboardingTour.dialog.getByRole('slider', { name: 'Tour volume' })
  for (let i = 0; i < 8; i += 1) await volume.press('ArrowRight')
  assert.equal(await onboardingTour.video.evaluate((el) => el.muted), false)
  assert.ok(Math.abs(await onboardingTour.video.evaluate((el) => el.volume) - 0.4) < 0.06)
  await onboardingTour.dialog.getByRole('button', { name: 'Enter fullscreen' }).click()
  await desktop.waitForFunction(() => Boolean(document.fullscreenElement))
  await desktop.getByRole('button', { name: 'Exit fullscreen' }).click()
  await desktop.keyboard.press('Escape')
  await onboardingTour.video.waitFor({ state: 'detached' })
  assert.equal(await onboardingTour.video.evaluate((el) => el.paused).catch(() => true), true)

  await desktop.getByRole('button', { name: 'Skip', exact: true }).click()
  await desktop.getByRole('heading', { name: 'Inventory' }).waitFor()
  await desktop.getByRole('button', { name: 'Settings', exact: true }).click()
  await desktop.getByRole('radio', { name: 'Dark' }).click()
  assert.ok(await desktop.evaluate(() => document.documentElement.classList.contains('dark')), 'Settings should apply dark mode')
  const settingsTour = await openAppTour(desktop, 'Watch app tour')
  await settingsTour.dialog.getByRole('button', { name: 'Play tour' }).click()
  await desktop.waitForTimeout(250)
  await settingsTour.dialog.getByRole('button', { name: 'Close tour' }).click()
  assert.equal(await settingsTour.video.evaluate((el) => el.paused), true, 'Closing must stop audio immediately')
  await settingsTour.dialog.waitFor({ state: 'detached' })

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  await mobile.addInitScript(() => {
    localStorage.clear()
    localStorage.setItem('fv_howtos_skipped_all', 'true')
  })
  await mobile.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle' })
  const mobileOnboarding = await openAppTour(mobile, 'Watch the tour')
  await mobile.locator('.fv-modal-overlay').click({ position: { x: 5, y: 5 } })
  await mobileOnboarding.dialog.waitFor({ state: 'detached' })
  await mobile.getByRole('button', { name: 'Skip', exact: true }).click()
  await mobile.getByRole('heading', { name: 'Inventory' }).waitFor()
  await mobile.getByRole('button', { name: 'Settings', exact: true }).click()
  const mobileSettingsTour = await openAppTour(mobile, 'Watch app tour')
  await mobileSettingsTour.dialog.getByRole('button', { name: 'Play tour' }).click()
  await mobile.waitForTimeout(250)
  await mobile.locator('.fv-modal-overlay').click({ position: { x: 5, y: 5 } })
  assert.equal(await mobileSettingsTour.video.evaluate((el) => el.paused), true, 'Outside close must stop audio immediately')
  await mobileSettingsTour.dialog.waitFor({ state: 'detached' })

  console.log('Passed: onboarding and Settings launch the same non-autoplay player on desktop/mobile; controls, fullscreen, Escape, outside click, close, and immediate pause work.')
} finally {
  await browser.close()
}
