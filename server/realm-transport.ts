import { createServer, type Socket } from 'node:net'
import { MAX_CLIENT_MESSAGE, MAX_PENDING_BYTES } from './game-connection'
import type { GameConnection, GameEndpoint } from './game-connection'

const HELLO = 1
const TEXT = 2
const CLOSE = 3
const READY = 4
const DENIED = 5
const WELCOME = 6
const STATE = 7
const ROOM_PREFIX = 15
const MAX_COOKIE = 16 * 1024
const MAX_REPLY = 16 * 1024 * 1024
const EMPTY = Buffer.alloc(0)

function writeFrame(socket: Socket, type: number, data: Buffer = EMPTY, room?: { code: string; revision: number }) {
  const header = Buffer.allocUnsafe(5 + (room ? ROOM_PREFIX : 0))
  header.writeUInt32BE(data.length + header.length - 4)
  header[4] = type
  if (room) {
    header.write(room.code, 5, 7, 'ascii')
    header.writeBigUInt64BE(BigInt(room.revision), 12)
  }
  socket.cork()
  socket.write(header)
  if (data.length) socket.write(data)
  socket.uncork()
}

function connectionFor(socket: Socket): GameConnection & { message(text: string): void } {
  let onMessage: ((text: string) => void) | undefined
  return {
    get open() { return socket.writable && !socket.destroyed },
    send(text, publication) {
      const overhead = publication ? ROOM_PREFIX + 1 : 1
      if (socket.writableLength > MAX_PENDING_BYTES || Buffer.byteLength(text) + overhead > MAX_REPLY) socket.destroy()
      else writeFrame(socket, publication?.type === 'welcome' ? WELCOME : publication ? STATE : TEXT, Buffer.from(text), publication)
    },
    close(code, reason = '') {
      if (!this.open) return
      const payload = Buffer.allocUnsafe(2 + Buffer.byteLength(reason))
      payload.writeUInt16BE(code)
      payload.write(reason, 2)
      writeFrame(socket, CLOSE, payload)
      socket.end()
    },
    onMessage(handler) { onMessage = handler },
    onClose(handler) { socket.once('close', handler) },
    message(text) { onMessage?.(text) },
  }
}

/** One private, length-prefixed stream carries a browser session from Rust. */
export function realmTransport<Identity>(endpoint: GameEndpoint<Identity>) {
  return createServer(socket => {
    const connection = connectionFor(socket)
    let pending = EMPTY
    let state: 'hello' | 'checking' | 'ready' = 'hello'
    socket.on('error', () => socket.destroy())
    socket.setTimeout(5_000, () => socket.destroy())

    const admit = async (cookie: string | undefined) => {
      const result = await endpoint.admit(cookie)
      if (!connection.open) return
      if ('status' in result || endpoint.stopping()) {
        const status = Buffer.allocUnsafe(2)
        status.writeUInt16BE('status' in result ? result.status : 503)
        writeFrame(socket, DENIED, status)
        socket.end()
        return
      }
      socket.setTimeout(0)
      state = 'ready'
      endpoint.connect(connection, cookie, result.identity)
      writeFrame(socket, READY)
    }

    socket.on('data', bytes => {
      pending = pending.length ? Buffer.concat([pending, bytes]) : bytes
      while (pending.length >= 4 && connection.open) {
        const length = pending.readUInt32BE()
        const maximum = state === 'hello' ? MAX_COOKIE : MAX_CLIENT_MESSAGE
        if (!length || length > maximum + 1) return socket.destroy()
        if (pending.length < length + 4) return
        const type = pending[4]
        const payload = pending.subarray(5, length + 4)
        pending = pending.length === length + 4 ? EMPTY : pending.subarray(length + 4)
        if (state === 'hello' && type === HELLO) {
          state = 'checking'
          void admit(payload.toString('utf8') || undefined).catch(() => socket.destroy())
        } else if (state === 'ready' && type === TEXT) connection.message(payload.toString('utf8'))
        else return socket.destroy()
      }
    })
  })
}
