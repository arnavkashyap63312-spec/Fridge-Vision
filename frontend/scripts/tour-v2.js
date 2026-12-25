import '@fontsource/figtree/400.css'
import '@fontsource/figtree/500.css'
import '@fontsource/figtree/600.css'
import '@fontsource-variable/bricolage-grotesque/index.css'

const W = 1920
const H = 1080
const FPS = 30
const DURATION = 52
const TOTAL = FPS * DURATION
const canvas = document.querySelector('#tour')
const ctx = canvas.getContext('2d', { alpha: false })
const cream = '#f7f4ed'
const ink = '#354332'
const sage = '#aeb99a'
const surface = '#fcfbf7'
const olive = '#59664b'
const screenshots = {}
const cuts = [
  { id: 'inventory', start: 4.62, end: 13.27, caption: 'See what needs using first.' },
  { id: 'add', start: 13.27, end: 19.62, caption: 'Add a grocery in seconds.' },
  { id: 'scan', start: 19.62, end: 26.54, caption: 'Scan a receipt or a fridge.' },
  { id: 'recipes', start: 26.54, end: 35.77, caption: 'Cook something good with what you have.' },
  { id: 'settings', start: 35.77, end: 42.69, caption: 'Make the kitchen view yours.' },
  { id: 'inventory', start: 42.69, end: 45, caption: 'Keep the good things in rotation.' },
]

function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)) }
function ease(t) { const p = Math.max(0, Math.min(1, t)); return 1 - (1 - p) ** 3 }
function rounded(x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill()
}
function loadImage(src) { return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src }) }
const logoBody = await loadImage('/brand/fridge-vision-body.svg')
const logoBranches = await loadImage('/brand/fridge-vision-branches.svg')
const logoOlives = await loadImage('/brand/fridge-vision-olives.svg')

async function stageScreens() {
  for (const key of ['inventory', 'add', 'scan', 'scan-review', 'recipes', 'recipes-generated', 'recipes-saved', 'settings', 'settings-dark']) {
    screenshots[key] = await loadImage(`/tour-scenes/${key}.png`)
  }
  drawFrame(0)
}

function drawLogo(progress, x, y, width, height) {
  const p = Math.max(0, Math.min(1, progress))
  const body = ease((p - .04) / .34)
  const branches = ease((p - .32) / .58)
  const olives = ease((p - .87) / .13)
  const scale = .94 + .06 * p
  const w = width * scale; const h = height * scale
  const dx = x + (width - w) / 2; const dy = y + (height - h) / 2
  ctx.save()
  ctx.translate(dx, dy); ctx.scale(w / 240, h / 254)
  // Exact layers split from the app's brand SVG share one stable coordinate system.
  if (body > 0) { ctx.save(); ctx.globalAlpha = body; ctx.drawImage(logoBody, 0, 0, 240, 254); ctx.restore() }
  if (branches > 0) { ctx.save(); ctx.globalAlpha = branches; ctx.drawImage(logoBranches, 0, 0, 240, 254); ctx.restore() }
  if (olives > 0) {
    for (const [cx, left] of [[34, 22], [206, 194]]) {
      const s = .72 + .28 * olives
      ctx.save(); ctx.translate(cx, 189); ctx.scale(s, s); ctx.translate(-cx, -189)
      ctx.beginPath(); ctx.rect(left, 177, 24, 24); ctx.clip(); ctx.drawImage(logoOlives, 0, 0, 240, 254); ctx.restore()
    }
  }
  ctx.restore()
}

function cover() { ctx.fillStyle = cream; ctx.fillRect(0, 0, W, H) }
function drawCaption(line1, line2 = '', alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha
  // Reserve a dedicated caption strip below the app view so controls and cards stay clear.
  ctx.fillStyle = cream; ctx.fillRect(0, 924, W, H - 924)
  rounded(560, 956, 800, 72, 28, `${surface}f5`)
  ctx.strokeStyle = '#d9dcd1'; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `600 ${line2 ? 24 : 27}px "Figtree", sans-serif`; ctx.fillText(line1, W / 2, line2 ? 983 : 993)
  if (line2) { ctx.fillStyle = '#6e7665'; ctx.font = '400 18px "Figtree", sans-serif'; ctx.fillText(line2, W / 2, 1012) }
  ctx.restore()
}

function drawPointer(x, y, active, frame) {
  ctx.save()
  if (active) {
    const pulse = ((frame % 42) / 42)
    ctx.globalAlpha = 1 - pulse
    ctx.beginPath(); ctx.arc(x, y, 14 + pulse * 36, 0, Math.PI * 2); ctx.strokeStyle = olive; ctx.lineWidth = 4; ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 46); ctx.lineTo(x + 14, y + 34); ctx.lineTo(x + 29, y + 58); ctx.lineTo(x + 39, y + 52); ctx.lineTo(x + 24, y + 28); ctx.lineTo(x + 39, y + 27); ctx.closePath()
  ctx.fillStyle = ink; ctx.fill(); ctx.strokeStyle = surface; ctx.lineWidth = 3; ctx.stroke(); ctx.restore()
}

