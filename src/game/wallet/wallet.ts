import { Balance } from 'slop3.js/simulation/balance'

/** Highest balance a wallet can hold. */
export const TALER_CAP = 999_999

/** Stored shape of a wallet. */
export interface WalletData { taler: number }

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** Read a stored wallet. Anything missing, negative or unreadable counts as an empty wallet. */
export function readWallet(raw: unknown): WalletData {
  const taler = record(raw) ? raw.taler : undefined
  if (typeof taler !== 'number' || !Number.isFinite(taler) || taler <= 0) return { taler: 0 }
  return { taler: Math.min(Math.floor(taler), TALER_CAP) }
}

/** Würfeltaler balance of one player account. */
export class Wallet extends Balance {
  constructor(data: WalletData = { taler: 0 }) {
    super(TALER_CAP, readWallet(data).taler)
  }

  snapshot(): WalletData { return { taler: this.balance } }
}
