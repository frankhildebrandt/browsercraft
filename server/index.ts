import { createHash, randomInt, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import type { ServerResponse } from 'node:http'
import { join, resolve } from 'node:path'
import { PROTOCOL, ROOM_SIZE, isConnectMessage, readClientMessage, validCode } from '../src/multiplayer/protocol'
import type { AccountInfo, Avatar, Connect, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION } from '../src/world/grid'
import { isIslandAdminCommand } from '../src/world/island-admin'
import { islandBiome } from '../src/world/biomes'
import { isMoonBiome, moonIdentity } from '../src/world/moon/biomes'
import { discoverIslandDimensions } from '../src/world/island-size'
import { linerPortSeed } from '../src/world/expedition-density'
import { linerPortDimensions } from '../src/world/liner-port'
import { islandOutline } from '../src/world/island-outlines'
import type { IslandLocation } from '../src/world/sea-chart'
import type { Mode } from '../src/game/session'
import { islandAdmins } from './admin-access'
import { DesktopHost } from './desktop-host'
import type { GameConnection, GameEndpoint } from './game-connection'
import { IslandNetwork } from './island-network'
import { followSavedIsland } from './island-join'
import { realmTransport } from './realm-transport'
import { Room } from './room'
import { RoomStore } from './room-store'
import { RustSaveDisk } from './rust-save-disk'
import { s3SaveObjects } from './s3-save-objects'
import { serve } from './static'
import { isSoundtrackPath, serveSoundtrack } from './soundtrack'
import { soundtrackObjects } from './soundtrack-objects'
import { WatchYTAccounts, WatchYTUnavailable } from './watchyt'
import type { WatchYTIdentity } from './watchyt'
import { websocketTransport } from './websocket-transport'

const ROOT = resolve('dist')
const SOUNDTRACK = soundtrackObjects(process.env)
const localSoundtrack = process.env.WUERFELWILD_SOUNDTRACK_LOCAL_DIR?.trim()
const MAX_ROOMS = 16
const STEP = .05
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 4180)
const ipcDirectory = process.env.WUERFELWILD_REALM_IPC
const rooms = new Map<string, Room>()
const connections = new Set<GameConnection>()
const activeCharacters = new Set<string>()
const pendingSaves = new Map<string, Room>()
const accessMode = process.env.WUERFELWILD_WATCHYT_ONLY ?? '0'
if (accessMode !== '0' && accessMode !== '1') throw new Error('WUERFELWILD_WATCHYT_ONLY erwartet 0 oder 1.')
const watchytOnly = accessMode === '1'
const watchyt = new WatchYTAccounts(process.env.WATCHYT_URL)
const isAdmin = islandAdmins(process.env)
if (watchytOnly && !watchyt.enabled) throw new Error('Der WatchYT-only-Betrieb benötigt WATCHYT_URL.')
if (!existsSync(resolve(ROOT, 'index.html'))) throw new Error('Erzeuge zuerst den Browserbuild mit npm run build.')
const objects = s3SaveObjects(process.env)
const store = new RoomStore(resolve(process.env.WUERFELWILD_DATA ?? '.multiplayer'), objects,
  ipcDirectory ? new RustSaveDisk(Number(process.env.WUERFELWILD_STORE_FD)) : undefined)
const desktop = process.env.WUERFELWILD_DESKTOP === '1'
await store.open({ deferTerrain: desktop })
const network = new IslandNetwork(store)
const desktopHost = desktop && process.env.WUERFELWILD_DESKTOP_SHARED === '1' && process.connected
  ? new DesktopHost(() => rooms.values(), record => store.writeCheckpoint(record), snapshot => {
    if (process.connected) process.send?.(snapshot, error => { if (error && process.connected) console.error(error) })
  })
  : undefined
if (desktopHost) process.on('message', message => { if (!stopping) desktopHost.handle(message) })

function loadIsland(code: string): Room {
  const running = rooms.get(code)
  if (running) return running
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  const saved = store.read(code)
  if (!saved) throw new Error('Diese Insel ist nicht mehr erreichbar.')
  const room = new Room(saved, store.wasRecovered(code), Boolean(ipcDirectory))
  rooms.set(code, room)
  return room
}

interface NewRoom {
  seed?: string
  island?: string
  location?: IslandLocation
  mode?: Mode
  lunar?: true
}

