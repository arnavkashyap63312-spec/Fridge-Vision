import '@fontsource/figtree/400.css'
import '@fontsource/figtree/600.css'
import '@fontsource-variable/bricolage-grotesque/index.css'

const canvas = document.querySelector('#tour')
const ctx = canvas.getContext('2d', { alpha: false })
const status = document.querySelector('#status')
const renderButton = document.querySelector('#render')
const W = canvas.width
const H = canvas.height
const colors = {
  bg: '#f7f4ed', surface: '#fcfbf7', subtle: '#efece3', ink: '#2e332a', muted: '#6e7665',
  sage: '#aeb99a', sageDark: '#89917d', olive: '#59664b', border: '#d9dcd1', dark: '#171b18',
  darkSurface: '#202621', darkText: '#f3f1e8', darkMuted: '#a7ae9d', darkLine: '#394137',
  orange: '#f2c14e', red: '#c97371', leaf: '#899a7c',
}
const font = (size, weight = 400, display = false) => `${weight} ${size}px ${display ? '"Bricolage Grotesque Variable"' : 'Figtree'}, system-ui, sans-serif`

function round(x, y, w, h, r, fill, stroke = null, sw = 1) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke() }
}
function circle(x, y, r, fill, stroke = null, sw = 1) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke() }
}
function line(x1, y1, x2, y2, color, sw = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = sw; ctx.lineCap = 'round'; ctx.stroke()
}
function text(value, x, y, size, color = colors.ink, weight = 400, align = 'left', display = false) {
  ctx.font = font(size, weight, display); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top'; ctx.fillText(value, x, y)
}
function card(x, y, w, h, dark = false) { round(x, y, w, h, 18, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 1.5) }
function button(label, x, y, w, h = 44, dark = false) {
  round(x, y, w, h, 14, colors.sage)
  text(label, x + w / 2, y + h / 2, 16, '#2e3626', 600, 'center')
}
function small(label, x, y, size = 14, dark = false) { text(label, x, y, size, dark ? colors.darkMuted : colors.muted) }
function title(label, x, y, size, dark = false) { text(label, x, y, size, dark ? colors.darkText : colors.ink, 600, 'left', true) }
function pill(label, x, y, w, fill = colors.surface, dark = false, dot = null) {
  round(x, y, w, 34, 17, dark ? colors.darkSurface : fill, dark ? colors.darkLine : colors.border, 1.5)
  if (dot) circle(x + 18, y + 17, 5, dot)
  text(label, x + (dot ? 31 : 14), y + 8, 15, dark ? colors.darkText : colors.ink)
}

