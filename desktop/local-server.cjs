const { fork } = require('node:child_process')
const { join } = require('node:path')
const lan = require('./lan.cjs')

let active
let quitting = false

async function stop() {
  if (!active) return
  const { child, exited } = active
  if (child.connected) child.disconnect()
  await exited
}

exports.stop = stop

exports.start = async function start(directory, shared) {
  if (active && active.shared !== shared) await stop()
  if (quitting) throw new Error('Browsercraft wird beendet.')
  if (active) return active.ready

  const port = Number(process.env.WUERFELWILD_DESKTOP_PORT ?? 41681)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Ungültiger lokaler Spielport.')
  const child = fork(join(__dirname, 'dist-server/index.js'), [], {
    cwd: __dirname, execArgv: [],
    env: { ELECTRON_RUN_AS_NODE: '1', HOST: shared ? '0.0.0.0' : '127.0.0.1', PORT: String(port),
      WUERFELWILD_DESKTOP: '1', WUERFELWILD_DESKTOP_SHARED: shared ? '1' : '0',
      WUERFELWILD_DATA: directory, WUERFELWILD_SOUNDTRACK_LOCAL_DIR: join(__dirname, 'soundtrack') },
  })
  const server = { shared, child, port, listening: false, players: [], events: [] }
  const exited = new Promise(resolve => {
    const finished = () => {
      if (active?.child === child) {
        active = undefined
        lan.unshare()
      }
      resolve()
    }
    child.once('exit', finished)
    child.once('error', finished)
  })
  const ready = new Promise((resolve, reject) => {
    child.on('message', message => {
      if (message === 'ready') {
        server.listening = true
        if (shared) lan.share(port)
        resolve(new URL('http://127.0.0.1:' + port))
      } else if (shared && message?.type === 'host-console') {
        server.players = message.players
        server.events = message.events
      }
    })
    child.once('error', reject)
    void exited.then(() => reject(new Error('Der lokale Spielserver konnte nicht starten. Ist Port ' + port + ' belegt?')))
  })
  active = Object.assign(server, { ready, exited })
  return ready
}

exports.hostConsole = function hostConsole() {
  if (!active?.shared || !active.listening || !active.child.connected) return
  return { addresses: lan.addresses(active.port), players: active.players, events: active.events }
}

exports.setPlayerAdmin = function setPlayerAdmin(code, player, enabled) {
  if (!active?.shared || !active.listening || !active.child.connected) throw new Error('Die LAN-Freigabe ist beendet.')
  return new Promise((resolve, reject) => {
    active.child.send({ type: 'player-admin', code, player, enabled }, error => error ? reject(error) : resolve())
  })
}

exports.stopBeforeQuit = function stopBeforeQuit(event, app) {
  if (!active) return
  event.preventDefault()
  if (quitting) return
  quitting = true
  void stop().then(() => app.quit())
}
