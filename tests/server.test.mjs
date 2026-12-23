import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'

// Usa uma cópia temporária: o banco real nunca é tocado.
const dir = resolve('.test-tmp')
const base = 'http://127.0.0.1:8799'

async function start() {
  const child = spawn(process.execPath, [join(dir, 'server/index.mjs'), '--api-only', '--port', '8799'], { stdio: 'ignore' })
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/auth`); return child } catch { await new Promise(r => setTimeout(r, 100)) }
  }
  child.kill(); throw new Error('Servidor não iniciou')
}
const stop = child => new Promise(r => { child.on('exit', r); child.kill() })

test('grava no SQLite, persiste após reiniciar e migra sem sobrescrever', async () => {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir)
  for (const p of ['server', 'database']) cpSync(p, join(dir, p), { recursive: true })
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction')
  let server = await start()
  try {
    const headers = { 'Content-Type': 'application/json' }
    const call = (path, method = 'GET', body) => fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
    assert.equal((await fetch(`${base}/api/migrate`, { method: 'POST', body: '{}' })).status, 415)
    await call('/api/data?key=__network_test__', 'PUT', { value: 1 })
    await call('/api/data?key=motos', 'PUT', { value: [{ id: 'a' }] })
    const migration = await call('/api/migrate', 'POST', { entries: [{ key: 'motos', value: [] }, { key: 'livros', value: [{ id: 'b' }] }] })
    assert.equal((await migration.json()).migrated, true)
    await stop(server); server = await start()
    const read = async key => (await (await call(`/api/data?key=${key}`)).json()).value
    assert.deepEqual(await read('motos'), [{ id: 'a' }])
    assert.deepEqual(await read('livros'), [{ id: 'b' }])
  } finally {
    await stop(server); rmSync(dir, { recursive: true, force: true })
  }
})