function createRoom(owner: string, { seed = '', island: name, location, mode = 'collect', lunar }: NewRoom = {}): Room {
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  let code: string
  do {
    code = Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join('')
  } while (rooms.has(code) || store.has(code))
  const site = location ?? { cell: network.root() }
  const worldSeed = seed.trim() || (site.liner ? linerPortSeed(code) : code)
  const moon = lunar ? moonIdentity(worldSeed) : undefined
  const island = network.allocateName(moon?.name ?? name)
  const dimensions = site.liner ? linerPortDimensions : discoverIslandDimensions
  const layout = moon ? { width: 512, depth: 512, shape: 'oval', biome: moon.biome } as const :
    { ...dimensions(worldSeed, GENERATOR_VERSION), shape: islandOutline(worldSeed, GENERATOR_VERSION) }
  const record: RoomRecord = { code, seed: worldSeed, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    ...layout, mode, island, owner, location: site, weatherOverride: null, skyOverride: null, effectOverride: null }
  store.write(record)
  network.add({ code, name: island, mode, count: 0, location: site,
    biome: record.biome ?? islandBiome(record.seed, record.generator) })
  const room = new Room(record, false, Boolean(ipcDirectory))
  rooms.set(code, room)
  return room
}

/** The island a liner sails from has a liner, so later passages may call there too. */
function openLinerPort(room: Room) {
  if (network.isLinerPort(room.code)) return
  network.openLinerPort(room.code)
  room.openLinerPort()
}

function getRoom(message: Connect, owner: string, savedIsland?: string): Room {
  if (message.type === 'join') return loadIsland(message.code)
  if (message.type === 'host') return createRoom(owner, { seed: message.seed, island: message.island, mode: message.mode })
  const destination = savedIsland && network.has(savedIsland) ? savedIsland : network.startCode
  return destination ? loadIsland(destination) : createRoom(owner)
}

function releaseEmptyRoom(room: Room) {
  // Multiple connections may be waiting on the same plan.
  setImmediate(() => {
    if (!room.size && !room.preparing && rooms.get(room.code) === room) rooms.delete(room.code)
  })
}

function listIslands(from?: string, vessel?: string) {
  const count = (code: string) => rooms.get(code)?.size ?? 0
  if (from !== undefined) {
    if (!validCode(from) || !network.has(from)) return
    return vessel === 'rocket' ? network.flights(from, count) : network.chart(from, count, vessel === 'liner')
  }
  return store.list().filter(site => !isMoonBiome(site.biome)).map(island => ({ ...island, count: count(island.code) }))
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
    }).end(`<!doctype html><html lang="de"><meta charset="utf-8"><title>Browsercraft</title><a href="${WATCHYT_LOGIN}" target="_top">Mit WatchYT anmelden</a></html>`)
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
    if (isSoundtrackPath(url.pathname)) return serveSoundtrack(SOUNDTRACK, url.pathname, request, response, localSoundtrack)
    await serve(ROOT, request, response, listIslands, watchytOnly)
  }
  void handle().catch(error => {
    console.error(error)
    if (response.headersSent) response.destroy()
    else response.writeHead(500).end()
  })
})
const endpoint: GameEndpoint<WatchYTIdentity> = {
  async admit(cookie) {
    if (!watchytOnly) return {}
    try {
      const identity = await watchyt.identify(cookie)
      return identity ? { identity } : { status: 401 }
    } catch (error) {
      if (error instanceof WatchYTUnavailable) return { status: 503 }
      throw error
    }
  },
  connect: connectGame,
  stopping: () => stopping,
}
const realm = ipcDirectory ? realmTransport(endpoint) : undefined
const stopWebSockets = realm ? undefined : websocketTransport(http, endpoint)

