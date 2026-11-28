const { app, BrowserWindow, dialog, ipcMain, session } = require('electron')
const { join } = require('node:path')
const lan = require('./lan.cjs')
const localServer = require('./local-server.cjs')

function windowFor(partition, preload) {
  const window = new BrowserWindow({ width: preload ? 1080 : 1280, height: preload ? 740 : 820, backgroundColor: '#132620',
    icon: process.platform === 'linux' ? join(__dirname, 'island.png') : undefined, webPreferences: {
    partition, preload, sandbox: true, contextIsolation: true, nodeIntegration: false,
  } })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  return window
}

function launcher() {
  const home = windowFor('launcher', join(__dirname, 'preload.cjs'))
  ipcMain.handle('lan-servers', event => {
    if (event.sender === home.webContents) return lan.snapshot()
  })
  let opening = false
  home.loadFile(join(__dirname, 'launcher.html'))
  home.webContents.on('will-navigate', async event => {
    event.preventDefault()
    if (opening) return
    let url = new URL(event.url)
    const local = url.protocol === 'file:' && ['?local', '?shared'].includes(url.search)
    if (!local && !['http:', 'https:'].includes(url.protocol)) return
    opening = true
    if (local) {
      try { url = await localServer.start(join(app.getPath('userData'), 'islands'), url.search === '?shared') }
      catch (error) {
        opening = false
        if (!home.isDestroyed()) dialog.showErrorBox('Lokaler Spielstart fehlgeschlagen', error.message)
        return
      }
    }
    const game = windowFor(local ? 'persist:local' : 'persist:network')
    const guard = event => {
      const next = new URL(event.url)
      if (next.protocol !== url.protocol || next.host !== url.host) event.preventDefault()
    }
    game.webContents.on('will-navigate', guard)
    game.webContents.on('will-redirect', guard)
    game.on('closed', () => { opening = false; if (!home.isDestroyed()) home.show() })
    home.hide()
    try {
      await game.loadURL(url.href)
    } catch {
      if (!game.isDestroyed()) {
        game.close()
        dialog.showErrorBox('Spiel konnte nicht geöffnet werden', 'Prüfe die Spieladresse und die Verbindung zum Server.')
      }
    }
  })
}

app.whenReady().then(() => {
  if (!app.requestSingleInstanceLock()) return app.quit()
  session.fromPartition('persist:network').setPermissionRequestHandler((_, permission, callback) => callback(permission === 'pointerLock' || permission === 'fullscreen'))
  lan.open()
  launcher()
})
app.on('before-quit', event => localServer.stopBeforeQuit(event, app))
app.on('will-quit', lan.close)
app.on('window-all-closed', () => app.quit())
