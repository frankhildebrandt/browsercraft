import { expect, test } from 'vitest'
import { LIGHT_FADE_SECONDS, LightSlots, litRank } from '../src/render/light-slots'

const lamp = (key: string) => ({ key })
const keys = (slots: LightSlots<{ key: string }>, count: number) =>
  Array.from({ length: count }, (_, index) => slots.at(index)?.source.key ?? '-')

test('a lamp joining the budget fades in and the lamp it replaces fades out in place', () => {
  const slots = new LightSlots<{ key: string }>(4)
  slots.assign([lamp('a'), lamp('b')], 2, true)
  expect(keys(slots, 2)).toEqual(['a', 'b'])
  expect(slots.at(0)!.weight).toBe(1)
  slots.assign([lamp('a'), lamp('c')], 3, false)
  expect(keys(slots, 3)).toEqual(['a', 'b', 'c'])
  expect(slots.at(2)!.weight).toBe(0)
  slots.fade(LIGHT_FADE_SECONDS / 2)
  expect(slots.at(1)!.weight).toBeCloseTo(.5)
  expect(slots.at(2)!.weight).toBeCloseTo(.5)
  slots.fade(LIGHT_FADE_SECONDS)
  expect(keys(slots, 3)).toEqual(['a', '-', 'c'])
  expect(slots.weights[2]).toBe(1)
})

test('without a free slot the faintest fading lamp makes room', () => {
  const slots = new LightSlots<{ key: string }>(2)
  slots.assign([lamp('a'), lamp('b')], 2, true)
  slots.assign([lamp('a'), lamp('c')], 2, false)
  expect(keys(slots, 2)).toEqual(['a', 'c'])
  expect(slots.at(1)!.weight).toBe(0)
})

test('a lit lamp ranks closer, so two nearly equal lamps do not swap back and forth', () => {
  const slots = new LightSlots<{ key: string }>(1)
  slots.assign([lamp('a')], 1, true)
  expect(litRank(slots, 'a', 100)).toBeLessThan(litRank(slots, 'b', 90))
  expect(litRank(slots, 'a', 100)).toBeGreaterThan(litRank(slots, 'b', 40))
})
