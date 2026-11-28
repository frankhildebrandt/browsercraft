/** A player's progress with one quest: under way with the indices of the objectives reached so far, or completed. */
export interface QuestRecord { readonly status: 'active' | 'done'; readonly marks: readonly number[] }

type IslandSnapshot = Readonly<Record<string, QuestRecord>>
/** The quests of one island, tied to the island revision they were made in; a reset raises the revision. */
interface IslandEntry { readonly revision: number; readonly quests: IslandSnapshot }
export type QuestJournalSnapshot = Readonly<Record<string, IslandEntry>>

const MAX_QUESTS = 256

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

function readRecord(value: unknown): QuestRecord | undefined {
  if (!isRecord(value) || (value.status !== 'active' && value.status !== 'done') || !Array.isArray(value.marks)) return
  const marks = value.marks.filter((mark): mark is number => Number.isInteger(mark) && mark >= 0 && mark < 16)
  return { status: value.status, marks: [...new Set(marks)] }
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

/** The quests of one player on one island; every change counts towards the journal's revision. */
export class QuestLog {
  constructor(private readonly records: Map<string, QuestRecord>, private readonly changed: () => void) {}

  record(id: string): QuestRecord | undefined { return this.records.get(id) }

  /** Ids of the quests under way. */
  get active(): string[] { return [...this.records].flatMap(([id, { status }]) => status === 'active' ? [id] : []) }

  /** Take on quest `id`; false when it is already under way or done. */
  accept(id: string) {
    if (this.records.has(id) || this.records.size >= MAX_QUESTS) return false
    return this.write(id, { status: 'active', marks: [] })
  }

  /** Note that objective `index` of the active quest `id` is reached; false when nothing changed. */
  mark(id: string, index: number) {
    const record = this.records.get(id)
    if (record?.status !== 'active' || record.marks.includes(index)) return false
    return this.write(id, { status: 'active', marks: [...record.marks, index] })
  }

  /** Close the active quest `id` as done. */
  complete(id: string) {
    return this.records.get(id)?.status === 'active' && this.write(id, { status: 'done', marks: [] })
  }

  /** Give up the active quest `id`, so it can be taken on again later. */
  abandon(id: string) {
    if (this.records.get(id)?.status !== 'active') return false
    this.records.delete(id)
    this.changed()
    return true
  }

  snapshot(): IslandSnapshot { return Object.fromEntries(this.records) }

  private write(id: string, record: QuestRecord) {
    this.records.set(id, record)
    this.changed()
    return true
  }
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
    const log = new QuestLog(records, () => this.changes++)
    this.islands.set(code, { revision, log, records })
    return log
  }
}
