import { createHash, randomInt, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { WebSocket, WebSocketServer } from 'ws'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Connect, ServerMessage } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION } from '../src/world/grid'
import { Room } from './room'
import { RoomStore } from './room-store'
import { serve } from './static'

const ROOT = resolve('dist')
const MAX_CLIENTS = 64
const MAX_ROOMS = 16
const STEP = .05
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 4180)
const rooms = new Map<string, Room>()
if (!existsSync(resolve(ROOT, 'index.html'))) throw new Error('Erzeuge zuerst den Browserbuild mit npm run build.')
const store = new RoomStore(resolve(process.env.WUERFELWILD_DATA ?? '.multiplayer'))

function loadIsland(code: string): Room {
  const running = rooms.get(code)
  if (running) return running
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  const saved = store.read(code)
  if (!saved) throw new Error('Diese Insel ist nicht mehr erreichbar.')
  const room = new Room(saved)
  rooms.set(code, room)
  return room
}

function getRoom(message: Connect): Room {
  if (message.type === 'join') return loadIsland(message.code)
  if (rooms.size >= MAX_ROOMS) throw new Error('Der Server betreibt gerade zu viele Inseln.')
  let code: string
  do {
    code = Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join('')
  } while (rooms.has(code) || store.has(code))
  const record = { code, seed: message.seed.trim() || code, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    mode: message.mode ?? 'free', island: message.island?.trim() }
  store.write(record)
  const room = new Room(record)
  rooms.set(code, room)
  return room
}

function listIslands() {
  return store.list().map(island => ({ ...island, count: rooms.get(island.code)?.size ?? 0 }))
}

const accountKey = (key: string | undefined, room: Room) =>
  room.mode === 'collect' && key ? createHash('sha256').update(key).digest('hex') : undefined

const http = createServer((request, response) => {
  void serve(ROOT, request, response, listIslands).catch(error => {
    console.error(error)
    if (response.headersSent) response.destroy()
    else response.writeHead(500).end()
  })
})
const live = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false })
const awaitingPong = new Set<WebSocket>()

http.on('upgrade', (request, socket, head) => {
  try {
    const origin = new URL(request.headers.origin ?? '')
    if (request.url !== '/live' || origin.host !== request.headers.host || !['http:', 'https:'].includes(origin.protocol) ||
      live.clients.size >= MAX_CLIENTS) {
      socket.destroy()
      return
    }
    live.handleUpgrade(request, socket, head, connection => live.emit('connection', connection))
  } catch {
    socket.destroy()
  }
})

live.on('connection', socket => {
  const id = randomUUID()
  const joinLimit = setTimeout(() => { if (!room) socket.close(1008, 'Raumwahl fehlt') }, 8000)
  let room: Room | undefined
  let second = 0
  let count = 0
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
    if (room?.leave(id) && !room.size) persist(room, true)
  })
  socket.on('message', (data, binary) => {
    const window = Math.floor(Date.now() / 1000)
    if (second !== window) { second = window; count = 0 }
    if (binary || ++count > 55) { socket.close(1008, 'Zu viele oder ungültige Daten'); return }
    const message = readClientMessage(data.toString())
    if (!message) { socket.close(1008, 'Ungültige Eingabe'); return }
    if (message.type === 'input') {
      room?.input(id, message)
      return
    }
    if (message.type === 'sail') {
      const source = room
      if (!source || source.code === message.code) return
      let target: Room | undefined
      try {
        const profile = source.departure(id)
        target = loadIsland(message.code)
        const welcome = target.join(id, profile, send, accountKey(message.key, target), true)
        room = target
        source.leave(id)
        persist(source, true)
        send(welcome)
      } catch (error) {
        if (target && !target.size) rooms.delete(target.code)
        send({ type: 'sail-refused', message: error instanceof Error ? error.message : 'Die Überfahrt war nicht möglich.' })
      }
      return
    }
    if (message.type !== 'host' && message.type !== 'join') {
      room?.command(id, message)
      return
    }
    if (room) return
    try {
      if (message.type === 'host' && message.mode === 'collect' && !message.key) {
        throw new Error('Lade die Seite neu, um einen Survival-Raum zu erstellen.')
      }
      const requested = getRoom(message)
      const welcome = requested.join(id, { name: message.name, avatar: message.avatar }, send, accountKey(message.key, requested))
      room = requested
      clearTimeout(joinLimit)
      send(welcome)
    } catch (error) {
      send({ type: 'error', message: error instanceof Error ? error.message : 'Der Raum konnte nicht geöffnet werden.' })
      socket.close(1000)
    }
  })
})

function persist(room: Room, force: boolean) {
  try {
    if (room.dirty || force || !room.size) {
      store.write(room.snapshot())
      room.dirty = false
    }
    if (!room.size) rooms.delete(room.code)
    else if (!force) room.trim()
  } catch (error) {
    console.error(`Raum ${room.code} konnte nicht gespeichert werden.`, error)
  }
}

const tick = setInterval(() => {
  for (const room of rooms.values()) room.tick(STEP)
}, STEP * 1000)
const autosave = setInterval(() => { for (const room of rooms.values()) persist(room, false) }, 12_000)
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
function stop() {
  if (stopping) return
  stopping = true
  clearInterval(tick)
  clearInterval(autosave)
  clearInterval(heartbeat)
  for (const room of rooms.values()) persist(room, true)
  for (const socket of live.clients) socket.terminate()
  live.close()
  http.close()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
http.listen(port, host, () => console.log(`Würfelwild Mehrspieler läuft auf http://${host}:${port}/`))
