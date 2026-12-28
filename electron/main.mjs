import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'

app.setName('NEXUS')

if (!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(async () => {
  process.env.NEXUS_DATA_DIR = join(app.getPath('userData'), 'data')
  await import('../server/index.mjs')

  const win = new BrowserWindow({ width: 1280, height: 800, autoHideMenuBar: true })
  // o servidor leva um instante para começar a responder
  for (let i = 0; i < 50; i++) {
    try { await win.loadURL('http://127.0.0.1:4173'); break }
    catch { await new Promise(r => setTimeout(r, 200)) }
  }
})

app.on('window-all-closed', () => app.quit())