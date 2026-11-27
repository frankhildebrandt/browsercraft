import { expect, test } from 'vitest'
import { Inventory, INVENTORY_SIZE, STACK_LIMIT } from '../src/game/inventory'
import { traderWares } from '../src/game/trade/assortment'
import { buyPrice, DAILY_SALE_LIMIT, dailyStock, sellPrice } from '../src/game/trade/pricing'
import { settleTrade } from '../src/game/trade/trade-deal'
import type { TraderStall } from '../src/game/trade/trade-deal'
import { TradeLedger } from '../src/game/trade/trade-ledger'
import { tradeOffers } from '../src/game/trade/trade-offers'
import { TALER_CAP, Wallet } from '../src/game/wallet/wallet'
import { Block, Item } from '../src/world/block-ids'

const stall: TraderStall = { npc: 2, role: 'merchant', wares: traderWares('merchant', 11, 'temperate') }

function customer(taler = 500, inventory = new Inventory()) {
  return { id: 'runa', inventory, purse: new Wallet({ taler }) }
}

test('buying takes the price from the purse, puts the goods into the inventory and lowers the stock', () => {
  const ledger = new TradeLedger()
  const buyer = customer()
  const result = settleTrade(stall, { side: 'buy', item: Block.Torch, count: 5 }, buyer, ledger)
  const price = sellPrice('merchant', Block.Torch)! * 5
  expect(result).toEqual({ deal: { side: 'buy', item: Block.Torch, count: 5, taler: price } })
  expect(buyer.purse.balance).toBe(500 - price)
  expect(buyer.inventory.count(Block.Torch)).toBe(5)
  expect(ledger.stock(2, Block.Torch)).toBe(dailyStock(Block.Torch) - 5)
})

test('selling removes the goods, pays the purse and counts against the daily limit of that player', () => {
  const ledger = new TradeLedger()
  const inventory = new Inventory()
  inventory.add(Block.GoldOre, 30)
  const seller = customer(0, inventory)
  const result = settleTrade(stall, { side: 'sell', item: Block.GoldOre, count: 12 }, seller, ledger)
  expect(result).toEqual({ deal: { side: 'sell', item: Block.GoldOre, count: 12, taler: buyPrice(Block.GoldOre) * 12 } })
  expect(seller.inventory.count(Block.GoldOre)).toBe(18)
  expect(seller.purse.balance).toBe(buyPrice(Block.GoldOre) * 12)
  expect(ledger.accepts('runa', 2, Block.GoldOre)).toBe(DAILY_SALE_LIMIT - 12)
  expect(ledger.accepts('mika', 2, Block.GoldOre)).toBe(DAILY_SALE_LIMIT)
  expect(settleTrade(stall, { side: 'sell', item: Block.GoldOre, count: DAILY_SALE_LIMIT - 11 }, seller, ledger)).toHaveProperty('refusal')
})

test('every refused trade leaves inventory, purse and stock exactly as they were', () => {
  const full = new Inventory(Array.from({ length: INVENTORY_SIZE }, () => ({ id: Block.Stone, count: STACK_LIMIT })))
  const cases = [
    { order: { side: 'buy', item: Block.Torch, count: 1 }, who: customer(500, full), reason: /Platz/ },
    { order: { side: 'buy', item: Item.Axe, count: 1 }, who: customer(0), reason: /Taler/ },
    { order: { side: 'buy', item: Block.Bench, count: 1 }, who: customer(), reason: /angeboten/ },
    { order: { side: 'buy', item: Block.Torch, count: 0 }, who: customer(), reason: /Menge/ },
    { order: { side: 'buy', item: Item.Axe, count: 2 }, who: customer(), reason: /Menge/ },
    { order: { side: 'buy', item: Block.Torch, count: 1.5 }, who: customer(), reason: /Menge/ },
    { order: { side: 'sell', item: Block.GoldOre, count: 1 }, who: customer(), reason: /nicht genug/ },
    { order: { side: 'sell', item: Block.Sand, count: 1 }, who: customer(), reason: /kauft/ },
  ] as const
  for (const { order, who, reason } of cases) {
    const ledger = new TradeLedger()
    const before = { slots: who.inventory.snapshot(), taler: who.purse.balance, stock: ledger.stock(2, order.item) }
    const result = settleTrade(stall, order, who, ledger)
    expect(result, JSON.stringify(order)).toEqual({ refusal: expect.stringMatching(reason) })
    expect(who.inventory.snapshot()).toEqual(before.slots)
    expect(who.purse.balance).toBe(before.taler)
    expect(ledger.stock(2, order.item)).toBe(before.stock)
  }
})

test('a sale that would overflow the purse keeps the goods with the player', () => {
  const inventory = new Inventory()
  inventory.add(Block.GoldOre, 5)
  const rich = customer(TALER_CAP, inventory)
  expect(settleTrade(stall, { side: 'sell', item: Block.GoldOre, count: 5 }, rich, new TradeLedger())).toHaveProperty('refusal')
  expect(rich.inventory.count(Block.GoldOre)).toBe(5)
  expect(rich.purse.balance).toBe(TALER_CAP)
})

test('a trader sells out for the day and restocks at the next dawn', () => {
  const ledger = new TradeLedger()
  const buyer = customer(TALER_CAP)
  const stock = dailyStock(Item.Axe)
  for (let index = 0; index < stock; index++) expect(settleTrade(stall, { side: 'buy', item: Item.Axe, count: 1 }, buyer, ledger)).toHaveProperty('deal')
  expect(settleTrade(stall, { side: 'buy', item: Item.Axe, count: 1 }, buyer, ledger)).toEqual({ refusal: expect.stringMatching(/ausverkauft/i) })
  ledger.observe(300)
  ledger.observe(470)
  expect(ledger.stock(2, Item.Axe)).toBe(0)
  ledger.observe(2)
  expect(ledger.stock(2, Item.Axe)).toBe(stock)
})

test('the offers show the wares with stock and what the player owns that the trader buys', () => {
  const ledger = new TradeLedger()
  const inventory = new Inventory()
  inventory.add(Block.GoldOre, 3)
  inventory.add(Block.Sand, 10)
  inventory.add(Block.Torch, 2)
  const offers = tradeOffers(stall, inventory, ledger, 'runa')
  expect(offers.buy.map(offer => offer.item)).toEqual(stall.wares)
  expect(offers.buy.find(offer => offer.item === Block.Torch)).toEqual({ item: Block.Torch, price: sellPrice('merchant', Block.Torch), left: dailyStock(Block.Torch) })
  expect(offers.sell).toEqual([{ item: Block.GoldOre, price: buyPrice(Block.GoldOre), left: DAILY_SALE_LIMIT }])
})
