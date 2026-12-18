import { validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { PROTOCOL } from './protocol'
import type { AccountInfo, Command, Connect, Input, Island, Launch, Sail, SeaChart, ServerMessage, TravelDestination } from './protocol'
import type { Pose } from '../game/player'
import type { IslandAdminCommand } from '../world/island-admin'
import { NetworkStats } from './network-stats'

const identities = new Map<string, string>()
const CONNECTION_TIMEOUT = 9_500
const ISLAND_TIMEOUT = 30_000
const IDLE_REFRESH_SECONDS = 1
const legacyAddress = (code: string, name: string) => `wuerfelwild.room-key.${code}.${name}`
const characterAddress = (name: string) => `wuerfelwild.character-key.${name}`

function savedKey(address: string) {
  let saved = identities.get(address)
  try { saved ??= localStorage.getItem(address) ?? undefined } catch { /* The in-memory key still works. */ }
  return saved && /^[a-f0-9]{32}$/.test(saved) ? saved : undefined
}

function identity(name: string) {
  const address = characterAddress(name)
  const key = savedKey(address) ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
  identities.set(address, key)
  try { localStorage.setItem(address, key) } catch { /* Keep the key for this tab. */ }
  return key
}

export async function multiplayerProtocol(): Promise<number | undefined> {
  const abort = new AbortController()
  const timeout = window.setTimeout(() => abort.abort(), 2500)
  try {
    const response = await fetch(new URL('api/online', document.baseURI), { cache: 'no-store', signal: abort.signal })
    if (response.ok) return (await response.json()).protocol
  } catch { /* The lobby remains unavailable until a compatible server responds. */ }
  finally { clearTimeout(timeout) }
}

export async function multiplayerAccount(): Promise<AccountInfo> {
  const abort = new AbortController()
  const timeout = window.setTimeout(() => abort.abort(), 4000)
  try {
    const response = await fetch(new URL('api/account', document.baseURI), {
      cache: 'no-store', signal: abort.signal,
    })
    if (response.ok || response.status === 503) {
      const info = await response.json()
      if (typeof info?.enabled === 'boolean') return info
    }
  } catch { /* A server without WatchYT can still admit guests. */ }
  finally { clearTimeout(timeout) }
  return { enabled: false }
}

/** The sea chart of an island: the rowing routes, or with `liner` the liner ports in reach of the ocean liner. */
export function islands(from: string, signal: AbortSignal, liner = false): Promise<SeaChart> {
  return routes(from, signal, liner ? 'liner' : undefined)
}

export function flights(from: string, signal: AbortSignal): Promise<Island[]> {
  return routes(from, signal, 'rocket')
}

async function routes(from: string, signal: AbortSignal, vessel?: 'liner' | 'rocket') {
  const url = new URL('api/islands', document.baseURI)
  url.searchParams.set('from', from)
  if (vessel) url.searchParams.set('vessel', vessel)
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Die Inselkarte ist gerade nicht erreichbar.')
  return response.json()
}

export type OnlineStatus = 'online' | 'reconnecting' | 'upgrade'

export class OnlineClient {
  private socket?: WebSocket
  private readonly key?: string
  private intentional = false
  private elapsed = .05
  private pending?: Omit<Input, 'type'>
  private lastIdle?: string
  private sinceInput = 0
  private timeout?: number
  private pingTimer?: number
  private network = new NetworkStats()
  private retryTimer?: number
  private retries = 0
  private waiting?: OnlineStatus
  private latestPose?: Pose
  private movementRevision = 0
  private transferring = false
  id = ''
  code = ''
  canAdmin = false
  /** Server-wide admin rights, which also allow granting test Taler. */
  serverAdmin = false
  islandRevision = 0
  private appearance: Avatar
  get avatar() { return this.appearance }
  get characterName() { return this.profile.name }
  get usesAccount() { return this.profile.account === 'watchyt' }
  get networkDiagnostics() { return this.network.summary() }

  constructor(private readonly profile: Connect, private readonly receive: (message: ServerMessage) => void,
    private readonly lost: (message: string) => void, private readonly status: (status: OnlineStatus) => void,
    private readonly autoRetry = false) {
    this.appearance = profile.avatar
    if (!profile.account) this.key = identity(profile.name)
    this.open()
  }

  get connected() {
    return Boolean(this.id && this.socket?.readyState === WebSocket.OPEN)
  }

  get canReload() {
    if (this.profile.account) return true
    try { return localStorage.getItem(characterAddress(this.profile.name)) === this.key }
    catch { return false }
  }

  resumeAt(code: string, pose: Pose): Extract<Connect, { type: 'join' }> {
    return { type: 'join', code, name: this.profile.name, avatar: this.avatar,
      resume: pose, account: this.profile.account, islandRevision: this.islandRevision }
  }

  private open() {
    this.retryTimer = undefined
    const url = new URL('live', document.baseURI)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = this.socket = new WebSocket(url)
    this.network = new NetworkStats()
    this.timeout = window.setTimeout(() => socket.close(), CONNECTION_TIMEOUT)
    socket.addEventListener('open', () => {
      const profile = this.code && this.latestPose ? this.resumeAt(this.code, this.latestPose) : this.profile
      const legacyKey = !profile.account && profile.type === 'join' ? savedKey(legacyAddress(profile.code, profile.name)) : undefined
      this.waitForIsland(socket)
      this.send(socket, { ...profile, key: this.key, legacyKey, protocol: PROTOCOL })
    })
    socket.addEventListener('message', ({ data }) => {
      if (socket !== this.socket || this.intentional) return
      const text = String(data)
      this.network.record('received', text)
      let message: ServerMessage
      try { message = JSON.parse(text) } catch { return }
      if (message.type === 'pong') { this.network.pong(message.id); return }
      if (message.type === 'welcome') {
        clearTimeout(this.timeout)
        this.id = message.id
        if (validAvatar(message.avatar)) this.appearance = message.avatar
        this.code = message.code
        this.canAdmin = message.admin === true
        this.serverAdmin = message.serverAdmin === true
        this.islandRevision = message.islandRevision ?? 0
        this.latestPose = message.pose
        this.movementRevision = 0
        this.pending = undefined
        this.lastIdle = undefined
        this.elapsed = .05
        this.transferring = false
        this.retries = 0
        this.waiting = undefined
        this.status('online')
        if (message.diagnosticsPing && this.pingTimer === undefined) {
          this.ping(socket)
          this.pingTimer = window.setInterval(() => this.ping(socket), 2000)
        }
      }
      if (message.type === 'appearance' && validAvatar(message.avatar)) this.appearance = message.avatar
      if (message.type === 'admin-role') this.canAdmin = message.admin
      if (message.type === 'teleport' || message.type === 'rest' || message.type === 'metro-move' || message.type === 'cableway-move') {
        if (message.type === 'teleport' || message.type === 'rest' || !message.ride) this.latestPose = message.pose
        this.movementRevision = message.movementRevision
        this.pending = undefined
      }
      if (message.type === 'sail-refused') {
        clearTimeout(this.timeout)
        this.transferring = false
      }
      if (message.type === 'error') {
        if (message.upgrade) {
          this.waiting = 'upgrade'
          this.status('upgrade')
          socket.close()
          return
        }
        if (message.retry && this.restoring) {
          socket.close()
          return
        }
        this.close()
      }
      this.receive(message)
    })
    socket.addEventListener('close', () => {
      if (socket !== this.socket) return
      clearTimeout(this.timeout)
      this.stopPing()
      this.socket = undefined
      this.id = ''
      this.transferring = false
      this.pending = undefined
      this.elapsed = .05
      if (this.intentional) return
      if (!this.restoring && this.waiting !== 'upgrade') {
        this.lost('Der Mehrspieler-Server ist nicht erreichbar.')
        return
      }
      if (!this.waiting) {
        this.waiting = 'reconnecting'
        this.status('reconnecting')
      }
      this.retryTimer = window.setTimeout(() => this.open(), Math.min(5000, 300 * 2 ** this.retries++))
    })
  }

  private get restoring() {
    return Boolean(this.code || (this.profile.type === 'join' && (this.profile.resume || (this.autoRetry && this.retries < 4))))
  }

  reconnect() {
    if (this.intentional || this.retryTimer === undefined) return
    clearTimeout(this.retryTimer)
    this.open()
  }

  step(dt: number, input: Omit<Input, 'type'>) {
    this.latestPose = input.pose
    const socket = this.socket
    if (!this.id || socket?.readyState !== WebSocket.OPEN) return
    const same = this.pending && this.pending.item === input.item && this.pending.slot === input.slot &&
      this.pending.target?.every((value, index) => value === input.target?.[index])
    const force = input.place ? input.force : Boolean(same && this.pending?.force)
    const bufferedMine = same && this.pending?.mine && !(this.pending.held && !input.held)
    this.pending = {
      ...input, force, mine: input.mine || Boolean(bufferedMine), place: input.place || Boolean(same && this.pending?.place),
      interact: input.interact || Boolean(same && this.pending?.interact),
    }
    this.elapsed += dt
    this.sinceInput += dt
    if (this.elapsed < .05 || socket.bufferedAmount > 65536) return
    this.elapsed %= .05
    const pending = this.pending
    this.pending = undefined
    // The player mutates pose in place. Compare the exact wire image, including aim and both revisions.
    // Held actions must keep renewing their short server-side timeouts, even without motion.
    const idle = pending.motion === 'Idle' && !pending.mine && !pending.place && !pending.interact && !pending.held && !pending.eat
    const text = JSON.stringify({ type: 'input', ...pending, islandRevision: this.islandRevision, movementRevision: this.movementRevision })
    if (idle && text === this.lastIdle && this.sinceInput < IDLE_REFRESH_SECONDS) return
    this.lastIdle = idle ? text : undefined
    this.sinceInput = 0
    this.sendText(socket, text)
  }

  suspend() {
    this.pending = undefined
    this.elapsed = .05
    this.command({ type: 'stop' })
  }

  command(command: Command | IslandAdminCommand) {
    if (!this.id || this.socket?.readyState !== WebSocket.OPEN) return false
    if (command.type === 'resume') this.lastIdle = undefined
    this.send(this.socket, { ...command, islandRevision: this.islandRevision })
    return true
  }

  changeAppearance(avatar: Avatar) {
    const socket = this.socket
    if (!this.id || this.transferring || socket?.readyState !== WebSocket.OPEN) return false
    this.send(socket, { type: 'appearance', avatar })
    return true
  }

  sail(destination: TravelDestination): boolean {
    const socket = this.socket
    if (!this.id || this.transferring || socket?.readyState !== WebSocket.OPEN) return false
    const request: Sail | Launch = 'rocket' in destination ? { type: 'launch', code: destination.code } : 'code' in destination ? {
      type: 'sail', code: destination.code,
      legacyKey: this.profile.account ? undefined : savedKey(legacyAddress(destination.code, this.profile.name)),
    } : { type: 'explore', course: destination.explore }
    if (request.type !== 'launch' && 'liner' in destination && destination.liner) request.liner = true
    this.transferring = true
    this.waitForIsland(socket)
    this.send(socket, { ...request, islandRevision: this.islandRevision })
    return true
  }

  private waitForIsland(socket: WebSocket) {
    clearTimeout(this.timeout)
    this.timeout = window.setTimeout(() => socket.close(), ISLAND_TIMEOUT)
  }

  private send(socket: WebSocket, message: object) {
    this.sendText(socket, JSON.stringify(message))
  }

  private sendText(socket: WebSocket, text: string) {
    socket.send(text)
    this.network.record('sent', text)
  }

  private ping(socket: WebSocket) {
    if (socket !== this.socket || socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 65536) return
    const id = this.network.probe()
    if (id !== undefined) this.send(socket, { type: 'ping', id })
  }

  private stopPing() {
    clearInterval(this.pingTimer)
    this.pingTimer = undefined
  }

  close() {
    this.intentional = true
    this.stopPing()
    clearTimeout(this.timeout)
    clearTimeout(this.retryTimer)
    this.retryTimer = undefined
    this.socket?.close()
  }
}
