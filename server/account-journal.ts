import { AchievementProgress } from '../src/game/achievements/journal'
import { rewardFor } from '../src/game/wallet/rewards'
import { readWallet, Wallet } from '../src/game/wallet/wallet'

/**
 * Everything stored per account in `achievements/<account>.json`: the global achievement journal and, beside it,
 * the Taler wallet. Both share one file so that an unlock and its reward are always saved together.
 */
export interface AccountJournal {
  progress: AchievementProgress
  wallet: Wallet
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * Read a stored account journal. A journal saved before the currency existed has no wallet yet; it receives the
 * rewards of its earned achievements once, and the saved wallet field marks that back payment as done.
 */
export function readAccountJournal(raw: unknown): AccountJournal {
  const progress = new AchievementProgress(raw)
  if (record(raw) && 'wallet' in raw) return { progress, wallet: new Wallet(readWallet(raw.wallet)) }
  const wallet = new Wallet()
  wallet.credit(rewardFor(Object.keys(progress.snapshot().earned)))
  return { progress, wallet }
}

/** Serialize an account journal with its wallet. */
export function writeAccountJournal({ progress, wallet }: AccountJournal) {
  return JSON.stringify({ ...progress.snapshot(), wallet: wallet.snapshot() })
}

/** Combined revision of journal and wallet, so a store saves after a change to either. */
export const journalRevision = ({ progress, wallet }: AccountJournal) => progress.revision + wallet.revision
