import { expect, test, vi } from 'vitest'
import { OnlineClient } from '../src/multiplayer/client'

class Socket extends EventTarget {
  static latest: Socket
  static OPEN = 1
  readyState = 0
  send = vi.fn()
  close = vi.fn()

  constructor() {
    super()
    Socket.latest = this
  }

  open() {
    this.readyState = Socket.OPEN
    this.dispatchEvent(new Event('open'))
  }

  welcome() {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ type: 'welcome', id: 'player',
      code: 'A234567', pose: { position: [0, 32, 0], yaw: 0, pitch: 0 } }) }))
  }
}

test('an open socket allows a cold island to generate before timing out', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { baseURI: 'http://localhost/' })
  vi.stubGlobal('WebSocket', Socket)
  try {
    const host = () => new OnlineClient({ type: 'host', seed: 'alpen:Graubünden', name: 'Mira', avatar: 'mira',
      account: 'watchyt' }, () => {}, () => {}, () => {})
    host()
    vi.advanceTimersByTime(9_500)
    expect(Socket.latest.close).toHaveBeenCalledOnce()

    const client = host()
    const socket = Socket.latest
    socket.open()
    vi.advanceTimersByTime(11_000)
    expect(socket.close).not.toHaveBeenCalled()
    socket.welcome()
    expect(client.connected).toBe(true)
    expect(client.sail({ explore: 0 })).toBe(true)
    vi.advanceTimersByTime(11_000)
    expect(socket.close).not.toHaveBeenCalled()
    vi.advanceTimersByTime(19_000)
    expect(socket.close).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