function connectGame(socket: GameConnection, cookie: string | undefined, verified: WatchYTIdentity | undefined) {
  connections.add(socket)
  const id = randomUUID()
  const joinLimit = setTimeout(() => { if (!room) socket.close(1008, 'Raumwahl fehlt') }, 8000)
  let room: Room | undefined
  let playerName = ''
  let account: string | undefined
  let persistentProfile = false
  let authenticated = false
  let joining = false
  let travelling = false
  let lastExploration = 0
  const send = (message: ServerMessage) => {
    if (!socket.open) return
    const publication = message.type === 'welcome' ? { type: message.type, code: message.code, revision: message.islandRevision ?? 0 } as const :
      message.type === 'state' && room ? { type: message.type, code: room.code, revision: room.revision } as const : undefined
    socket.send(JSON.stringify(message.type === 'welcome' ? { ...message, diagnosticsPing: true } : message), publication)
  }
  socket.onClose(() => {
    clearTimeout(joinLimit)
    connections.delete(socket)
    if (room?.leave(id) && !stopping) {
      desktopHost?.connection(room, playerName, false)
      if ((persistentProfile || room.mode === 'collect' || !room.size) && !persist(room, true) && account) {
        pendingSaves.set(account, room)
      }
    }
    if (account) activeCharacters.delete(account)
  })
  socket.onMessage(async data => {
    if (stopping) return
    const message = readClientMessage(data)
    if (!message) { socket.close(1008, 'Ungültige Eingabe'); return }
    if (message.type === 'ping') {
      if (room) send({ type: 'pong', id: message.id })
      return
    }
    if (message.type === 'appearance') {
      if (!room || !account) return
      try {
        if (persistentProfile) store.rememberProfile(account, { avatar: message.avatar, code: room.code })
        room.setAppearance(id, message.avatar)
        send({ type: 'appearance', avatar: message.avatar })
      } catch (error) {
        console.error('Das Charakterprofil konnte nicht gespeichert werden.', error)
        send({ type: 'appearance-refused', message: 'Die Figur konnte nicht gespeichert werden.' })
      }
      return
    }
    if (room && !isConnectMessage(message) && (message.islandRevision ?? 0) !== room.revision) return
    if (message.type === 'input') {
      room?.input(id, message)
      return
    }
    if (message.type === 'sail' || message.type === 'explore' || message.type === 'launch') {
      const source = room
      if (!source || !account || travelling) return
      travelling = true
      const revision = source.revision
      let target: Room | undefined
      const rocket = message.type === 'launch' ? true : undefined
      const liner = message.type === 'launch' ? undefined : message.liner
      const departure = () => rocket ? source.rocketDeparture(id) : liner ? source.linerDeparture(id) : source.departure(id)
      try {
        departure()
        if (message.type === 'launch') {
          const flight = network.flightTarget(source.code, message.code, {
            available: code => (rooms.get(code)?.size ?? 0) < ROOM_SIZE,
          })
          target = 'code' in flight ? loadIsland(flight.code) : createRoom(account, { location: { cell: flight.orbit }, lunar: true })
          if (target.size >= ROOM_SIZE) throw new Error('Das Flugziel ist gerade voll.')
          if (!source.lunar) {
            source.linkMoon(target.code, record => store.writeCheckpoint(record))
            network.linkMoon(source.code, target.code)
          }
        } else if (message.type === 'sail') {
          if (!network.canSail(source.code, message.code, liner)) throw new Error('Zu dieser Insel führt von hier keine bekannte Route.')
          target = loadIsland(message.code)
        } else {
          const now = Date.now()
          if (now - lastExploration < 8_000) throw new Error('Die letzte Erkundungsfahrt ist noch nicht abgeschlossen.')
          lastExploration = now
          const destination = liner ? network.exploreByLiner(source.code, message.course) :
            network.explore(source.code, message.course, () => randomInt(100))
          target = typeof destination === 'string' ? loadIsland(destination) : createRoom(account, { location: destination })
        }
        if (liner) openLinerPort(source)
        await target.prepareArrival()
        if (stopping || !socket.open) return
        if (source.revision !== revision) throw new Error('Die Ausgangsinsel wurde während der Reise zurückgesetzt.')
        const profile = departure()
        if (!persist(source, true)) throw new Error('Die Ausgangsinsel konnte nicht gespeichert werden.')
        const legacyKey = !authenticated && message.type === 'sail' ? message.legacyKey : undefined
        const welcome = target.join(id, profile, send, account, { dock: rocket ? undefined : true, rocket, liner, rememberPosition: persistentProfile, admin: isAdmin(account),
          progress: characterArrival(target, account, legacyKey), achievementGlobal: store.achievementProgress(account),
          wallet: store.wallet(account), quests: store.quests(account) })
        room = target
        source.leave(id)
        if (!source.size) rooms.delete(source.code)
        if (persistentProfile) rememberCharacter(account, profile.avatar, target.code)
        send(welcome)
        desktopHost?.connection(target, profile.name, true)
      } catch (error) {
        send({ type: 'sail-refused', message: error instanceof Error ? error.message : 'Die Reise war nicht möglich.' })
      } finally {
        travelling = false
        if (target && !target.size) releaseEmptyRoom(target)
      }
      return
    }
    if (isIslandAdminCommand(message)) {
      const target = room
      if (!target) return
      const write = (record: RoomRecord) => {
        store.writeCheckpoint(record)
        if (message.type === 'island-reset') network.setBiome(record.code, message.biome)
      }
      if (message.type === 'island-reset') await target.resetWhenReady(id, message, write, () => !stopping && socket.open && room === target)
      else target.administer(id, message, write)
      if (message.type === 'player-admin') desktopHost?.publish()
      return
    }
    if (!isConnectMessage(message)) {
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
      const identity = watchytOnly ? verified : message.account === 'watchyt' ? await watchyt.identify(cookie) : undefined
      if (stopping || !socket.open) return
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
      authenticated = Boolean(identity)
      persistentProfile = authenticated || desktop
      const savedProfile = persistentProfile ? store.profile(character) : undefined
      const connect = persistentProfile
        ? followSavedIsland(message, code => network.has(code), savedProfile, network.startCode) : message
      const avatar = (message.type === 'enter' || (message.type === 'join' && message.resume)) ? savedProfile?.avatar ?? connect.avatar : connect.avatar
      requested = getRoom(connect, character, savedProfile?.code)
      account = character
      activeCharacters.add(character)
      clearTimeout(joinLimit)
      await requested.prepareArrival()
      if (stopping || !socket.open) return
      const legacyKey = !identity && connect.type === 'join' ? connect.legacyKey : undefined
      playerName = identity?.name ?? connect.name
      const welcome = requested.join(id, { name: playerName, avatar }, send, character, {
        resume: connect.type === 'join' ? connect.resume : undefined,
        islandRevision: connect.type === 'join' ? connect.islandRevision : undefined,
        admin: isAdmin(character, Boolean(identity)),
        rememberPosition: persistentProfile,
        progress: characterArrival(requested, character, legacyKey),
        achievementGlobal: store.achievementProgress(character),
        wallet: store.wallet(character), quests: store.quests(character),
      })
      if (persistentProfile) rememberCharacter(character, avatar, requested.code)
      room = requested
      send(welcome)
      desktopHost?.connection(room, playerName, true)
    } catch (error) {
      send({ type: 'error', message: error instanceof Error ? error.message : 'Der Raum konnte nicht geöffnet werden.',
        retry: error instanceof WatchYTUnavailable ? true : undefined })
      socket.close(1000)
    } finally {
      if (requested && !requested.size) releaseEmptyRoom(requested)
    }
  })
}

