import { expect, test } from 'vitest'
import { achievementById } from '../src/game/achievements/catalog'
import { AchievementProgress } from '../src/game/achievements/journal'
import { itemValue } from '../src/game/trade/item-value'
import { achievementReward } from '../src/game/wallet/rewards'
import { Block } from '../src/world/block-ids'

test('the first own blast and a chain of five charges are global achievements', () => {
  expect(achievementById.get('global-blasts-1')).toMatchObject({ title: 'Sprengmeister·in', scope: 'global', goal: 1 })
  expect(achievementById.get('global-chainBlast-1')).toMatchObject({ title: 'Kettenreaktion', scope: 'global', goal: 5 })
})

test('the longest chain counts as a record, not as a sum of shorter chains', () => {
  const journal = new AchievementProgress()
  for (const size of [1, 2, 3, 4, 4]) journal.max('chainBlast', size)
  expect(journal.check('global').map(unlock => unlock.id)).not.toContain('global-chainBlast-1')
  journal.max('chainBlast', 5)
  expect(journal.check('global').map(unlock => unlock.id)).toContain('global-chainBlast-1')
})

test('the five charges of a chain are worth more than the chain pays', () => {
  const reward = achievementReward(achievementById.get('global-chainBlast-1')!)
  expect(5 * itemValue(Block.Tnt)!).toBeGreaterThan(reward * 2)
})
