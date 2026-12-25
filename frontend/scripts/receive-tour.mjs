import { createServer } from 'node:http'
import { createWriteStream, writeFile } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { pipeline } from 'node:stream/promises'

const target = resolve(process.argv[2] || 'public/videos/fridge-vision-tour.mp4')
await mkdir(dirname(target), { recursive: true })
const server = createServer(async (req, res) => {
  const origin = req.headers.origin
  if (origin === 'http://127.0.0.1:5174' || origin === 'http://localhost:5174') {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
  const shotMatch = req.url?.match(/^\/shot\/(inventory|add|scan|scan-review|recipes|recipes-generated|settings|settings-dark)\.png$/)
  if (req.method !== 'POST' || (!['/tour.mp4', '/tour-review.png'].includes(req.url) && !shotMatch)) { res.writeHead(404); res.end('Not found'); return }
  try {
    if (req.url === '/tour-review.png') {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      await writeFile('/private/tmp/fridge-vision-tour-review.png', Buffer.concat(chunks))
      res.writeHead(201, { 'Content-Type': 'text/plain' }); res.end('Review sheet saved'); return
    }
    if (shotMatch) {
      const shotTarget = resolve('public/tour-scenes', shotMatch[1] + '.png')
      await mkdir(dirname(shotTarget), { recursive: true })
      await pipeline(req, createWriteStream(shotTarget))
      res.writeHead(201, { 'Content-Type': 'text/plain' }); res.end('Scene saved'); return
    }
    await pipeline(req, createWriteStream(target))
    res.writeHead(201, { 'Content-Type': 'text/plain' })
    res.end('Tour saved')
    console.log(`Saved ${target}`)
  } catch (error) {
    console.error(error)
    res.writeHead(500)
    res.end('Could not save the tour')
  }
})
const port = Number(process.env.TOUR_RECEIVER_PORT || 5175)
server.listen(port, '127.0.0.1', () => console.log(`Listening on 127.0.0.1:${port} → ${target}`))
