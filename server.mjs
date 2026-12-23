import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const dataDir = join(root, 'data')
const repliesFile = join(dataDir, 'replies.json')
const port = Number(process.env.PORT) || 4173
const dashboardPassword = process.env.DASHBOARD_PASSWORD

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

let writeQueue = Promise.resolve()

async function readReplies() {
  try {
    return JSON.parse(await readFile(repliesFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

async function saveReply(reply) {
  writeQueue = writeQueue.then(async () => {
    await mkdir(dataDir, { recursive: true })
    const replies = await readReplies()
    replies.push(reply)
    await writeFile(repliesFile, `${JSON.stringify(replies, null, 2)}\n`, 'utf8')
  })
  await writeQueue
}

function send(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
  })
  response.end(body)
}

function isDeveloper(request) {
  if (!dashboardPassword) return false

  const authorization = request.headers.authorization || ''
  const [scheme, encoded] = authorization.split(' ')
  if (scheme !== 'Basic' || !encoded) return false

  const credentials = Buffer.from(encoded, 'base64').toString('utf8')
  const separator = credentials.indexOf(':')
  if (separator < 0) return false

  const username = credentials.slice(0, separator)
  const suppliedPassword = credentials.slice(separator + 1)
  return username === 'developer' && suppliedPassword === dashboardPassword
}

function requireDeveloper(request, response) {
  if (isDeveloper(request)) return true

  response.setHeader('WWW-Authenticate', 'Basic realm="Developer dashboard"')
  send(response, 401, JSON.stringify({ error: 'Developer access required' }))
  return false
}

createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`)

  if (request.method === 'GET' && url.pathname === '/api/replies') {
    if (!requireDeveloper(request, response)) return

    try {
      const replies = await readReplies()
      send(response, 200, JSON.stringify(replies))
    } catch (error) {
      console.error(error)
      send(response, 500, JSON.stringify({ error: 'Unable to read replies' }))
    }
    return
  }

  if (request.method === 'POST' && url.pathname === '/api/replies') {
    try {
      let body = ''
      for await (const chunk of request) body += chunk
      const input = JSON.parse(body || '{}')
      const option = typeof input.option === 'string' ? input.option.trim() : ''
      const custom = typeof input.custom === 'string' ? input.custom.trim() : ''
      const message = custom || option

      if (!message) {
        send(response, 400, JSON.stringify({ error: 'A reply is required' }))
        return
      }

      const reply = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        option: option || null,
        custom: custom || null,
        message,
        createdAt: new Date().toISOString(),
      }
      await saveReply(reply)
      send(response, 201, JSON.stringify(reply))
    } catch (error) {
      console.error(error)
      send(response, 400, JSON.stringify({ error: 'Invalid reply request' }))
    }
    return
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    send(response, 405, JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  const pathname = url.pathname === '/' ? '/index.html' : url.pathname
  const normalized = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '')
  const filePath = join(root, normalized)

  if (pathname === '/dashboard.html' && !requireDeveloper(request, response)) return

  if (!filePath.startsWith(root)) {
    send(response, 403, JSON.stringify({ error: 'Forbidden' }))
    return
  }

  try {
    const file = await readFile(filePath)
    send(response, 200, request.method === 'HEAD' ? '' : file, contentTypes[extname(filePath)] || 'application/octet-stream')
  } catch (error) {
    if (error.code === 'ENOENT') {
      send(response, 404, 'Not found', 'text/plain; charset=utf-8')
    } else {
      console.error(error)
      send(response, 500, 'Server error', 'text/plain; charset=utf-8')
    }
  }
}).listen(port, '0.0.0.0', () => {
  console.log(`Love reply server running on http://localhost:${port}`)
})
