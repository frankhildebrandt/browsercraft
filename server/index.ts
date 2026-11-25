import { createHash, randomInt, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { WebSocket, WebSocketServer } from 'ws'
import { PROTOCOL, readClientMessage, validCode } from '../src/multiplayer/protocol'
import type { AccountInfo, Avatar, Connect, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION } from '../src/world/grid'
import { isIslandAdminCommand } from '../src/world/island-admin'
import { islandBiome } from '../src/world/biomes'
import { discoverIslandDimensions } from '../src/world/island-size'
import { islandOutline } from '../src/world/island-outlines'
import type { IslandLocation } from '../src/world/sea-chart'
import { IslandNetwork } from './island-network'
import { followSavedIsland } from './island-join'
import { Room } from './room'
import { RoomStore } from './room-store'
import { s3SaveObjects } from './s3-save-objects'
import { serve } from './static'
import { isSoundtrackPath, serveSoundtrack } from './soundtrack'
import { soundtrackObjects } from './soundtrack-objects'
import { WatchYTAccounts, WatchYTUnavailable, watchytAccountKey } from './watchyt'
import type { WatchYTIdentity } from './watchyt'

const ROOT = resolve('dist')
const SOUNDTRACK = soundtrackObjects(process.env)
const MAX_CLIENTS = 64
const MAX_ROOMS = 16
const STEP = .05
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 4180)
const rooms = new Map<string, Room>()
const activeCharacters = new Set<string>()
const pendingSaves = new Map<string, Room>()
const accessMode = process.env.WUERFELWILD_WATCHYT_ONLY ?? '0'
if (accessMode !== '0' && accessMode !== '1') throw new Error('WUERFELWILD_WATCHYT_ONLY erwartet 0 oder 1.')
const watchytOnly = accessMode === '1'
const watchyt = new WatchYTAccounts(process.env.WATCHYT_URL)
const admins = new Set((process.env.WUERFELWILD_ADMIN_DISCORD_IDS ?? '').split(',')
  .map(id => id.trim()).filter(Boolean).map(watchytAccountKey))
if (watchytOnly && !watchyt.enabled) throw new Error('Der WatchYT-only-Betrieb benötigt WATCHYT_URL.')
if (!existsSync(resolve(ROOT, 'index.html'))) throw new Error('Erzeuge zuerst den Browserbuild mit npm run build.')
const objects = s3SaveObjects(process.env)
const store = new RoomStore(resolve(process.env.WUERFELWILD_DATA ?? '.multiplayer'), objects)
await store.open()
const network = new IslandNetwork(store)

function loadIsland(code: string): Room {
  const running = rooms.get(code)
  if (running) return running
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  const saved = store.read(code)
  if (!saved) throw new Error('Diese Insel ist nicht mehr erreichbar.')
  const room = new Room(saved, store.wasRecovered(code))
  rooms.set(code, room)
  return room
}

function createIsland(seed: string, owner: string, name?: string, location?: IslandLocation): Room {
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  let code: string
  do {
    code = Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join('')
  } while (rooms.has(code) || store.has(code))
  const site = location ?? { cell: network.root() }
  const island = network.allocateName(name)
  const worldSeed = seed.trim() || code
  const record: RoomRecord = { code, seed: worldSeed, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    ...discoverIslandDimensions(worldSeed, GENERATOR_VERSION), shape: islandOutline(worldSeed, GENERATOR_VERSION),
    mode: 'collect', island, owner, location: site, weatherOverride: null, skyOverride: null, effectOverride: null }
  store.write(record)
  network.add({ code, name: island, mode: 'collect', count: 0, location: site,
    biome: islandBiome(record.seed, record.generator) })
  const room = new Room(record)
  rooms.set(code, room)
  return room
}

function getRoom(message: Connect, owner: string): Room {
  return message.type === 'join' ? loadIsland(message.code) : createIsland(message.seed, owner, message.island)
}

function listIslands(from?: string) {
  const count = (code: string) => rooms.get(code)?.size ?? 0
  if (from !== undefined) return validCode(from) ? network.chart(from, count) : undefined
  return store.list().map(island => ({ ...island, count: count(island.code) }))
}

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

function characterArrival(room: Room, account: string, legacyKey?: string) {
  return () => room.claimLegacy(account, store.character(account), legacyKey && hashKey(legacyKey), () => writeRoom(room))
}

