import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { BlockDiscoveryNotice } from '../src/ui/block-discovery'
import { blockCollection, collectionLabel, collectionProgress } from '../src/ui/material-progress'

const names: Record<number, string> = { [Block.Stone]: 'Naturstein', [Block.Sand]: 'Sand', [Block.Granite]: 'Granit' }

function notices() {
  const shown: string[] = []
  return { shown, notice: new BlockDiscoveryNotice(message => shown.push(message), kind => names[kind]) }
}

test('the arrival journal is known already and only later kinds are announced', () => {
  const { shown, notice } = notices()
  notice.reset([Block.Stone])
  notice.update([Block.Stone], 0)
  expect(shown).toEqual([])
  notice.update([Block.Stone, Block.Sand], 100)
  expect(shown).toEqual(['Neu entdeckt: Sand'])
})

test('a journal without arrival becomes the baseline instead of a burst of notices', () => {
  const { shown, notice } = notices()
  notice.update([Block.Stone, Block.Sand], 0)
  expect(shown).toEqual([])
})

test('discoveries within two seconds are gathered into the next notice', () => {
  const { shown, notice } = notices()
  notice.reset([])
  notice.update([Block.Stone], 0)
  notice.update([Block.Stone, Block.Sand], 1000)
  notice.update([Block.Stone, Block.Sand, Block.Granite], 1500)
  expect(shown).toEqual(['Neu entdeckt: Naturstein'])
  notice.update([Block.Stone, Block.Sand, Block.Granite], 2100)
  expect(shown).toEqual(['Neu entdeckt: Naturstein', 'Neu entdeckt: Sand und 1 weitere'])
})

test('catalog progress counts seen and mined kinds of a section', () => {
  const journal = blockCollection({ blocksSeen: [Block.Stone, Block.Sand], blocksMined: [Block.Stone] })
  const progress = collectionProgress([Block.Stone, Block.Sand, Block.Granite], journal)
  expect(progress).toEqual({ seen: 2, mined: 1, total: 3 })
  expect(collectionLabel(progress)).toBe('2 / 3 gesehen · 1 / 3 abgebaut')
})