function drawLeaf(x, y, scale = 1, angle = 0, fill = colors.leaf) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale)
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(23, -30, 49, 0); ctx.quadraticCurveTo(25, 29, 0, 0)
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2.4 / scale; ctx.strokeStyle = '#354332'; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(23, -2, 42, 0); ctx.strokeStyle = '#d9e0cc'; ctx.lineWidth = 1.2 / scale; ctx.stroke()
  ctx.restore()
}
function branch(x, y, scale, progress, flip = 1, alpha = 1) {
  if (progress <= 0) return
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * flip, scale); ctx.globalAlpha = alpha
  const end = 210 * progress
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(50 * progress, -56 * progress, 78 * progress, -122 * progress, 66 * progress, -end)
  ctx.strokeStyle = colors.olive; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke()
  ;[[.24, -.7, 2.45], [.47, -.6, 2.5], [.68, .5, 3.05], [.88, .4, 3.1]].forEach(([at, tilt, other]) => {
    if (progress < at) return
    const q = Math.min(1, (progress - at) / .2)
    drawLeaf(44 * at + 8, -210 * at, .82 * q, tilt)
    drawLeaf(44 * at + 8, -210 * at, .69 * q, other)
  })
  if (progress > .82) { circle(57, -end + 16, 8.5, '#71815f', '#354332', 3) }
  ctx.restore()
}
function logo(x, y, size, progress, showBranches = true) {
  const p = Math.max(0, Math.min(1, progress))
  if (showBranches) {
    branch(x + size * .18, y + size * .78, size / 240, p, 1)
    branch(x + size * .82, y + size * .78, size / 240, p, -1)
  }
  const body = Math.max(0, Math.min(1, (p - .1) / .52))
  if (body > 0) {
    const w = size * .62 * body; const h = size * .92 * body
    round(x + size / 2 - w / 2, y + size * .04 + (size * .92 - h) / 2, w, h, w * .31, colors.sage, '#354332', Math.max(2, size * .055))
    if (body > .5) {
      const alpha = (body - .5) * 2
      ctx.save(); ctx.globalAlpha = alpha
      const left = x + size / 2 - w / 2 + size * .05; const width = w - size * .1
      round(left, y + size * .385, width, Math.max(4, size * .055), 3, colors.olive)
      round(x + size * .68, y + size * .17, Math.max(3, size * .045), size * .13, 5, '#354332')
      round(x + size * .68, y + size * .53, Math.max(3, size * .045), size * .15, 5, '#354332')
      ctx.restore()
    }
  }
}
function nav(dark = false, exit = 0) {
  const y = 48 - exit * 115
  round(442, y, 1036, 74, 37, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 2)
  circle(484, y + 37, 26, colors.sage)
  round(474, y + 18, 21, 37, 8, colors.sage, '#354332', 2)
  round(475, y + 35, 19, 4, 2, colors.olive)
  round(488, y + 24, 2.5, 5, 1, '#354332'); round(488, y + 41, 2.5, 6, 1, '#354332')
  text('Fridge Vision', 522, y + 24, 21, dark ? colors.darkText : colors.ink, 600, 'left', true)
  const tabs = [['Inventory', 702, 124], ['＋  Add', 844, 100], ['◉  Scan', 962, 115], ['▱  Recipes', 1094, 130], ['⚙  Settings', 1243, 140]]
  tabs.forEach(([label, x, w], i) => {
    if (i === 0) round(x, y + 12, w, 50, 25, colors.sage)
    text(label, x + 15, y + 26, 17, i === 0 ? '#273022' : (dark ? colors.darkMuted : colors.muted), i === 0 ? 600 : 400)
  })
}
function appBackground(dark = false) {
  ctx.fillStyle = dark ? colors.dark : colors.bg; ctx.fillRect(0, 0, W, H)
  if (dark) { branch(-45, H + 50, .76, .5, 1, .26); branch(W + 45, -5, .76, .5, -1, .26) }
  else { branch(-70, H + 85, .78, .48, 1, .32); branch(W + 70, -5, .78, .48, -1, .32) }
}
function field(label, value, x, y, w, dark = false) {
  small(label, x, y, 14, dark); round(x, y + 22, w, 48, 12, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 1.5)
  text(value, x + 16, y + 36, 16, dark ? colors.darkText : colors.ink)
}