const WATCHYT_LOGIN = '/api/auth/discord?returnTo=%2Fwuerfelwild%2F'

function requireWatchYTLogin(url: URL, response: ServerResponse) {
  if (url.pathname === '/' && url.searchParams.get('embed') !== 'watchyt') {
    response.writeHead(302, { Location: WATCHYT_LOGIN, 'Cache-Control': 'no-store' }).end()
    return
  }
  if (url.pathname === '/') {
    response.writeHead(401, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'",
    }).end(`<!doctype html><html lang="de"><meta charset="utf-8"><title>Würfelwild</title><a href="${WATCHYT_LOGIN}" target="_top">Mit WatchYT anmelden</a></html>`)
    return
  }
  response.writeHead(401, { 'Cache-Control': 'no-store' }).end()
}

const http = createServer((request, response) => {
  async function handle() {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const accountRequest = request.method === 'GET' && url.pathname === '/api/account'
    const pageRequest = request.method === 'GET' || request.method === 'HEAD'
    let identity: WatchYTIdentity | undefined
    let unavailable = false
    if (accountRequest || (watchytOnly && pageRequest && url.pathname !== '/healthz')) {
      try {
        identity = await watchyt.identify(request.headers.cookie)
      } catch {
        unavailable = true
      }
      if (watchytOnly && !identity && !unavailable) return requireWatchYTLogin(url, response)
    }
    if (accountRequest) {
      let info: AccountInfo = { enabled: watchyt.enabled }
      try {
        if (identity) {
          const saved = store.profile(identity.account)
          info.profile = { name: identity.name, avatar: saved?.avatar,
            code: saved && network.has(saved.code) ? saved.code : undefined, startCode: network.startCode }
        }
        if (unavailable) info.unavailable = true
      } catch { info = { enabled: watchyt.enabled, unavailable: true } }
      response.writeHead(info.unavailable ? 503 : 200, {
        'Content-Type': 'application/json', 'Cache-Control': 'no-store',
      }).end(JSON.stringify(info))
      return
    }
    if (unavailable) {
      response.writeHead(503, { 'Cache-Control': 'no-store' }).end('Die WatchYT-Anmeldung ist gerade nicht erreichbar.')
      return
    }
    if (isSoundtrackPath(url.pathname)) return serveSoundtrack(SOUNDTRACK, url.pathname, request, response)
    await serve(ROOT, request, response, listIslands, watchytOnly)
  }
  void handle().catch(error => {
    console.error(error)
    if (response.headersSent) response.destroy()
    else response.writeHead(500).end()
  })
})
const live = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false })
const awaitingPong = new Set<WebSocket>()
const verifiedSessions = new WeakMap<IncomingMessage, WatchYTIdentity>()

http.on('upgrade', async (request, socket, head) => {
  function reject(status: '401 Unauthorized' | '503 Service Unavailable') {
    if (socket.writable) socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  }
  try {
    const origin = new URL(request.headers.origin ?? '')
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    if (stopping || path !== '/live' || origin.host !== request.headers.host || !['http:', 'https:'].includes(origin.protocol) ||
      live.clients.size >= MAX_CLIENTS) {
      socket.destroy()
      return
    }
    if (watchytOnly) {
      socket.once('error', () => socket.destroy())
      const identity = await watchyt.identify(request.headers.cookie)
      if (!identity) return reject('401 Unauthorized')
      if (stopping || socket.destroyed || live.clients.size >= MAX_CLIENTS) {
        socket.destroy()
        return
      }
      verifiedSessions.set(request, identity)
    }
    live.handleUpgrade(request, socket, head, connection => live.emit('connection', connection, request))
  } catch (error) {
    if (error instanceof WatchYTUnavailable) reject('503 Service Unavailable')
    else socket.destroy()
  }
})

