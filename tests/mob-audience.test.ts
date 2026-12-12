import { expect, test } from 'vitest'
import { MOB_LEAVE_RANGE, MOB_VIEW_RANGE, MobAudience, type PresentMob } from '../server/mob-audience'
import { MOB_MOTION, mobPose } from '../src/game/combat/combat-wire'
import type { Vec3 } from '../src/world/grid'

const player: Vec3 = [0, 30, 0]
const slime = (id: number, x: number, health = 1): PresentMob => ({
  card: { id, kind: 'dew-slime', level: 1 },
  pose: mobPose(id, [x, 30, 0], 0, MOB_MOTION.idle, health),
})

test('a mob can leave as another enters, while a stationary mob changes health', () => {
  const audience = new MobAudience()
  const first = slime(1, MOB_VIEW_RANGE), second = slime(2, 0), third = slime(3, 1)
  const crowd = [first, second, slime(3, MOB_VIEW_RANGE + .01)]
  for (const id of ['a', 'b']) {
    expect(audience.update(id, player, crowd)).toStrictEqual({
      type: 'mobs', enter: [first.card, second.card], poses: [first.pose, second.pose],
    })
  }
  const hurt = slime(2, 0, .6)
  expect(audience.update('a', player, [hurt, third])).toStrictEqual({
    type: 'mobs', enter: [third.card], poses: [hurt.pose, third.pose], leave: [1],
  })
  expect(audience.update('a', player, [hurt, third])).toBeUndefined()
  expect(audience.update('b', player, [slime(1, MOB_LEAVE_RANGE), second])).toStrictEqual({
    type: 'mobs', poses: [slime(1, MOB_LEAVE_RANGE).pose],
  })
  expect(audience.update('b', player, [slime(1, MOB_LEAVE_RANGE + .01)])).toStrictEqual({ type: 'mobs', leave: [1, 2] })
  audience.forget('a')
  expect(audience.update('a', player, [third])?.enter).toEqual([third.card])
})
