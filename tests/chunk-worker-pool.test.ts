import { expect, test } from 'vitest'
import { chunkWorkerCount } from '../src/world/chunk-manager'

test('the chunk worker pool keeps two workers on small devices and grows with spare cores', () => {
  expect(chunkWorkerCount(undefined)).toBe(2)
  expect(chunkWorkerCount(2)).toBe(2)
  expect(chunkWorkerCount(4)).toBe(2)
  expect(chunkWorkerCount(5)).toBe(3)
  expect(chunkWorkerCount(18)).toBe(4)
})