live.on('connection', (socket, request) => {
  const id = randomUUID()
  const joinLimit = setTimeout(() => { if (!room) socket.close(1008, 'Raumwahl fehlt') }, 8000)
  let room: Room | undefined
  let account: string | undefined
  let watchytPlayer = false
  let joining = false
  let second = 0
  let count = 0
  let lastExploration = 0
  const send = (message: ServerMessage) => {
    if (socket.readyState !== WebSocket.OPEN) return
    if (socket.bufferedAmount > 4 * 1024 * 1024) socket.terminate()
    else socket.send(JSON.stringify(message))
  }
  socket.on('pong', () => awaitingPong.delete(socket))
  socket.on('error', () => socket.terminate())
  socket.on('close', () => {
    clearTimeout(joinLimit)
    awaitingPong.delete(socket)
    if (room?.leave(id) && !stopping && (watchytPlayer || room.mode === 'collect' || !room.size) && !persist(room, true) && account) {
      pendingSaves.set(account, room)
    }
    if (account) activeCharacters.delete(account)
  })
  socket.on('message', async (data, binary) => {
    if (stopping) return
    const window = Math.floor(Date.now() / 1000)
    if (second !== window) { second = window; count = 0 }
    if (binary || ++count > 55) { socket.close(1008, 'Zu viele oder ungültige Daten'); return }
    const message = readClientMessage(data.toString())
    if (!message) { socket.close(1008, 'Ungültige Eingabe'); return }
    if (message.type === 'appearance') {
      if (!room || !account) return
      try {
        if (watchytPlayer) store.rememberProfile(account, { avatar: message.avatar, code: room.code })
        room.setAppearance(id, message.avatar)
        send({ type: 'appearance', avatar: message.avatar })
      } catch (error) {
        console.error('Das Charakterprofil konnte nicht gespeichert werden.', error)
        send({ type: 'appearance-refused', message: 'Die Figur konnte nicht gespeichert werden.' })
      }
      return
    }
    if (room && message.type !== 'host' && message.type !== 'join' && (message.islandRevision ?? 0) !== room.revision) return
    if (message.type === 'input') {
      room?.input(id, message)
      return
    }
    if (message.type === 'sail' || message.type === 'explore') {
      const source = room
      if (!source || !account) return
      let target: Room | undefined
      try {
        const profile = source.departure(id)
        let destination: string | IslandLocation
        if (message.type === 'sail') {
          if (!network.canSail(source.code, message.code)) throw new Error('Zu dieser Insel führt von hier keine bekannte Route.')
          destination = message.code
        } else {
          const now = Date.now()
          if (now - lastExploration < 8_000) throw new Error('Die letzte Erkundungsfahrt ist noch nicht abgeschlossen.')
          lastExploration = now
          destination = network.explore(source.code, message.course, () => randomInt(100))
        }
        if (!persist(source, true)) throw new Error('Die Ausgangsinsel konnte nicht gespeichert werden.')
        target = typeof destination === 'string' ? loadIsland(destination) : createIsland('', account, undefined, destination)
        const legacyKey = !watchytPlayer && message.type === 'sail' ? message.legacyKey : undefined
        const welcome = target.join(id, profile, send, account, { dock: true, rememberPosition: watchytPlayer, admin: admins.has(account),
          progress: characterArrival(target, account, legacyKey), achievementGlobal: store.achievementProgress(account) })
        room = target
        source.leave(id)
        if (!source.size) rooms.delete(source.code)
        if (watchytPlayer) rememberCharacter(account, profile.avatar, target.code)
        send(welcome)
      } catch (error) {
        if (target && !target.size) rooms.delete(target.code)
        send({ type: 'sail-refused', message: error instanceof Error ? error.message : 'Die Überfahrt war nicht möglich.' })
      }
      return
    }
    if (isIslandAdminCommand(message)) {
      room?.administer(id, message, record => {
        store.write(record)
        if (message.type === 'island-reset') network.setBiome(record.code, message.biome)
      })
      return
    }
    if (message.type !== 'host' && message.type !== 'join') {
      room?.command(id, message)
      return
    }
    if (room || joining) return
    if (message.protocol !== PROTOCOL) {
      send({ type: 'error', message: 'Für den Mehrspieler ist ein Client-Update erforderlich.', upgrade: true })
      socket.close(1000)
      return
    }
    let requested: Room | undefined
    try {
      joining = true
      const identity = watchytOnly ? verifiedSessions.get(request) :
        message.account === 'watchyt' ? await watchyt.identify(request.headers.cookie) : undefined
      if (stopping || socket.readyState !== WebSocket.OPEN) return
      if ((watchytOnly || message.account) && !identity) throw new Error('Melde dich bei WatchYT an, um deinen Charakter zu laden.')
      if (!identity && !message.key) throw new Error('Lade die Seite neu, um mit deinem Charakter zu spielen.')
      const character = identity?.account ?? hashKey('character:' + message.key)
      if (activeCharacters.has(character)) {
        send({ type: 'error', message: 'Dieser Charakter ist bereits verbunden.', retry: true })
        socket.close(1000)
        return
      }
      const pending = pendingSaves.get(character)
      if (pending && !persist(pending, true)) {
        send({ type: 'error', message: 'Dein letzter Spielstand konnte noch nicht gespeichert werden.', retry: true })
        socket.close(1000)
        return
      }
      const savedProfile = identity ? store.profile(character) : undefined
      const connect = identity
        ? followSavedIsland(message, code => network.has(code), savedProfile, network.startCode) : message
      const avatar = message.type === 'join' && message.resume ? savedProfile?.avatar ?? connect.avatar : connect.avatar
      requested = getRoom(connect, character)
      const legacyKey = !identity && connect.type === 'join' ? connect.legacyKey : undefined
      const welcome = requested.join(id, { name: identity?.name ?? connect.name, avatar }, send, character, {
        resume: connect.type === 'join' ? connect.resume : undefined,
        islandRevision: connect.type === 'join' ? connect.islandRevision : undefined,
        admin: Boolean(identity && admins.has(character)),
        rememberPosition: Boolean(identity),
        progress: characterArrival(requested, character, legacyKey),
        achievementGlobal: store.achievementProgress(character),
      })
      account = character
      watchytPlayer = Boolean(identity)
      if (watchytPlayer) rememberCharacter(character, avatar, requested.code)
      activeCharacters.add(character)
      room = requested
      clearTimeout(joinLimit)
      send(welcome)
    } catch (error) {
      if (requested && !requested.size) rooms.delete(requested.code)
      send({ type: 'error', message: error instanceof Error ? error.message : 'Der Raum konnte nicht geöffnet werden.',
        retry: error instanceof WatchYTUnavailable ? true : undefined })
      socket.close(1000)
    }
  })
})

