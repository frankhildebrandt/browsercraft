import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { stackTags } from '../src/render/mobs/tag-stack'
import type { TagBox } from '../src/render/mobs/tag-stack'

const eye = new Vector3(0, 2, 0)
const tag = (x: number, z: number, chosen = false): TagBox => ({ place: new Vector3(x, 2, z), width: 1.2, above: .3, below: .1, chosen })

test('tags that stand apart keep their places', () => {
  expect(stackTags([tag(-3, -8), tag(0, -8), tag(3, -8)], eye)).toEqual([0, 0, 0])
  // Behind the eye is not in front of it.
  expect(stackTags([tag(0, -8), tag(0, 8)], eye)).toEqual([0, 0])
})

test('of a pack in one line every tag stays readable, the closest at the bottom', () => {
  const [near, middle, far] = stackTags([tag(0, -6), tag(.2, -6.5), tag(-.2, -7)], eye)
  expect(near).toBe(0)
  expect(middle / 6.5).toBeGreaterThan(.4 / 6.5)
  expect(far / 7).toBeGreaterThan(middle / 6.5)
})

test('the chosen tag keeps its place even behind another', () => {
  const [near, chosen] = stackTags([tag(0, -6), tag(0, -7, true)], eye)
  expect(chosen).toBe(0)
  expect(near).toBeGreaterThan(0)
})

test('in a crowd no tag drifts far from its mob', () => {
  const lifts = stackTags(Array.from({ length: 24 }, (_, index) => tag(0, -8 - index * .1)), eye)
  expect(Math.max(...lifts)).toBeLessThanOrEqual(2.4)
})
