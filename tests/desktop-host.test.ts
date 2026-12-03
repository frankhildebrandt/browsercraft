import { expect, test } from 'vitest'
import { DesktopHost } from '../server/desktop-host'
import { Room } from '../server/room'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION } from '../src/world/grid'

test('the LAN host can manage connected players without joining the island', () => {
  let saved: RoomRecord = {
    code: 'A234567', seed: 'LAN', generator: GENERATOR_VERSION, owner: '1'.repeat(64), time: 78, deltas: [], fires: [],
  }
  const room = new Room(saved)
  const snapshots: unknown[] = []
  const messages: ServerMessage[] = []
  const player = { name: 'Mira', avatar: 'mira' } as const
  const account = '2'.repeat(64)
  const host = new DesktopHost(() => [room], record => { saved = record }, snapshot => snapshots.push(snapshot))

  room.join('visitor', player, message => messages.push(message), account)
  host.connection(room, player.name, true)
  host.handle({ type: 'player-admin', code: 'A234567', player: 'visitor', enabled: true })

  expect(messages.at(-1)).toEqual({ type: 'admin-role', admin: true })
  expect(snapshots.at(-1)).toMatchObject({
    players: [{ id: 'visitor', name: 'Mira', code: 'A234567', adminRole: 'delegated' }],
    events: [expect.objectContaining({ kind: 'role', message: expect.stringContaining('Adminrechte') }),
      expect.objectContaining({ kind: 'joined', message: expect.stringContaining('betreten') })],
  })
  room.leave('visitor')
  host.connection(room, player.name, false)
  expect(snapshots.at(-1)).toMatchObject({ players: [], events: [{ kind: 'left' }, {}, {}] })
  host.handle({ type: 'player-admin', code: 'A234567', player: 'visitor', enabled: false })
  expect(snapshots.at(-1)).toMatchObject({ events: [{ kind: 'error' }, {}, {}, {}] })
  expect(saved.administrators).toEqual([account])

  const restored = new Room(saved)
  expect(restored.join('new-connection', player, () => {}, account).admin).toBe(true)
})
