import { PROTOCOL } from './protocol'
import type { Command, Connect, Input, Island, ServerMessage } from './protocol'

const identities = new Map<string, string>()
const storageKey = (code: string, name: string) => `wuerfelwild.room-key.${code}.${name}`

function identity(profile: Connect) {
  if (profile.type === 'join') {
    const address = storageKey(profile.code, profile.name)
    let saved = identities.get(address)
    try { saved ??= localStorage.getItem(address) ?? undefined } catch { /* The in-memory key still works. */ }
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return saved
  }
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function multiplayerAvailable() {
  try {
    const response = await fetch(new URL('api/online', document.baseURI))
    return response.ok && (await response.json()).protocol === PROTOCOL
  } catch {
    return false
  }
}

export async function islands(signal: AbortSignal): Promise<Island[]> {
  const response = await fetch(new URL('api/islands', document.baseURI), { signal })
  if (!response.ok) throw new Error('Die Inselkarte ist gerade nicht erreichbar.')
  return response.json()
}

export class OnlineClient {
  private readonly socket: WebSocket
  private intentional = false
  private elapsed = .05
  private pending?: Omit<Input, 'type'>
  private timeout: number
  private transfer?: { code: string; key: string }
  id = ''
  code = ''
  readonly avatar: Connect['avatar']

  constructor(private readonly profile: Connect, receive: (message: ServerMessage) => void,
    private readonly lost: (message: string) => void) {
    this.avatar = profile.avatar
    const url = new URL('live', document.baseURI)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    this.socket = new WebSocket(url)
    const key = identity(profile)
    this.timeout = window.setTimeout(() => {
      this.close()
      lost('Der Mehrspieler-Server antwortet nicht.')
    }, 9500)
    this.socket.addEventListener('open', () => this.socket.send(JSON.stringify({ ...profile, key })))
    this.socket.addEventListener('message', ({ data }) => {
      let message: ServerMessage
      try { message = JSON.parse(String(data)) } catch { return }
      if (message.type === 'welcome') {
        clearTimeout(this.timeout)
        this.id = message.id
        this.code = message.code
        if (message.mode === 'collect') {
          const address = storageKey(message.code, profile.name)
          const islandKey = this.transfer?.code === message.code ? this.transfer.key : key
          identities.set(address, islandKey)
          try { localStorage.setItem(address, islandKey) } catch { /* Keep the key for this tab. */ }
        }
        this.transfer = undefined
      }
      if (message.type === 'sail-refused') {
        clearTimeout(this.timeout)
        this.transfer = undefined
      }
      if (message.type === 'error') this.close()
      receive(message)
    })
    this.socket.addEventListener('close', () => {
      clearTimeout(this.timeout)
      if (!this.intentional) lost(this.id ? 'Die Verbindung zum Raum wurde getrennt.' : 'Der Mehrspieler-Server ist nicht erreichbar.')
    })
  }

  step(dt: number, input: Omit<Input, 'type'>) {
    if (!this.id || this.socket.readyState !== WebSocket.OPEN) return
    const same = this.pending && this.pending.item === input.item && this.pending.slot === input.slot &&
      this.pending.target?.every((value, index) => value === input.target?.[index])
    const force = input.place ? input.force : Boolean(same && this.pending?.force)
    const bufferedMine = same && this.pending?.mine && !(this.pending.held && !input.held)
    this.pending = {
      ...input, force, mine: input.mine || Boolean(bufferedMine), place: input.place || Boolean(same && this.pending?.place),
    }
    this.elapsed += dt
    if (this.elapsed < .05 || this.socket.bufferedAmount > 65536) return
    this.elapsed %= .05
    this.socket.send(JSON.stringify({ type: 'input', ...this.pending }))
    this.pending = undefined
  }

  suspend() {
    this.pending = undefined
    this.elapsed = .05
    this.command({ type: 'stop' })
  }

  command(command: Command) {
    if (this.id && this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(command))
  }

  sail(code: string): boolean {
    if (!this.id || this.transfer || this.socket.readyState !== WebSocket.OPEN) return false
    const key = identity({ type: 'join', code, name: this.profile.name, avatar: this.avatar })
    this.transfer = { code, key }
    this.socket.send(JSON.stringify({ type: 'sail', code, key }))
    this.timeout = window.setTimeout(() => {
      this.close()
      this.lost('Die Verbindung zur Zielinsel hat zu lange gedauert.')
    }, 9500)
    return true
  }

  close() {
    this.intentional = true
    clearTimeout(this.timeout)
    this.socket.close()
  }
}
