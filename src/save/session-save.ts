import type { Session } from '../game/session'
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
  private tail: Promise<boolean> = Promise.resolve(true)
  notice: Notice = { text: '', failed: false }
  draft?: SaveRecord

  constructor(
    private readonly session: Session,
    private readonly service: SaveService,
    private revision: number,
    private readonly update: (notice: Notice) => void,
  ) {}

  change() {
    this.dirtyAt ||= performance.now()
  }

  tick(now: number) {
    if (this.running) return
    if ((this.dirtyAt && now - this.dirtyAt >= CHANGE_DELAY) || now - this.lastAttempt >= AUTOSAVE) void this.flush()
  }

  flush(): Promise<boolean> {
    const snapshot = this.session.snapshot()
    this.dirtyAt = 0
    this.lastAttempt = performance.now()
    this.running++
    this.set({ text: 'Speichert …', failed: false })
    this.tail = this.tail.then(async () => {
      const record = makeRecord(snapshot, this.revision + 1)
      try {
        await this.service.put(record, this.revision)
        this.revision = record.revision
        this.draft = undefined
        if (this.running === 1) this.set({ text: 'Gespeichert', failed: false })
        return true
      } catch (error) {
        this.draft = record
        const detail = error instanceof Error && error.name === 'Error' ? error.message : 'Der Browserspeicher ist nicht verfügbar.'
        if (this.running === 1) this.set({ text: `Speichern fehlgeschlagen. ${detail}`, failed: true })
        return false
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
