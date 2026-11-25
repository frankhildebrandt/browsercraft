import type { Server } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import { MAX_CLIENT_MESSAGE, MAX_CLIENTS, MAX_PENDING_BYTES } from './game-connection'
import type { GameEndpoint } from './game-connection'

export function websocketTransport<Identity>(http: Server, endpoint: GameEndpoint<Identity>) {
  const live = new WebSocketServer({ noServer: true, maxPayload: MAX_CLIENT_MESSAGE, perMessageDeflate: false })
  const awaitingPong = new Set<WebSocket>()
  let admissions = 0

  http.on('upgrade', async (request, socket, head) => {
    socket.on('error', () => socket.destroy())
    try {
      const origin = new URL(request.headers.origin ?? '')
      const path = new URL(request.url ?? '/', 'http://localhost').pathname
      if (endpoint.stopping() || path !== '/live' || origin.host !== request.headers.host ||
        !['http:', 'https:'].includes(origin.protocol) || live.clients.size + admissions >= MAX_CLIENTS) {
        socket.destroy()
        return
      }
      admissions++
      try {
        const admission = await endpoint.admit(request.headers.cookie)
        if (socket.destroyed || endpoint.stopping()) return socket.destroy()
        if ('status' in admission) {
          const status = admission.status === 401 ? '401 Unauthorized' : '503 Service Unavailable'
          socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
          return
        }
        live.handleUpgrade(request, socket, head, ws => {
          let second = 0
          let count = 0
          ws.on('pong', () => awaitingPong.delete(ws))
          ws.on('close', () => awaitingPong.delete(ws))
          ws.on('error', () => ws.terminate())
          endpoint.connect({
            get open() { return ws.readyState === WebSocket.OPEN },
            send(text) {
              if (ws.bufferedAmount > MAX_PENDING_BYTES) ws.terminate()
              else ws.send(text)
            },
            close: (code, reason) => ws.close(code, reason),
            onClose: handler => { ws.once('close', handler) },
            onMessage: handler => {
              ws.on('message', (data, binary) => {
                const window = Math.floor(Date.now() / 1000)
                if (second !== window) { second = window; count = 0 }
                if (binary || ++count > 55) ws.close(1008, 'Zu viele oder ungültige Daten')
                else handler(data.toString())
              })
            },
          }, request.headers.cookie, admission.identity)
        })
      } finally { admissions-- }
    } catch { socket.destroy() }
  })

  const heartbeat = setInterval(() => {
    for (const socket of live.clients) {
      if (awaitingPong.has(socket)) socket.terminate()
      else if (socket.readyState === WebSocket.OPEN) {
        awaitingPong.add(socket)
        socket.ping()
      }
    }
  }, 25_000)
  return () => {
    clearInterval(heartbeat)
    live.close()
    setTimeout(() => { for (const socket of live.clients) socket.terminate() }, 1200).unref()
  }
}