const beatLength = 60 / 104 * 2
const focusScreen = [960, 470]
const sceneSteps = {
  inventory: [
    ['Start with what’s expiring.', 590, 300],
    ['Tap a freshness filter.', 660, 404],
    ['Search by name or category.', 850, 470],
    ['Sort by expiration.', 1350, 470],
    ['Browse by category.', 700, 548],
    ['Add something new.', 1338, 165],
    ['Keep the oldest items in view.', 590, 300],
  ],
  add: [
    ['Name the item here.', 960, 255],
    ['Choose a category.', 800, 340],
    ['Set an expiry date.', 1120, 340],
    ['Set the quantity.', 800, 415],
    ['Choose its matching icon.', 960, 500],
    ['Add it to your inventory.', 1200, 585],
  ],
  scan: [
    ['Choose a fridge or cart photo.', 805, 238],
    ['Or scan a receipt.', 1110, 238],
    ['Choose a photo to begin.', 880, 450],
    ['Review every detected item.', 850, 560],
    ['Check the item matches.', 850, 620],
    ['Confirm before anything saves.', 1255, 475],
  ],
  recipes: [
    ['Say what sounds good.', 850, 232],
    ['Try a quick dinner prompt.', 650, 280],
    ['Generate recipe ideas.', 1360, 232],
    ['Browse the recipe cards.', 650, 420],
    ['Check time and ingredients.', 635, 462],
    ['Save a favorite recipe.', 850, 1000],
    ['Find it in Saved.', 865, 575],
    ['Choose what to cook next.', 650, 420],
  ],
  settings: [
    ['Choose light or dark mode.', 1120, 250],
    ['Open the app tour anytime.', 1210, 365],
    ['Replay onboarding or page help.', 1200, 440],
    ['See the dark theme in place.', 1120, 250],
    ['Group the inventory by category.', 1225, 635],
    ['Choose which categories show.', 1256, 735],
  ],
}

function stepFor(id, local) {
  const steps = sceneSteps[id]
  const index = Math.min(steps.length - 1, Math.floor(local / beatLength))
  const previous = index === 0 ? ['nav', 644, 43] : steps[index - 1]
  const current = steps[index]
  const within = local - index * beatLength
  const move = ease(within / .38)
  const target = index === 0 ? [current[1], current[2]] : [lerp(previous[1], current[1], move), lerp(previous[2], current[2], move)]
  return { index, current, previous, within, target }
}

function drawAppShot(id, local, frame, dark = false) {
  const image = screenshots[id]
  if (!image) return
  const sceneId = id.replace('-generated', '').replace('-review', '').replace('-saved', '').replace('-dark', '')
  const step = stepFor(sceneId, local)
  // Briefly retain the real app overview and nav brand, then move into the feature.
  const cameraMove = ease((local - .45) / .35)
  const zoom = 1 + .4 * cameraMove
  const cameraTarget = [lerp(W / 2, step.target[0], cameraMove), lerp(H / 2, step.target[1], cameraMove)]
  const cameraScreen = [lerp(W / 2, focusScreen[0], cameraMove), lerp(H / 2, focusScreen[1], cameraMove)]
  const panX = cameraScreen[0] - W / 2 - (cameraTarget[0] - W / 2) * zoom
  const panY = cameraScreen[1] - H / 2 - (cameraTarget[1] - H / 2) * zoom
  const navX = W / 2 + panX + (600 - W / 2) * zoom
  const navY = H / 2 + panY - (H / 2) * zoom
  const navW = 720 * zoom
  const navH = 100 * zoom
  ctx.save(); ctx.beginPath(); ctx.rect(0, 96, W, 828); ctx.rect(navX, navY, navW, navH); ctx.clip('evenodd')
  ctx.translate(panX, panY); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2)
  ctx.drawImage(image, 0, 0, W, H)
  ctx.restore()
  // Keep the real navigation and its brand mark fixed while the page content zooms.
  ctx.drawImage(image, 0, 0, W, 96, 0, 0, W, 96)
  // Travel from the previous feature to this one, then pulse on the selected control.
  const previousScreen = [
    W / 2 + panX + (step.previous[1] - W / 2) * zoom,
    H / 2 + panY + (step.previous[2] - H / 2) * zoom,
  ]
  const targetScreen = [
    W / 2 + panX + (step.target[0] - W / 2) * zoom,
    H / 2 + panY + (step.target[1] - H / 2) * zoom,
  ]
  const cursorMove = ease(step.within / .34)
  const x = lerp(previousScreen[0], targetScreen[0], cursorMove)
  const y = lerp(previousScreen[1], targetScreen[1], cursorMove)
  const clickFrame = Math.max(0, Math.floor(step.within * FPS) - 10)
  const active = step.within > .32 && step.within < .58
  drawPointer(x, y, active, clickFrame)
  const captionFade = ease((step.within - .34) / .18)
  drawCaption(step.current[0], '', captionFade)
  if (dark) rounded(18, 18, 1, 1, 1, 'transparent')
}