function inventory(dark = false) {
  appBackground(dark); nav(dark)
  title('Inventory', 410, 180, 48, dark); text('17', 411, 245, 23, dark ? colors.darkText : colors.ink, 600); small('items inside your fridge', 446, 247, 20, dark)
  button('+  Add item', 1387, 202, 170, 58, dark)
  title('Use these first', 410, 315, 32, dark); small('Closest to expiring', 1440, 331, 17, dark)
  card(410, 370, 330, 148, dark); round(432, 390, 62, 62, 16, dark ? '#29312a' : colors.subtle, dark ? colors.darkLine : colors.border)
  text('◢', 447, 400, 32, colors.orange, 600); title('Cheese', 513, 393, 20, dark); small('13 items', 513, 423, 16, dark)
  pill('625d left', 432, 464, 110, dark ? '#29312a' : '#e5ece0', dark, '#98a889')
  pill('Expired  0', 410, 554, 146, colors.surface, dark, colors.red); pill('10 days or less  0', 570, 554, 215, colors.surface, dark, '#d9907d')
  pill('11–20 days  0', 798, 554, 180, colors.surface, dark, colors.sage); pill('Over 20 days  1', 991, 554, 194, colors.surface, dark, '#98a889'); pill('No date  16', 1198, 554, 158, colors.surface, dark, colors.sageDark)
  round(410, 614, 936, 52, 14, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 1.5)
  small('⌕   Search items, categories, or units…', 430, 628, 18, dark)
  round(1365, 614, 190, 52, 14, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 1.5); text('Sort: Expiration  ▾', 1385, 628, 16, dark ? colors.darkText : colors.ink)
  title('♧  Dairy  2', 440, 704, 27, dark); small('⌄', 1510, 705, 24, dark)
  for (let i = 0; i < 3; i += 1) {
    const x = 440 + i * 280; card(x, 750, 255, 195, dark); round(x + 26, 775, 66, 66, 18, dark ? '#29312a' : colors.subtle, dark ? colors.darkLine : colors.border)
    text(i === 0 ? '◢' : (i === 1 ? '◕' : '◉'), x + 58, 785, 31, i === 0 ? colors.orange : '#f5b45e', 600, 'center')
    title(['Cheese', 'Organic eggs', 'Milk'][i], x + 26, 862, 18, dark); small(i === 0 ? '2 packs · use soon' : 'Fresh · 1 carton', x + 26, 892, 14, dark)
  }
}
function addItems(dark = false) {
  appBackground(dark); nav(dark); title('Add item', 410, 180, 48, dark); small('Add groceries manually. Dates and icons stay organized.', 410, 242, 20, dark)
  card(410, 296, 1080, 610, dark); field('Item name', 'Organic eggs', 448, 336, 560, dark); field('Category', 'Dairy  ▾', 448, 426, 260, dark)
  field('Quantity', '1', 736, 426, 120, dark); field('Unit', 'carton  ▾', 884, 426, 124, dark); field('Expiration date', 'Choose a date  ▾', 448, 526, 560, dark); field('Notes', 'Optional note…', 448, 626, 560, dark)
  round(1080, 340, 356, 310, 22, dark ? '#29312a' : colors.subtle, dark ? colors.darkLine : colors.border); circle(1258, 481, 87, dark ? colors.darkSurface : colors.surface, dark ? colors.darkLine : colors.border, 1.5); circle(1258, 481, 42, '#fff8eb', '#e3cdaf', 3); small('Auto-matched icon', 1175, 586, 16, dark)
  button('Add to inventory', 448, 792, 230, 52, dark); small('Your item appears with its matching icon and date.', 700, 807, 15, dark)
}
function scanning(dark = false) {
  appBackground(dark); nav(dark); title('Scan items', 410, 180, 48, dark); small('Choose a photo source, then review what was found.', 410, 242, 20, dark)
  card(410, 300, 520, 250, dark); card(962, 300, 520, 250, dark)
  round(448, 338, 74, 74, 22, dark ? '#29312a' : '#e8ece1'); text('▱', 469, 350, 36, dark ? colors.darkText : colors.olive, 600)
  title('Fridge or grocery cart', 448, 435, 24, dark); small('Find multiple items in one photo', 448, 476, 16, dark); button('Choose a photo', 448, 510, 168, 38, dark)
  round(1000, 338, 74, 74, 22, dark ? '#29312a' : '#e8ece1'); text('▤', 1020, 352, 34, dark ? colors.darkText : colors.olive, 600)
  title('Receipt', 1000, 435, 24, dark); small('Read purchased items from a receipt', 1000, 476, 16, dark); button('Choose a receipt', 1000, 510, 174, 38, dark)
  card(410, 586, 1072, 260, dark); title('Review detected items', 444, 615, 24, dark); small('Nothing is saved until you confirm.', 444, 650, 16, dark)
  ;['Organic eggs', 'Baby spinach', 'Tomatoes'].forEach((item, i) => {
    const y = 694 + i * 52; round(444, y, 1000, 40, 11, dark ? colors.dark : colors.bg, dark ? colors.darkLine : colors.border)
    circle(471, y + 20, 12, [colors.orange, '#5f8a5b', '#c96452'][i]); title(item, 497, y + 10, 16, dark); small('1 item', 1290, y + 10, 14, dark)
  })
}
function recipes(dark = false) {
  appBackground(dark); nav(dark); title('Recipes', 410, 180, 48, dark); small('Turn what’s already in your fridge into something lovely.', 410, 242, 20, dark)
  card(410, 294, 1078, 208, dark); title('What sounds good?', 444, 322, 22, dark); round(444, 362, 1006, 60, 14, dark ? colors.dark : colors.surface, dark ? colors.darkLine : colors.border, 1.5); small('A quick, cozy dinner with what expires first…', 465, 380, 17, dark)
  pill('Quick dinner', 444, 442, 146, dark); pill('Use what’s expiring', 604, 442, 205, dark); pill('High protein', 824, 442, 150, dark); button('Generate recipes', 1262, 442, 188, 42, dark)
  title('Ideas for you', 410, 540, 28, dark)
  for (let i = 0; i < 3; i += 1) {
    const x = 410 + i * 365; card(x, 590, 330, 285, dark); round(x + 18, 610, 294, 125, 14, ['#e5ece0', '#f5e3d9', '#efece3'][i]); circle(x + 165, 672, 36, ['#5f8a5b', colors.orange, '#c96452'][i])
    title(['Spinach & egg toast', 'Golden cheese bake', 'Tomato pantry pasta'][i], x + 20, 756, 18, dark); small(i === 0 ? '20 min · breakfast' : '25 min · dinner', x + 20, 786, 14, dark); button('Save recipe', x + 20, 821, 140, 36, dark)
  }
}
function settings(dark = false) {
  appBackground(dark); nav(dark); title('Settings', 410, 180, 48, dark); small('Make Fridge Vision feel like yours.', 410, 242, 20, dark); small('Appearance', 410, 315, 16, dark)
  card(410, 344, 1060, 135, dark); title('Theme', 444, 372, 19, dark); small('Choose the look that’s comfortable for you.', 444, 406, 15, dark)
  round(1100, 378, 302, 48, 14, dark ? colors.dark : colors.subtle, dark ? colors.darkLine : colors.border); round(1198, 382, 97, 40, 11, colors.sage)
  small('☼ Light', 1117, 393, 15, dark); text('☾ Dark', 1210, 393, 15, '#2e3626', 600); small('◉ System', 1314, 393, 15, dark)
  small('Getting started', 410, 523, 16, dark); card(410, 552, 1060, 112, dark); title('App tour', 444, 578, 19, dark); small('Revisit the walkthrough whenever you like.', 444, 612, 15, dark); button('Watch app tour', 1224, 585, 194, 44, dark)
  card(410, 685, 1060, 118, dark); title('Group by category', 444, 714, 19, dark); small('Organize items into collapsible sections.', 444, 748, 15, dark); round(1332, 716, 72, 38, 19, colors.sage); circle(1383, 735, 15, colors.surface)
}
function moreTools(dark = false) {
  appBackground(dark); nav(dark); title('Everyday details, made easy', 410, 180, 43, dark); small('Search, sort, edit, and track what you’ve used.', 410, 242, 20, dark); card(410, 300, 1080, 500, dark)
  title('Pantry', 450, 340, 28, dark); small('8 items', 590, 349, 16, dark)
  ;['Pasta', 'Tomatoes', 'Spinach', 'Olive oil'].forEach((item, i) => {
    const y = 402 + i * 80; round(446, y, 1000, 62, 14, dark ? colors.dark : colors.bg, dark ? colors.darkLine : colors.border); circle(484, y + 31, 19, [colors.orange, '#c96452', '#5f8a5b', '#f2b05b'][i]); title(item, 523, y + 18, 17, dark); small(i === 2 ? 'Use soon' : 'In stock', 1185, y + 20, 15, dark); text('✎', 1380, y + 17, 22, dark ? colors.darkMuted : colors.muted)
  })
  button('Mark used', 450, 832, 154, 42, dark); small('Fold away categories or update a card anytime.', 630, 844, 15, dark)
}
function caption(headline, sub, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; round(300, 945, 1320, 88, 22, '#fcfbf7f5', colors.border, 1.5); text(headline, 960, 958, 26, '#354332', 600, 'center', true); text(sub, 960, 994, 17, colors.muted, 400, 'center'); ctx.restore()
}
function draw(t) {
  ctx.clearRect(0, 0, W, H)
  if (t < 7) {
    ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H)
    const p = Math.max(0, Math.min(1, (t - .45) / 2.1)); const drift = Math.sin(t * .2) * 8
    branch(-24, 530 + drift, 1.15, p, 1); branch(W + 24, 530 - drift, 1.15, p, -1)
    const logoP = Math.max(0, Math.min(1, (t - 2.8) / 2.4)); logo(425, 275, 370, logoP)
    if (t > 4.6) { const fade = Math.min(1, (t - 4.6) / .7); ctx.save(); ctx.globalAlpha = fade; text('Fridge Vision', 890, 495, 64, '#354332', 600, 'left', true); text('A little more care for everything fresh.', 894, 578, 24, colors.muted); ctx.restore() }
    if (t > 5.5) caption('Your kitchen, in a clearer light', 'A friendly guide to Fridge Vision', Math.min(1, (t - 5.5) * 1.8))
    return
  }
  if (t < 68) {
    let chapter = 0; let start = 7
    if (t >= 62) { chapter = 5; start = 62 } else if (t >= 52) { chapter = 4; start = 52 } else if (t >= 40) { chapter = 3; start = 40 } else if (t >= 29) { chapter = 2; start = 29 } else if (t >= 19) { chapter = 1; start = 19 }
    ;[inventory, addItems, scanning, recipes, settings, moreTools][chapter](chapter === 4 && t > 57)
    const copy = [
      ['Know what to use first', 'Expiration dates, quick filters, search, and sorting keep everything in view.'],
      ['Add groceries in a few taps', 'Names, quantities, dates, and matching icons stay together.'],
      ['Scan, then review', 'Use a fridge, cart, or receipt photo. Confirm before saving.'],
      ['Cook with what you have', 'Give recipes a prompt, then save the ideas you like.'],
      ['Make the app yours', 'Pick light or dark mode and choose which categories appear.'],
      ['Small tools, less waste', 'Search, sort, edit, collapse categories, and mark items used.'],
    ][chapter]
    const target = [[1470, 228], [590, 385], [700, 526], [1328, 456], [1280, 400], [1060, 840]][chapter]
    const phase = ((t - start) * .8) % 1; const x = target[0] + Math.sin(t * 1.1) * 28; const y = target[1] + Math.cos(t * 1.4) * 18
    circle(x, y, 23, '#59664b1c', `rgba(89,102,75,${.5 - phase * .2})`, 2)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y + 29); ctx.lineTo(x + 8, y + 22); ctx.lineTo(x + 17, y + 36); ctx.lineTo(x + 23, y + 33); ctx.lineTo(x + 14, y + 19); ctx.lineTo(x + 25, y + 18); ctx.closePath(); ctx.fillStyle = chapter === 4 && t > 57 ? colors.darkText : colors.ink; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = colors.surface; ctx.stroke()
    caption(copy[0], copy[1])
    return
  }
  const end = t - 68; const shrink = Math.max(0, 1 - Math.max(0, end - 2) / 7)
  ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H)
  branch(-18, H - 20, 2.25 * shrink, .85, 1, .9); branch(W + 18, 18, 2.05 * shrink, .82, -1, .9); branch(-10, 15, 1.8 * shrink, .72, 1, .6); branch(W + 10, H - 15, 1.8 * shrink, .72, -1, .6)
  if (end < 4.5) {
    for (let i = 0; i < 8; i += 1) {
      const x = 220 + i * 210 + Math.sin(end + i) * 26; const y = 420 + (i % 3) * 95 - end * 100 - i * 8; const alpha = Math.max(0, .88 - end / 5)
      ctx.save(); ctx.globalAlpha = alpha; round(x, y, 170, 110, 17, colors.surface, colors.border, 2); circle(x + 38, y + 40, 20, i % 2 ? '#5f8a5b' : colors.orange); ctx.restore()
    }
    nav(false, Math.max(0, Math.min(1, (end - 2) / 2.2)))
    for (let i = 0; i < 12; i += 1) {
      const x = (i * 173 + end * 230) % W; const y = (i * 107 + end * (180 + (i % 3) * 40)) % H
      drawLeaf(x, y, .42, end * .5 + i, '#899a7cb8')
    }
  }
  if (end > 5.5) {
    const alpha = Math.min(1, (end - 5.5) / 1.2); ctx.save(); ctx.globalAlpha = alpha
    text('Good things don’t last forever.', 960, 420, 44, '#354332', 600, 'center', true)
    text('Enjoy them while they’re fresh.', 960, 480, 44, '#354332', 600, 'center', true)
    ctx.restore(); logo(828, 555, 264, Math.min(1, (end - 7.2) / 2.1))
  }
  if (end > 12.5) { ctx.fillStyle = `rgba(247,244,237,${Math.min(.84, (end - 12.5) * .84)})`; ctx.fillRect(0, 0, W, H) }
}

