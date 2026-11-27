import { expect, test } from 'vitest'
import { achievementById } from '../src/game/achievements/catalog'
import { achievementReward, rewardFor } from '../src/game/wallet/rewards'
import { readWallet, TALER_CAP, Wallet } from '../src/game/wallet/wallet'
import { formatTaler, formatTalerChange } from '../src/game/wallet/taler-format'

test('a wallet credits and debits whole positive amounts and reports success', () => {
  const wallet = new Wallet()
  expect(wallet.balance).toBe(0)
  expect(wallet.credit(35)).toBe(true)
  expect(wallet.debit(20)).toBe(true)
  expect(wallet.balance).toBe(15)
  expect(wallet.debit(16)).toBe(false)
  expect(wallet.balance).toBe(15)
})

test('a wallet refuses invalid amounts without changing its balance or revision', () => {
  const wallet = new Wallet({ taler: 50 })
  for (const amount of [0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 60]) {
    expect(wallet.credit(amount)).toBe(false)
    expect(wallet.debit(amount)).toBe(false)
  }
  expect(wallet.balance).toBe(50)
  expect(wallet.revision).toBe(0)
})

test('a wallet never exceeds its cap and refuses a credit that would not fit completely', () => {
  const wallet = new Wallet({ taler: TALER_CAP - 10 })
  expect(TALER_CAP).toBe(999_999)
  expect(wallet.credit(11)).toBe(false)
  expect(wallet.balance).toBe(TALER_CAP - 10)
  expect(wallet.credit(10)).toBe(true)
  expect(wallet.balance).toBe(TALER_CAP)
})

test('changes advance the revision so that a store knows when to save', () => {
  const wallet = new Wallet()
  wallet.credit(10)
  wallet.debit(3)
  expect(wallet.revision).toBe(2)
  expect(wallet.snapshot()).toEqual({ taler: 7 })
})

test('stored wallets are read defensively: missing or broken data becomes an empty wallet', () => {
  expect(readWallet(undefined)).toEqual({ taler: 0 })
  expect(readWallet({ taler: 'viel' })).toEqual({ taler: 0 })
  expect(readWallet({ taler: -4 })).toEqual({ taler: 0 })
  expect(readWallet({ taler: 12.7 })).toEqual({ taler: 12 })
  expect(readWallet({ taler: 5e9 })).toEqual({ taler: TALER_CAP })
  expect(readWallet({ taler: 420 })).toEqual({ taler: 420 })
})

test('global achievements pay Taler by tier while repeatable island achievements pay nothing', () => {
  expect(achievementReward(achievementById.get('global-walk-1')!)).toBe(10)
  expect(achievementReward(achievementById.get('global-walk-2')!)).toBe(35)
  expect(achievementReward(achievementById.get('global-walk-3')!)).toBe(120)
  expect(achievementReward(achievementById.get('island-walk-3')!)).toBe(0)
  expect(rewardFor(['global-walk-1', 'global-crafted-2', 'island-crafted-1', 'unbekannt'])).toBe(45)
})

test('Taler amounts read in German with a true minus sign', () => {
  expect(formatTaler(1234)).toBe('1.234')
  expect(formatTalerChange(35)).toBe('+35 Taler')
  expect(formatTalerChange(-20)).toBe('−20 Taler')
})