function drawFrame(frame) {
  const seconds = frame / FPS
  cover()
  if (seconds < cuts[0].start) {
    const p = seconds / cuts[0].start
    if (seconds < .52) return
    drawLogo(Math.min(1, (seconds - .48) / 3.65), 735, 207, 450, 476)
    const titleP = ease((seconds - 2.9) / 1)
    ctx.save(); ctx.globalAlpha = titleP; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = '600 60px "Bricolage Grotesque Variable", sans-serif'; ctx.fillText('Fridge Vision', W / 2, 755)
    ctx.fillStyle = '#6e7665'; ctx.font = '400 29px "Figtree", sans-serif'; ctx.fillText('A little less waste. A lot more good.', W / 2, 817)
    ctx.restore()
    return
  }
  if (seconds < 45) {
    const scene = cuts.find((cut) => seconds >= cut.start && seconds < cut.end)
    if (!scene) return
    const local = seconds - scene.start
    const source = scene.id === 'scan' && local > 3.46
      ? 'scan-review'
      : scene.id === 'recipes' && local > 6.7
        ? 'recipes-saved'
        : scene.id === 'recipes' && local > 2.6
          ? 'recipes-generated'
          : scene.id === 'settings' && local > 3.45
            ? 'settings-dark'
            : scene.id
    const entering = ease(Math.min(1, local / .28))
    ctx.save(); ctx.globalAlpha = entering
    ctx.translate(32 * (1 - entering), 0)
    drawAppShot(source, local, frame, scene.id === 'settings')
    ctx.restore()
    return
  }
  const end = seconds - 45
  if (end < 1.05) {
    const exit = ease(end / 1.05)
    const image = screenshots['settings-dark'] || screenshots.inventory
    if (image) {
      // Split the captured app into the true nav and app canvas so both can leave cleanly.
      ctx.save(); ctx.globalAlpha = 1 - exit; ctx.drawImage(image, 0, 0, W, H); ctx.restore()
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 150); ctx.clip(); ctx.drawImage(image, 0, -exit * 250, W, H); ctx.restore()
      ctx.save(); ctx.globalAlpha = exit; cover(); ctx.restore()
    }
    for (let i = 0; i < 8; i += 1) {
      const p = ease(end / 1.35); const x = 320 + i * 178 + p * (i % 2 ? 260 : -210); const y = 390 + (i % 3) * 150 - p * (160 + i * 12)
      ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(x, y); ctx.rotate(p * (i % 2 ? .2 : -.18)); rounded(-72, -45, 144, 90, 16, i % 2 ? surface : '#ecefe6'); ctx.restore()
    }
    return
  }
  if (end < 2.55) {
    const p = 1 - ease((end - 1.05) / 1.5)
    ctx.save(); ctx.globalAlpha = Math.max(0, p)
    drawLogo(p, 760, 260, 400, 423)
    ctx.restore(); return
  }
  const quote = ease((end - 2.55) / .7)
  ctx.save(); ctx.globalAlpha = quote; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '600 58px "Bricolage Grotesque Variable", sans-serif'
  ctx.fillText('Good things don’t last forever.', 960, 395)
  ctx.fillText('Enjoy them while they’re fresh.', 960, 475)
  ctx.restore()
  drawLogo(Math.min(1, (end - 3.2) / 1.2), 796, 560, 328, 347)
  const fade = Math.max(0, Math.min(1, (end - 6.1) / 1.05))
  if (fade) { ctx.fillStyle = `rgba(247,244,237,${fade})`; ctx.fillRect(0, 0, W, H) }
}

function drawTestFrame(frame) {
  const seconds = frame / FPS
  cover()
  if (seconds < 3.1) {
    drawLogo(Math.max(0, Math.min(1, (seconds - .22) / 2.65)), 735, 125, 450, 476)
    const p = ease((seconds - 1.9) / .75)
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = '600 58px "Bricolage Grotesque Variable", sans-serif'; ctx.fillText('Fridge Vision', W / 2, 672)
    ctx.restore()
  } else {
    const p = ease((seconds - 3.1) / .38)
    ctx.save(); ctx.globalAlpha = p
    ctx.drawImage(screenshots.inventory, 0, 0, W, H)
    ctx.translate(28 * (1 - p), 0)
    drawCaption('Know what needs using first.')
    ctx.restore()
  }
}

window.tourAssetsReady = stageScreens()
window.renderTourFrame = (frame) => drawFrame(frame)
window.renderTourTestFrame = (frame) => drawTestFrame(frame)
