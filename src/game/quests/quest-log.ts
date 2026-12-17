import { QuestLog, type QuestRecord } from 'slop3.js/simulation/quests'

export { QuestLog, type QuestRecord }

type IslandSnapshot = Readonly<Record<string, QuestRecord>>
/** The quests of one island, tied to the island revision they were made in; a reset raises the revision. */
interface IslandEntry { readonly revision: number; readonly quests: IslandSnapshot }
export type QuestJournalSnapshot = Readonly<Record<string, IslandEntry>>

const MAX_QUESTS = 256
const MAX_TALLY = 9999
const MAX_OBJECTIVES = 16

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

function readRecord(value: unknown): QuestRecord | undefined {
  if (!isRecord(value) || (value.status !== 'active' && value.status !== 'done') || !Array.isArray(value.marks)) return
  const marks = value.marks.filter((mark): mark is number => Number.isInteger(mark) && mark >= 0 && mark < MAX_OBJECTIVES)
  const tally = Array.isArray(value.tally) ? value.tally.slice(0, MAX_OBJECTIVES)
    .map(count => Number.isInteger(count) && count >= 0 && count <= MAX_TALLY ? count as number : 0) : undefined
  return { status: value.status, marks: [...new Set(marks)], ...(tally?.some(Boolean) && { tally }) }
}

function readQuests(value: unknown): Map<string, QuestRecord> {
  const records = new Map<string, QuestRecord>()
  if (!isRecord(value)) return records
  for (const [id, raw] of Object.entries(value).slice(0, MAX_QUESTS)) {
    const record = readRecord(raw)
    if (record && /^q\d{1,3}$/.test(id)) records.set(id, record)
  }
  return records
}

/** The quest logs of one account on every island it visited, saved with the account journal. */
export class QuestJournal {
  private readonly islands = new Map<string, { revision: number; log: QuestLog; records: Map<string, QuestRecord> }>()
  private changes = 0

  constructor(raw?: unknown) {
    if (!isRecord(raw)) return
    for (const [code, entry] of Object.entries(raw)) {
      if (!isRecord(entry) || !Number.isInteger(entry.revision) || (entry.revision as number) < 0) continue
      this.open(code, entry.revision as number, readQuests(entry.quests))
    }
  }

  get revision() { return this.changes }

  /**
   * The quest log of the island with room code `code` at island revision `revision`. A log of an older revision
   * belongs to the island before a reset, whose quests no longer exist; it is dropped and an empty log starts.
   */
  island(code: string, revision: number): QuestLog {
    const entry = this.islands.get(code)
    if (entry?.revision === revision) return entry.log
    if (entry?.records.size) this.changes++
    return this.open(code, revision, new Map())
  }

  snapshot(): QuestJournalSnapshot {
    return Object.fromEntries([...this.islands].filter(([, { records }]) => records.size)
      .map(([code, { revision, log }]) => [code, { revision, quests: log.snapshot() }]))
  }

  private open(code: string, revision: number, records: Map<string, QuestRecord>) {
    const log = new QuestLog({ quests: MAX_QUESTS, objectives: MAX_OBJECTIVES, tally: MAX_TALLY },
      records, () => this.changes++)
    this.islands.set(code, { revision, log, records })
    return log
  }
}
