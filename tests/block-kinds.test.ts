import { expect, test } from 'vitest'
import { blockRegistry, catalog } from '../src/blocks/catalog'
import { blockKind, blockKinds, isBlockKind, kindGroup, minableKind } from '../src/game/achievements/block-kinds'
import { toolCatalog } from '../src/items/catalog'
import { Block } from '../src/world/block-ids'
import { materialGroups } from '../src/world/material-groups'
import { WALL_TORCH_BASE } from '../src/world/block-ids'

test('air and technical blocks have no kind', () => {
  for (const id of [Block.Air, Block.Base, Block.Dock, Block.DockTorch, Block.DockTimber, 17, 99999, -1]) {
    expect(blockKind(id), String(id)).toBeUndefined()
  }
})

test('orientation and state variants collapse onto their catalog entry', () => {
  expect(blockKind(Block.Stone)).toBe(Block.Stone)
  expect(blockKind(Block.OakStairs + 3)).toBe(Block.OakStairs)
  expect(blockKind(Block.OakWindow + 1)).toBe(Block.OakWindow)
  expect(blockKind(320 + 9)).toBe(320)
  expect(blockKind(WALL_TORCH_BASE + 2)).toBe(Block.Torch)
  expect(blockKind(Block.LitTidePrism)).toBe(Block.TidePrism)
})

test('wood species stay separate kinds just like their catalog entries', () => {
  expect(blockKind(Block.BirchLog)).toBe(Block.BirchLog)
  expect(blockKind(Block.BirchLog)).not.toBe(blockKind(Block.Log))
})

test('every kind is exactly one material catalog entry and tools are no blocks', () => {
  const grouped = materialGroups.flatMap(group => group.ids)
  expect(new Set(grouped).size).toBe(grouped.length)
  expect([...grouped].sort((a, b) => a - b)).toEqual(blockKinds)
  expect(blockKinds).toEqual([...catalog].sort((a, b) => a - b))
  for (const kind of blockKinds) expect(blockKind(kind)).toBe(kind)
  for (const tool of toolCatalog) expect(isBlockKind(tool)).toBe(false)
  for (const group of materialGroups) for (const id of group.ids) expect(kindGroup(id)).toBe(group.key)
})

test('every registered voxel state resolves to a catalog kind or none at all', () => {
  blockRegistry.byId.forEach((_, id) => {
    const kind = blockKind(id)
    if (kind !== undefined) expect(isBlockKind(kind)).toBe(true)
  })
})

test('only blocks that survival tools can break count as minable', () => {
  expect(minableKind(Block.Stone)).toBe(true)
  expect(minableKind(Block.Water)).toBe(false)
  expect(minableKind(Block.Lava)).toBe(false)
})
