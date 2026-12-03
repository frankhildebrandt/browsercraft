import { validCode } from '../src/multiplayer/protocol'
import type { RoomRecord } from '../src/multiplayer/protocol'
import type { Room } from './room'

type ConnectionEvent = { time: number; message: string }
type ConnectedPlayer = ReturnType<Room['connectedPlayers']>[number] & { code: string; island: string }
type HostSnapshot = { type: 'host-console'; players: ConnectedPlayer[]; events: ConnectionEvent[] }

/** Publish LAN activity and accept island role changes over the private desktop process channel. */
export class DesktopHost {
  private readonly events: ConnectionEvent[] = []

  constructor(
    private readonly rooms: () => Iterable<Room>,
    private readonly write: (record: RoomRecord) => void,
    private readonly send: (snapshot: HostSnapshot) => void,
  ) {}

  publish() {
    const players = Array.from(this.rooms()).flatMap(room =>
      room.connectedPlayers().map(player => ({ ...player, code: room.code, island: room.name })))
    this.send({ type: 'host-console', players, events: this.events.slice() })
  }

  connection(room: Room, name: string, joined: boolean) {
    this.log(`${name} hat ${room.name} ${joined ? 'betreten' : 'verlassen'}.`)
  }

  handle(message: unknown) {
    if (!message || typeof message !== 'object' || !('type' in message) || message.type !== 'player-admin' ||
      !('code' in message) || typeof message.code !== 'string' || !validCode(message.code) ||
      !('player' in message) || typeof message.player !== 'string' ||
      !('enabled' in message) || typeof message.enabled !== 'boolean') return

    const room = Array.from(this.rooms()).find(room => room.code === message.code)
    const player = room?.connectedPlayers().find(player => player.id === message.player)
    if (!room || !player) return this.log('Dieser Spieler ist nicht mehr auf der ausgewählten Insel.')
    try {
      const error = room.setPlayerAdmin(player.id, message.enabled, this.write)
      this.log(error ?? (message.enabled ? `${player.name} hat jetzt Adminrechte auf ${room.name}.` :
        `Die Adminrechte von ${player.name} auf ${room.name} wurden entzogen.`))
    } catch (error) {
      console.error(`Inselverwaltung für ${room.code} konnte nicht gespeichert werden.`, error)
      this.log('Die Änderung konnte nicht gespeichert werden.')
    }
  }

  private log(message: string) {
    this.events.unshift({ time: Date.now(), message })
    if (this.events.length > 100) this.events.pop()
    this.publish()
  }
}
