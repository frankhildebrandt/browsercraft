import type { Session, SessionData } from '../game/session'
import type { ExpeditionRecord } from './expedition-record'
import { makeRecord } from './save-record'
import type { SaveRecord } from './save-record'
import type { SaveService } from './save-service'

interface Notice { text: string; failed: boolean }
const CHANGE_DELAY = 2400
const AUTOSAVE = 18000

export class SessionSave {
  private dirtyAt = 0
  private lastAttempt = performance.now()
  private running = 0
  private tail: Promise<number | undefined> = Promise.resolve(undefined)
  private leaving = false
  notice: Notice = { text: '', failed: false }
  draft?: SaveRecord

  constructor(
    private readonly session: Session,
    private readonly service: Pick<SaveService, 'put' | 'transfer'>,
    private revision: number,
    private readonly update: (notice: Notice) => void,
    private readonly expedition?: ExpeditionRecord,
  ) {}

  change() {
    this.dirtyAt ||= performance.now()
  }

  tick(now: number) {
    if (this.running) return
    if ((this.dirtyAt && now - this.dirtyAt >= CHANGE_DELAY) || now - this.lastAttempt >= AUTOSAVE) void this.flush()
  }

  flush(): Promise<boolean> {
    if (this.leaving) return this.tail.then(revision => revision !== undefined)
    return this.commit(this.session.snapshot(), (record, expected) => this.service.put(record, expected))
      .then(revision => revision !== undefined)
  }

  /** Archive the source and advance the current checkpoint together. */
  transfer(next: Session, expedition: ExpeditionRecord): Promise<number | undefined> {
    if (this.leaving) return Promise.resolve(undefined)
    const arrival = next.snapshot()
    this.leaving = true
    return this.commit(this.session.snapshot(), (departure, expected) =>
      this.service.transfer(makeRecord(arrival, departure.revision, expedition), departure, expected)).then(revision => {
      if (revision === undefined) this.leaving = false
      return revision
    })
  }

  /** Replace the active island only after its new world and chart are stored together. */
  replace(next: Session, expedition: ExpeditionRecord): Promise<number | undefined> {
    if (this.leaving) return Promise.resolve(undefined)
    this.leaving = true
    return this.commit(next.snapshot(), (record, expected) => this.service.put(record, expected), expedition, false).then(revision => {
      if (revision === undefined) this.leaving = false
      return revision
    })
  }

  private commit(snapshot: SessionData, write: (record: SaveRecord, expected: number) => Promise<void>,
    expedition = this.expedition, keepDraft = true) {
    this.dirtyAt = 0
    this.lastAttempt = performance.now()
    this.running++
    this.set({ text: 'Speichert …', failed: false })
    this.tail = this.tail.then(async () => {
      const record = makeRecord(snapshot, this.revision + 1, expedition)
      try {
        await write(record, this.revision)
        this.revision = record.revision
        this.draft = undefined
        if (this.running === 1) this.set({ text: 'Gespeichert', failed: false })
        return record.revision
      } catch (error) {
        if (keepDraft) this.draft = record
        const detail = error instanceof Error && error.name === 'Error' ? error.message : 'Der Browserspeicher ist nicht verfügbar.'
        if (this.running === 1) this.set({ text: `Speichern fehlgeschlagen. ${detail}`, failed: true })
        return undefined
      } finally {
        this.running--
      }
    })
    return this.tail
  }

  private set(notice: Notice) {
    this.notice = notice
    this.update(notice)
  }
}
