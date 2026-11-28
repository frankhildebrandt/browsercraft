import { AchievementProgress } from '../src/game/achievements/journal'
import { QuestJournal } from '../src/game/quests/quest-log'
import { rewardFor } from '../src/game/wallet/rewards'
import { readWallet, Wallet } from '../src/game/wallet/wallet'

/**
 * Everything stored per account in `achievements/<account>.json`: the global achievement journal and, beside it,
 * the Taler wallet and the quest logs of every island. They share one file so that an unlock or a completed quest and
 * its reward are always saved together.
 */
export interface AccountJournal {
  progress: AchievementProgress
  wallet: Wallet
  quests: QuestJournal
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * Read a stored account journal. A journal saved before the currency existed has no wallet yet; it receives the
 * rewards of its earned achievements once, and the saved wallet field marks that back payment as done. A journal
 * saved before quests existed starts with empty quest logs.
 */
export function readAccountJournal(raw: unknown): AccountJournal {
  const progress = new AchievementProgress(raw)
  const quests = new QuestJournal(record(raw) ? raw.quests : undefined)
  if (record(raw) && 'wallet' in raw) return { progress, wallet: new Wallet(readWallet(raw.wallet)), quests }
  const wallet = new Wallet()
  wallet.credit(rewardFor(Object.keys(progress.snapshot().earned)))
  return { progress, wallet, quests }
}

/** Serialize an account journal with its wallet and quest logs. */
export function writeAccountJournal({ progress, wallet, quests }: AccountJournal) {
  return JSON.stringify({ ...progress.snapshot(), wallet: wallet.snapshot(), quests: quests.snapshot() })
}

/** Combined revision of journal, wallet and quest logs, so a store saves after a change to any of them. */
export const journalRevision = ({ progress, wallet, quests }: AccountJournal) => progress.revision + wallet.revision + quests.revision
