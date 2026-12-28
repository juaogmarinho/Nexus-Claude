import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hostname, networkInterfaces } from 'node:os'
import { createRequire } from 'node:module'
import initSqlJs from 'sql.js'

const root = resolve(fileURLToPath(new URL('../', import.meta.url)))
const dataDirectory = process.env.NEXUS_DATA_DIR || join(root, 'data')
const databasePath = join(dataDirectory, 'nexus.sqlite')
const distDirectory = join(root, 'dist')
const schema = readFileSync(join(root, 'database', 'schema.sql'), 'utf8')
const require = createRequire(import.meta.url)
const sqlPackagePath = require.resolve('sql.js')
const portArgument = process.argv.indexOf('--port')
const port = Number(process.env.NEXUS_PORT || (portArgument >= 0 ? process.argv[portArgument + 1] : 4173))
const apiOnly = process.argv.includes('--api-only')
const host = apiOnly ? '127.0.0.1' : '0.0.0.0'
const bodyLimit = 32 * 1024 * 1024

mkdirSync(dataDirectory, { recursive: true })
const SQL = await initSqlJs({ locateFile: name => join(dirname(sqlPackagePath), name) })
const db = existsSync(databasePath) ? new SQL.Database(readFileSync(databasePath)) : new SQL.Database()
db.run(schema)
const persist = () => {
  const temporaryPath = `${databasePath}.tmp`
  writeFileSync(temporaryPath, db.export())
  renameSync(temporaryPath, databasePath)
}
if (!existsSync(databasePath)) persist()

const json = (response, status, value) => {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(value))
}

// Sem chave: aceita só endereços da própria rede (bloqueia DNS rebinding).
function isLocalHost(request) {
  const name = (request.headers.host ?? '').toLowerCase().replace(/:\d+$/, '')
  const self = hostname().toLowerCase()
  return ['localhost', '[::1]', self, `${self}.local`].includes(name) ||
    /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3}){2,3}$/.test(name)
}

function readBody(request) {
  return new Promise((resolveBody, reject) => {
    let size = 0
    let tooLarge = false
    const chunks = []
    request.on('data', chunk => {
      if (tooLarge) return
      size += chunk.length
      if (size > bodyLimit) {
        tooLarge = true
        reject(Object.assign(new Error('Corpo da requisição excede 32 MB.'), { status: 413 }))
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (tooLarge) return
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(Object.assign(new Error('JSON inválido.'), { status: 400 })) }
    })
    request.on('error', reject)
  })
}

function getValue(key) {
  const result = db.exec('SELECT value_json FROM app_data WHERE key = ?', [key])
  if (!result.length || !result[0].values.length) return { found: false }
  return { found: true, value: JSON.parse(String(result[0].values[0][0])) }
}

function upsertValue(key, value) {
  db.run(`INSERT INTO app_data (key, value_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
  [key, JSON.stringify(value)])
  persist()
}

async function serveStatic(request, response, pathname) {
  if (!existsSync(distDirectory)) {
    json(response, 503, { error: 'Aplicação não compilada. Rode npm run build.' })
    return
  }
  const relativePath = pathname === '/' ? 'index.html' : normalize(pathname.replace(/^[/\\]+/, ''))
  const filePath = resolve(distDirectory, relativePath)
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
    json(response, 400, { error: 'Caminho inválido.' })
    return
  }
  const target = existsSync(filePath) ? filePath : join(distDirectory, 'index.html')
  try {
    const contents = readFileSync(target)
    const types = {
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.ico': 'image/x-icon',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.wasm': 'application/wasm',
    }
    response.writeHead(200, { 'content-type': types[extname(target)] ?? 'application/octet-stream' })
    response.end(contents)
  } catch {
    json(response, 404, { error: 'Arquivo não encontrado.' })
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost')
  if (url.pathname.startsWith('/api/')) {
    if (!isLocalHost(request)) return json(response, 403, { error: 'Acesso permitido apenas pela rede local.' })
    // Exigir JSON impede que páginas de outros sites enviem gravações.
    if (request.method !== 'GET' && !request.headers['content-type']?.startsWith('application/json')) {
      return json(response, 415, { error: 'Envie JSON.' })
    }
    try {
      if (url.pathname === '/api/auth' && request.method === 'GET') {
        response.writeHead(204, { 'cache-control': 'no-store' })
        response.end()
        return
      }
      if (url.pathname === '/api/data' && request.method === 'GET') {
        const key = url.searchParams.get('key')
        if (!key || key.length > 100) return json(response, 400, { error: 'Chave de dado inválida.' })
        return json(response, 200, getValue(key))
      }
      if (url.pathname === '/api/data' && request.method === 'PUT') {
        const key = url.searchParams.get('key')
        if (!key || key.length > 100) return json(response, 400, { error: 'Chave de dado inválida.' })
        const body = await readBody(request)
        if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.hasOwn(body, 'value')) {
          return json(response, 400, { error: 'Campo value obrigatório.' })
        }
        upsertValue(key, body.value)
        return json(response, 200, { saved: true })
      }
      if (url.pathname === '/api/migrate' && request.method === 'POST') {
        const body = await readBody(request)
        if (!body || typeof body !== 'object' || !Array.isArray(body.entries) || body.entries.length > 1000) {
          return json(response, 400, { error: 'Lista de migração inválida.' })
        }
        let added = 0
        db.run('BEGIN IMMEDIATE')
        try {
          for (const entry of body.entries) {
            if (!entry || typeof entry.key !== 'string' || !entry.key || entry.key.length > 100 || !Object.hasOwn(entry, 'value')) {
              throw Object.assign(new Error('Registro inválido na migração.'), { status: 400 })
            }
            // Só completa o que falta: nunca sobrescreve o que já está no SQLite.
            if (db.exec('SELECT 1 FROM app_data WHERE key = ?', [entry.key]).length) continue
            db.run('INSERT INTO app_data (key, value_json) VALUES (?, ?)', [entry.key, JSON.stringify(entry.value)])
            added++
          }
          db.run('COMMIT')
        } catch (error) {
          db.run('ROLLBACK')
          throw error
        }
        if (added) persist()
        return json(response, 200, { migrated: added > 0 })
      }
      return json(response, 404, { error: 'Endpoint não encontrado.' })
    } catch (error) {
      return json(response, error.status ?? 500, { error: error.message ?? 'Erro interno do servidor.' })
    }
  }
  if (apiOnly) return json(response, 404, { error: 'Endpoint não encontrado.' })
  await serveStatic(request, response, decodeURIComponent(url.pathname))
})

server.listen(port, host, () => {
  console.log(`NEXUS disponível em http://localhost:${port}`)
  if (!apiOnly) {
    for (const addresses of Object.values(networkInterfaces())) {
      for (const address of addresses ?? []) {
        if (address.family === 'IPv4' && !address.internal) console.log(`Acesso na rede: http://${address.address}:${port}`)
      }
    }
  }
  console.log(`Banco SQLite: ${databasePath}`)
})
