import { expect, test } from 'vitest'
import { toolCatalog } from '../src/items/catalog'
import { Block } from '../src/world/block-ids'
import { catalogOffer, catalogSections, collectionChanged, inventoryPage } from '../src/ui/catalog-mode'
import { blockCollection } from '../src/ui/material-progress'

test('collect mode reaches the block book but never the material picker', () => {
  expect(inventoryPage({ chest: false, creative: false, blockBook: false })).toBe('supplies')
  expect(inventoryPage({ chest: false, creative: false, blockBook: true })).toBe('blocks')
  expect(inventoryPage({ chest: false, creative: true, blockBook: true })).toBe('materials')
  expect(inventoryPage({ chest: true, creative: false, blockBook: true })).toBe('chest')
})

test('the read-only block book offers no items and no tools', () => {
  const sections = catalogSections(true)
  expect(sections.every(section => section.blocks)).toBe(true)
  const ids = sections.flatMap(section => section.ids)
  expect(toolCatalog.some(tool => ids.includes(tool))).toBe(false)
  for (const id of ids) expect(catalogOffer(id)).toBeUndefined()
  expect(catalogSections(false).some(section => section.key === 'tools')).toBe(true)
})

test('the editable catalog assigns the chosen item', () => {
  const chosen: number[] = []
  catalogOffer(Block.Stone, id => chosen.push(id))?.()
  expect(chosen).toEqual([Block.Stone])
})

test('an open catalog re-renders only when its marks change', () => {
  const first = blockCollection({ blocksSeen: [Block.Stone], blocksMined: [] })
  expect(collectionChanged(undefined, first)).toBe(true)
  expect(collectionChanged(first, blockCollection({ blocksSeen: [Block.Stone], blocksMined: [] }))).toBe(false)
  expect(collectionChanged(first, blockCollection({ blocksSeen: [Block.Stone, Block.Sand], blocksMined: [] }))).toBe(true)
  expect(collectionChanged(first, blockCollection({ blocksSeen: [Block.Stone], blocksMined: [Block.Stone] }))).toBe(true)
  expect(collectionChanged(first, undefined)).toBe(true)
  expect(collectionChanged(undefined, undefined)).toBe(false)
})
