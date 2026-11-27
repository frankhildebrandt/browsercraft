import { expect, test } from 'vitest'
import { achievements } from '../src/game/achievements/catalog'
import { itemCatalog } from '../src/items/catalog'
import { tradeCategory } from '../src/game/trade/item-category'
import { buyPrice, sellPrice } from '../src/game/trade/pricing'
import { TRADER_ROLES } from '../src/game/trade/trader-roles'
import { achievementReward } from '../src/game/wallet/rewards'

const trade = achievements.filter(entry => entry.category === 'Handel')

test('first purchase, first sale and three tiers of trade volume are global achievements', () => {
  expect(trade.map(entry => entry.title)).toEqual(expect.arrayContaining(['Erster Einkauf', 'Erster Verkauf']))
  const volume = trade.filter(entry => entry.metric === 'traded')
  expect(volume.map(entry => entry.goal)).toEqual([250, 2500, 25000])
  for (const entry of trade) expect(entry.scope).toBe('global')
})

test('buying and selling the same goods to reach the volume line costs far more than the line pays', () => {
  const volume = trade.filter(entry => entry.metric === 'traded')
  const reward = volume.reduce((sum, entry) => sum + achievementReward(entry), 0)
  let lossShare = 1
  for (let id = 1; id <= 0xffff; id++) {
    if (!itemCatalog.get(id) || !tradeCategory(id) || !buyPrice(id)) continue
    const sell = Math.min(...TRADER_ROLES.map(role => sellPrice(role, id)!))
    lossShare = Math.min(lossShare, (sell - buyPrice(id)) / (sell + buyPrice(id)))
  }
  const goal = Math.max(...volume.map(entry => entry.goal))
  expect(goal * lossShare).toBeGreaterThan(reward * 20)
})
