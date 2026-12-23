// Inicia a API SQLite e o Vite juntos.
import { spawn } from 'node:child_process'
const run = args => spawn(process.execPath, args, { stdio: 'inherit' })
const children = [
  run(['server/index.mjs', '--api-only', '--port', '8787']),
  run(['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort', ...process.argv.slice(2)]),
]
const stop = code => { for (const c of children) c.kill(); process.exit(code) }
for (const c of children) c.on('exit', code => stop(code ?? 0))
process.on('SIGINT', () => stop(0))
