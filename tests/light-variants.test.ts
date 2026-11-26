import { expect, test } from 'vitest'
import { LightVariants } from '../src/render/light-variants'

/** A warm-up stub whose compilations finish only when the test resolves them. */
function compiler() {
  const started: number[] = []
  const finish: (() => void)[] = []
  const warm = (slots: number) => {
    started.push(slots)
    return new Promise<void>(resolve => finish.push(resolve))
  }
  return { started, finish, warm }
}

const settle = () => new Promise(resolve => setTimeout(resolve))

test('point-light counts are compiled one at a time, nearest to the shown count first', async () => {
  const { started, finish, warm } = compiler()
  let changes = 0
  const variants = new LightVariants(warm, () => changes++, 0)
  variants.tick(4, 16, () => 10)
  variants.tick(4, 16, () => 10)
  expect(started).toEqual([0])
  finish.shift()!()
  await settle()
  expect(changes).toBe(1)
  variants.tick(4, 16, () => 10)
  expect(started).toEqual([0, 8])
})

test('an uncompiled count falls back to the closest compiled one so no frame waits for a shader', async () => {
  const { finish, warm } = compiler()
  const variants = new LightVariants(warm, () => {}, 0)
  variants.tick(4, 16, () => 10)
  expect(variants.choose(4)).toBe(4)
  expect(variants.choose(12)).toBe(4)
  expect(variants.choose(0)).toBe(4)
  finish.shift()!()
  await settle()
  variants.tick(4, 16, () => 10)
  finish.shift()!()
  await settle()
  expect(variants.choose(0)).toBe(0)
  expect(variants.choose(12)).toBe(8)
})

test('new shader programs from elsewhere start the warm-up over, and stale results are ignored', async () => {
  const { started, finish, warm } = compiler()
  const variants = new LightVariants(warm, () => {}, 0)
  variants.tick(4, 8, () => 10)
  variants.tick(8, 8, () => 12)
  finish[0]()
  await settle()
  expect(variants.choose(0)).toBe(8)
  expect(started).toEqual([0, 4])
})

test('warming waits until no new shader programs appeared for a while', () => {
  const { started, warm } = compiler()
  const variants = new LightVariants(warm, () => {}, 2)
  let programs = 10
  for (let frame = 0; frame < 4; frame++) variants.tick(4, 8, () => programs++)
  expect(started).toEqual([])
  for (let frame = 0; frame < 3; frame++) variants.tick(4, 8, () => programs)
  expect(started).toEqual([0])
})

test('while loading, before any warm-up, every count is shown right away', () => {
  const { warm } = compiler()
  const variants = new LightVariants(warm, () => {}, 60)
  variants.tick(0, 16, () => 10)
  expect(variants.choose(12)).toBe(12)
})
