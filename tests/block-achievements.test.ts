import { expect, test } from 'vitest'
import { friendlyGoal, minableKinds } from '../src/game/achievements/block-achievements'
import { blockKinds, minableKind } from '../src/game/achievements/block-kinds'
import { achievementById, achievements } from '../src/game/achievements/catalog'
import { achievementValue, AchievementProgress, readAchievements } from '../src/game/achievements/journal'
import { Block } from '../src/world/block-ids'
import { materialGroups } from '../src/world/material-groups'

const blockEntries = achievements.filter(entry => entry.category === 'Blöcke')

test('older journals without block lists load with empty, sorted and valid kind lists', () => {
  expect(readAchievements({ totals: { walk: 4 }, seen: ['biome:alpen'], earned: {} }))
    .toEqual({ totals: { walk: 4 }, seen: ['biome:alpen'], earned: {}, blocksSeen: [], blocksMined: [] })
  const restored = readAchievements({ blocksSeen: [Block.Sand, Block.Stone, Block.Stone, Block.Air, Block.OakStairs + 2, 'x', 1.5],
    blocksMined: { [Block.Stone]: true } })
  expect(restored.blocksSeen).toEqual([Block.Stone, Block.Sand])
  expect(restored.blocksMined).toEqual([])
  expect(readAchievements(undefined)).toMatchObject({ blocksSeen: [], blocksMined: [] })
})

test('the kind lines use goals relative to the number of kinds', () => {
  const seen = [1, 2, 3].map(tier => achievementById.get(`global-blocksSeen-${tier}`)!)
  expect(seen.map(entry => entry.title)[0]).toBe('Blockkunde')
  expect(seen.map(entry => entry.goal)).toEqual([.1, .3, .6].map(share => friendlyGoal(blockKinds.length * share)))
  const mined = [1, 2, 3].map(tier => achievementById.get(`global-blocksMined-${tier}`)!)
  expect(mined.map(entry => entry.title)[2]).toBe('Abbaumeister')
  expect(mined.map(entry => entry.goal)).toEqual([.05, .15, .4].map(share => friendlyGoal(minableKinds.length * share)))
  expect(friendlyGoal(61)).toBe(60)
  expect(friendlyGoal(182)).toBe(180)
  expect(friendlyGoal(7.4)).toBe(7)
})

test('every catalog section offers a sight goal, a mining goal where minable and stays within budget', () => {
  for (const group of materialGroups.filter(group => group.ids.length >= 3)) {
    expect(achievementById.get(`global-blocks-seen-${group.key}`)).toMatchObject({ goal: group.ids.length, group: group.key })
    const minable = group.ids.filter(minableKind).length
    if (minable >= 3) expect(achievementById.get(`global-blocks-mined-${group.key}`)?.goal).toBe(Math.ceil(minable / 2))
  }
  expect(blockEntries.every(entry => entry.scope === 'global' && entry.title.length > 0)).toBe(true)
  expect(new Set(blockEntries.map(entry => entry.title)).size).toBe(blockEntries.length)
  expect(blockEntries.length).toBeLessThanOrEqual(48)
})

test('kind lines unlock tier by tier through the regular check', () => {
  const journal = new AchievementProgress()
  const [first, second] = [1, 2].map(tier => achievementById.get(`global-blocksSeen-${tier}`)!)
  for (const kind of blockKinds.slice(0, first.goal - 1)) journal.recordBlock('blocksSeen', kind)
  expect(journal.check('global').map(unlock => unlock.id)).not.toContain(first.id)
  expect(journal.recordBlock('blocksSeen', blockKinds[first.goal - 1])).toBe(true)
  expect(journal.recordBlock('blocksSeen', blockKinds[first.goal - 1])).toBe(false)
  expect(journal.check('global').map(unlock => unlock.id)).toContain(first.id)
  expect(journal.check('global')).toEqual([])
  expect(achievementValue(journal.snapshot(), second)).toBe(first.goal)
  expect(journal.snapshot().blocksSeen).toEqual(blockKinds.slice(0, first.goal))
})

test('a catalog section unlocks once all of its kinds are seen and half of them are mined', () => {
  const bridge = materialGroups.find(group => group.key === 'bridge')!
  const journal = new AchievementProgress()
  for (const kind of bridge.ids.slice(1)) journal.recordBlock('blocksSeen', kind)
  expect(journal.check('global').map(unlock => unlock.id)).not.toContain('global-blocks-seen-bridge')
  journal.recordBlock('blocksSeen', bridge.ids[0])
  expect(journal.check('global').map(unlock => unlock.id)).toContain('global-blocks-seen-bridge')
  const mined = achievementById.get('global-blocks-mined-bridge')!
  for (const kind of bridge.ids.filter(minableKind).slice(0, mined.goal)) journal.recordBlock('blocksMined', kind)
  expect(journal.check('global').map(unlock => unlock.id)).toContain(mined.id)
  expect(achievementValue(journal.snapshot(), mined)).toBe(mined.goal)
  const restored = new AchievementProgress(JSON.parse(JSON.stringify(journal.snapshot())))
  expect(restored.snapshot()).toEqual(journal.snapshot())
})

test('non-kind IDs are never recorded', () => {
  const journal = new AchievementProgress()
  expect(journal.recordBlock('blocksSeen', Block.Air)).toBe(false)
  expect(journal.recordBlock('blocksMined', Block.OakStairs + 1)).toBe(false)
  expect(journal.revision).toBe(0)
})