draw(0)
renderButton.addEventListener('click', async () => {
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) { status.textContent = 'This browser cannot record the tour. Try a current Chrome or Safari build.'; return }
  const mime = ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4;codecs="avc1.42E01E"', 'video/mp4'].find((type) => MediaRecorder.isTypeSupported(type))
  if (!mime) { status.textContent = 'This browser does not expose MP4 recording. The video file was not created.'; return }
  renderButton.disabled = true
  status.textContent = 'Preparing the original score and starting the full-length render…'
  const audio = new Audio('/videos/fridge-vision-tour-original.wav')
  audio.preload = 'auto'
  const audioContext = new AudioContext()
  await audioContext.resume()
  const source = audioContext.createMediaElementSource(audio)
  const audioDestination = audioContext.createMediaStreamDestination()
  source.connect(audioDestination)
  const stream = canvas.captureStream(30)
  audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track))
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 9_000_000, audioBitsPerSecond: 192_000 })
  const chunks = []
  recorder.ondataavailable = (event) => { if (event.data?.size) chunks.push(event.data) }
  recorder.onerror = () => { status.textContent = 'Rendering stopped because the browser recorder reported an error.'; renderButton.disabled = false }
  recorder.onstop = async () => {
    status.textContent = 'Finishing the MP4 and saving it into the app…'
    const blob = new Blob(chunks, { type: 'video/mp4' })
    const result = await fetch('http://127.0.0.1:5175/tour.mp4', { method: 'POST', headers: { 'Content-Type': 'video/mp4' }, body: blob })
    status.textContent = result.ok ? `Render complete (${(blob.size / 1_000_000).toFixed(1)} MB). You can close this page.` : 'The render completed, but the local app could not save the MP4.'
    renderButton.disabled = false
    await audioContext.close()
  }
  recorder.start(1000)
  await audio.play()
  const start = performance.now()
  const loop = (now) => {
    const time = Math.min(82, (now - start) / 1000)
    draw(time)
    status.textContent = `Rendering ${Math.floor(time)} / 82 seconds…`
    if (time < 82) requestAnimationFrame(loop)
    else { audio.pause(); recorder.stop(); stream.getTracks().forEach((track) => track.stop()) }
  }
  requestAnimationFrame(loop)
})
