import { expect, test } from 'vitest'
import { NPC_LEAVE_RANGE, NPC_VIEW_RANGE, NpcAudience } from '../server/npc-audience'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import { npcPose } from '../src/game/npcs/npc-wire'

const card: NpcCard = { id: 2, name: 'Greta', role: 'harbormaster', avatar: 'ww5-00' as NpcCard['avatar'] }
const at = (x: number, yaw = 0, walking = false): NpcPose => npcPose(2, [x, 33, 0], yaw, walking ? 'Walk' : 'Idle')

test('a player is introduced to an NPC once and then only receives changed poses', () => {
  const audience = new NpcAudience()
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(3) }])).toEqual({ type: 'npcs', enter: [card], poses: [at(3)] })
  expect(audience.sees('a', 2)).toBe(true)
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(3) }])).toBeUndefined()
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(3.004) }])).toBeUndefined()
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(3.2, 0, true) }])).toEqual({ type: 'npcs', poses: [at(3.2, 0, true)] })
})

test('NPCs beyond the view range stay unknown and leave the view with some slack', () => {
  const audience = new NpcAudience()
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(NPC_VIEW_RANGE + 1) }])).toBeUndefined()
  audience.update('a', [0, 33, 0], [{ card, pose: at(NPC_VIEW_RANGE - 1) }])
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(NPC_LEAVE_RANGE - 1) }])).toEqual({ type: 'npcs', poses: [at(NPC_LEAVE_RANGE - 1)] })
  expect(audience.update('a', [0, 33, 0], [{ card, pose: at(NPC_LEAVE_RANGE + 1) }])).toEqual({ type: 'npcs', leave: [2] })
  expect(audience.sees('a', 2)).toBe(false)
})

test('an NPC that disappears leaves every view, and players are tracked separately', () => {
  const audience = new NpcAudience()
  audience.update('a', [0, 33, 0], [{ card, pose: at(1) }])
  expect(audience.update('b', [0, 33, 0], [])).toBeUndefined()
  expect(audience.update('a', [0, 33, 0], [])).toEqual({ type: 'npcs', leave: [2] })
})
