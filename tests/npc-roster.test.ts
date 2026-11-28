import { expect, test } from 'vitest'
import { aimNpc } from '../src/game/npcs/npc-aim'
import { NpcRoster } from '../src/game/npcs/npc-roster'
import type { NpcCard } from '../src/game/npcs/npc-wire'
import { npcPose } from '../src/game/npcs/npc-wire'
import type { Vec3 } from '../src/world/grid'

const card = (id: number): NpcCard => ({ id, name: `N${id}`, role: 'villager', avatar: 'ww5-00' as NpcCard['avatar'] })

test('the roster follows enter, pose and leave updates and ignores poses of unknown NPCs', () => {
  const roster = new NpcRoster()
  roster.apply({ enter: [card(1), card(2)], poses: [npcPose(1, [1, 2, 3], .5, 'Walk'), npcPose(2, [4, 5, 6], 0, 'Idle')] })
  roster.apply({ poses: [npcPose(1, [1.5, 2, 3], .5, 'Walk'), npcPose(9, [0, 0, 0], 0, 'Idle')] })
  expect(roster.figures.map(({ id, pose, motion }) => [id, pose.position, motion])).toEqual([[1, [1.5, 2, 3], 'Walk'], [2, [4, 5, 6], 'Idle']])
  expect(roster.figures[0]).toMatchObject({ name: 'N1', role: 'villager', strike: 0, pose: { yaw: .5, pitch: 0 } })
  roster.apply({ leave: [1] })
  expect(roster.figures.map(({ id }) => id)).toEqual([2])
  roster.clear()
  expect(roster.figures).toEqual([])
})

test('the figure list only changes identity when an update arrives', () => {
  const roster = new NpcRoster()
  roster.apply({ enter: [card(1)], poses: [npcPose(1, [1, 2, 3], 0, 'Idle')] })
  const before = roster.figures
  expect(roster.figures).toBe(before)
  roster.apply({ poses: [npcPose(1, [2, 2, 3], 0, 'Idle')] })
  expect(roster.figures).not.toBe(before)
})

test('aiming picks the nearest NPC on the line of sight within reach and in front of the aimed block', () => {
  const eye: Vec3 = [0, 11.62, 0]
  const ahead: Vec3 = [0, 0, -1]
  const at = (id: number, position: Vec3) => ({ id, pose: { position } })
  const figures = [at(1, [0, 10, -3]), at(2, [0, 10, -2]), at(3, [2, 10, -2])]
  expect(aimNpc(eye, ahead, figures, 6)).toBe(2)
  expect(aimNpc(eye, ahead, figures, 1.5)).toBeUndefined()
  expect(aimNpc(eye, ahead, [figures[0]], 6, 2.5)).toBeUndefined()
  expect(aimNpc(eye, [0, 1, 0], figures, 6)).toBeUndefined()
  expect(aimNpc(eye, ahead, [at(4, [0, 10, -6])], 6)).toBeUndefined()
})

test('a working NPC reaches the client with its chore, a walking one without', () => {
  const roster = new NpcRoster()
  roster.apply({ enter: [card(1), card(2)], poses: [npcPose(1, [0, 0, 0], 0, 'Idle', 'hammer'), npcPose(2, [1, 0, 0], 0, 'Walk', 'hammer')] })
  expect(roster.figures.map(({ motion, chore }) => [motion, chore])).toEqual([['Idle', 'hammer'], ['Walk', undefined]])
  expect(npcPose(3, [0, 0, 0], 0, 'Idle')[5]).toBe(0)
})