function rememberCharacter(account: string, avatar: Avatar, code: string) {
  try { store.rememberProfile(account, { avatar, code }) }
  catch { console.error('WatchYT-Charakterprofil konnte nicht gespeichert werden.') }
}

function persist(room: Room, force: boolean) {
  if ((room.dirty || force || !room.size) && !writeRoom(room)) return false
  for (const [account, pending] of pendingSaves) {
    if (pending === room) pendingSaves.delete(account)
  }
  if (!room.size && rooms.get(room.code) === room) rooms.delete(room.code)
  else if (!force) room.trim()
  return true
}

function writeRoom(room: Room) {
  try {
    store.checkpointAchievements()
    store.write(room.snapshot())
    room.dirty = false
    return true
  } catch (error) {
    console.error(`Raum ${room.code} konnte nicht gespeichert werden.`, error)
    return false
  }
}

const tick = setInterval(() => {
  for (const room of rooms.values()) room.tick(STEP)
}, STEP * 1000)
const autosave = setInterval(() => {
  for (const room of rooms.values()) persist(room, false)
  void syncSaves()
}, 12_000)
const heartbeat = setInterval(() => {
  for (const socket of live.clients) {
    if (awaitingPong.has(socket)) socket.terminate()
    else if (socket.readyState === WebSocket.OPEN) {
      awaitingPong.add(socket)
      socket.ping()
    }
  }
}, 25_000)
let stopping = false
async function syncSaves(signal?: AbortSignal) {
  try { await store.flush(signal) }
  catch (error) {
    console.error('S3-Synchronisierung fehlgeschlagen. Neuere Spielstände bleiben lokal und werden erneut übertragen.',
      error instanceof Error ? error.name : '')
  }
}

async function stop() {
  if (stopping) return
  for (const room of rooms.values()) {
    if (!persist(room, true)) {
      console.error('Neustart abgebrochen. Die Inselspielstände konnten nicht gesichert werden.')
      return
    }
  }
  stopping = true
  clearInterval(tick)
  clearInterval(autosave)
  clearInterval(heartbeat)
  for (const socket of live.clients) socket.close(1012, 'Server wird aktualisiert')
  setTimeout(() => { for (const socket of live.clients) socket.terminate() }, 1200).unref()
  live.close()
  http.close()
  if (objects) {
    const deadline = AbortSignal.timeout(6000)
    // A running upload may have taken its snapshot before the final local saves.
    await syncSaves(deadline)
    if (!deadline.aborted) await syncSaves(deadline)
  }
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
http.listen(port, host, () => {
  console.log(`Würfelwild Mehrspieler läuft auf http://${host}:${port}/`)
  if (objects) void syncSaves()
})
