import { expect, test, vi } from 'vitest'
import { OnlineClient } from '../src/multiplayer/client'
import { PROTOCOL, readClientMessage, type Input } from '../src/multiplayer/protocol'
import { utf8Length } from '../src/multiplayer/network-stats'

class Socket extends EventTarget {
  static latest: Socket
  static OPEN = 1
  readyState = 0
  bufferedAmount = 0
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

  welcome(diagnosticsPing?: true) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ type: 'welcome', id: 'player',
      code: 'A234567', pose: { position: [0, 32, 0], yaw: 0, pitch: 0 }, diagnosticsPing }) }))
  }
}

function connectedClient() {
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { baseURI: 'http://localhost/' })
  vi.stubGlobal('WebSocket', Socket)
  const client = new OnlineClient({ type: 'enter', name: 'Mira', avatar: 'mira', account: 'watchyt' }, () => {}, () => {}, () => {})
  const socket = Socket.latest
  socket.open()
  socket.welcome()
  socket.send.mockClear()
  const idle: Omit<Input, 'type'> = { pose: { position: [0, 32, 0], yaw: 0, pitch: 0 }, item: 0, slot: 0,
    motion: 'Idle', target: null, mine: false, place: false, force: false, held: false, eat: false }
  return { client, socket, idle }
}

test('unchanged idle input refreshes once a second, but aim, gear, resume and a fresh welcome go through', () => {
  const { client, socket, idle } = connectedClient()
  try {
    for (let tick = 0; tick < 200; tick++) client.step(.05, idle)
    expect(socket.send).toHaveBeenCalledTimes(10)
    idle.pose.yaw = .2
    client.step(.05, idle)
    idle.pose.position[0] = .25
    client.step(.05, idle)
    idle.target = [1, 32, 1]
    client.step(.05, idle)
    idle.slot = 1
    client.step(.05, idle)
    expect(socket.send).toHaveBeenCalledTimes(14)
    expect(readClientMessage(socket.send.mock.lastCall![0])).toMatchObject(idle)
    client.suspend()
    client.command({ type: 'resume' })
    client.step(.05, idle)
    expect(socket.send).toHaveBeenCalledTimes(17)
    socket.welcome()
    client.step(.05, idle)
    expect(socket.send).toHaveBeenCalledTimes(18)
  } finally {
    client.close()
    vi.unstubAllGlobals()
  }
})

test('movement, held actions, buffered placements and releases keep their normal input cadence', () => {
  const { client, socket, idle } = connectedClient()
  try {
    client.step(.05, idle)
    for (const change of [{ motion: 'Walk' as const }, { mine: true, held: true }, { eat: true }, { place: true, interact: true }]) {
      for (let tick = 0; tick < 10; tick++) client.step(.05, { ...idle, ...change })
      client.step(.05, idle)
    }
    expect(socket.send).toHaveBeenCalledTimes(45)
    socket.bufferedAmount = 65537
    client.step(.05, { ...idle, target: [1, 32, 1], place: true, force: true })
    expect(socket.send).toHaveBeenCalledTimes(45)
    socket.bufferedAmount = 0
    client.step(.05, { ...idle, target: [1, 32, 1] })
    expect(readClientMessage(socket.send.mock.lastCall![0])).toMatchObject({ place: true, force: true, target: [1, 32, 1] })
  } finally {
    client.close()
    vi.unstubAllGlobals()
  }
})

test('an open socket allows a cold island to generate before timing out', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { baseURI: 'http://localhost/' })
  vi.stubGlobal('WebSocket', Socket)
  try {
    const enter = () => new OnlineClient({ type: 'enter', name: 'Mira', avatar: 'mira',
      account: 'watchyt' }, () => {}, () => {}, () => {})
    enter()
    vi.advanceTimersByTime(9_500)
    expect(Socket.latest.close).toHaveBeenCalledOnce()

    const client = enter()
    const socket = Socket.latest
    socket.open()
    expect(readClientMessage(socket.send.mock.calls[0][0])).toEqual({
      type: 'enter', name: 'Mira', avatar: 'mira', account: 'watchyt', protocol: PROTOCOL,
    })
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

test('network diagnostics probe supported game sockets and stop probing when closed', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { baseURI: 'http://localhost/' })
  vi.stubGlobal('WebSocket', Socket)
  try {
    const receive = vi.fn()
    const client = new OnlineClient({ type: 'enter', name: 'Mira', avatar: 'mira', account: 'watchyt' }, receive, () => {}, () => {})
    const socket = Socket.latest
    socket.open()
    socket.welcome(true)
    expect(readClientMessage(socket.send.mock.lastCall![0])).toEqual({ type: 'ping', id: 1 })
    socket.dispatchEvent(new MessageEvent('message', { data: '{"type":"pong","id":1}' }))
    expect(receive).toHaveBeenCalledOnce()
    expect(client.networkDiagnostics).toMatch(/Ping \d+ ms · ↑ .* · ↓ /)
    vi.advanceTimersByTime(2000)
    expect(readClientMessage(socket.send.mock.lastCall![0])).toEqual({ type: 'ping', id: 2 })
    client.close()
    vi.advanceTimersByTime(8000)
    expect(socket.send).toHaveBeenCalledTimes(3)
    const name = 'Browsercraft 🏔️ 站'
    expect(utf8Length(name)).toBe(new TextEncoder().encode(name).length)
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

test('a flight locks out duplicate launches until the server accepts or refuses the transfer', () => {
  const { client, socket } = connectedClient()
  try {
    expect(client.sail({ rocket: true })).toBe(true)
    expect(readClientMessage(socket.send.mock.lastCall![0])).toMatchObject({ type: 'launch' })
    expect(client.sail({ rocket: true })).toBe(false)
    socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ type: 'sail-refused', message: 'Belegt' }) }))
    expect(client.sail({ rocket: true, code: 'M234567', name: 'Lumion' })).toBe(true)
    expect(readClientMessage(socket.send.mock.lastCall![0])).toMatchObject({ type: 'launch', code: 'M234567' })
  } finally {
    client.close()
    vi.unstubAllGlobals()
  }
})