function rememberCharacter(account: string, avatar: Avatar, code: string) {
  try { store.rememberProfile(account, { avatar, code }) }
  catch { console.error('Charakterprofil konnte nicht gespeichert werden.') }
}

function persist(room: Room, force: boolean) {
  if (room.preparing && !room.size) return true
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
    store.writeCheckpoint(room.snapshot())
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
  if (ipcDirectory) process.stdin.destroy()
  for (const socket of connections) socket.close(1012, 'Server wird aktualisiert')
  stopWebSockets?.()
  realm?.close()
  http.close()
  if (objects) {
    const deadline = AbortSignal.timeout(6000)
    // A running upload may have taken its snapshot before the final local saves.
    await syncSaves(deadline)
    if (!deadline.aborted) await syncSaves(deadline)
  }
}
if (process.send) process.once('disconnect', stop)
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
const ready = () => {
  if (objects) void syncSaves()
}
if (realm && ipcDirectory) {
  process.stdin.once('end', () => void stop())
  process.stdin.resume()
  realm.listen(join(ipcDirectory, 'game.sock'))
  http.listen(join(ipcDirectory, 'http.sock'), ready)
} else {
  http.listen(port, host, () => {
    process.send?.('ready')
    console.log(`Browsercraft Mehrspieler läuft auf http://${host}:${port}/`)
    ready()
  })
}
