/** Highest balance a wallet can hold. */
export const TALER_CAP = 999_999

/** Stored shape of a wallet. */
export interface WalletData { taler: number }

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** Read a stored wallet; anything missing, negative or unreadable counts as an empty wallet. */
export function readWallet(raw: unknown): WalletData {
  const taler = record(raw) ? raw.taler : undefined
  if (typeof taler !== 'number' || !Number.isFinite(taler) || taler <= 0) return { taler: 0 }
  return { taler: Math.min(Math.floor(taler), TALER_CAP) }
}

/** Tell whether an amount is a whole, positive number of Taler that a single change may move. */
const validAmount = (amount: number) => Number.isSafeInteger(amount) && amount > 0 && amount <= TALER_CAP

/**
 * Würfeltaler balance of one player account. Changes are all-or-nothing: a credit that would pass the cap and a
 * debit that would overdraw are refused, so callers can make a trade conditional on the returned success.
 */
export class Wallet {
  private taler: number
  /** Increments with every change so a store can tell whether the wallet needs saving. */
  revision = 0

  constructor(data: WalletData = { taler: 0 }) {
    this.taler = readWallet(data).taler
  }

  get balance() { return this.taler }

  /** Add `amount` Taler and report whether it fit completely. */
  credit(amount: number) {
    if (!validAmount(amount) || this.taler + amount > TALER_CAP) return false
    return this.change(amount)
  }

  /** Take `amount` Taler and report whether the balance covered it. */
  debit(amount: number) {
    if (!validAmount(amount) || amount > this.taler) return false
    return this.change(-amount)
  }

  snapshot(): WalletData { return { taler: this.taler } }

  private change(delta: number) {
    this.taler += delta
    this.revision++
    return true
  }
}
