import { expect, test } from 'vitest'
import { operatesBlock } from '../src/game/interaction/operated-block'
import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'

test('the use action operates stations, chests, doors and instruments but not ordinary blocks', () => {
  const door = doorStates.findIndex(Boolean)
  for (const block of [Block.Bench, Block.Chest, Block.WeatherGlass, door]) expect(operatesBlock(block), String(block)).toBe(true)
  for (const block of [Block.Stone, Block.Meadow, Block.Air]) expect(operatesBlock(block), String(block)).toBe(false)
})
