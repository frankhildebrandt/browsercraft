import { entryOf, parseRecord } from './save-record'
import type { SaveRecord, WorldEntry } from './save-record'

const STORE = 'worlds'
const DATABASE = 'wuerfelwild'

export class SaveService {
  private connection?: Promise<IDBDatabase>
  private tail: Promise<unknown> = Promise.resolve()

  constructor(private readonly factory?: IDBFactory) {}

  async list(): Promise<WorldEntry[]> {
    const db = await this.database()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE)
      const cursor = transaction.objectStore(STORE).openCursor()
      const worlds: WorldEntry[] = []
      cursor.onsuccess = () => {
        const current = cursor.result
        if (!current) return
        worlds.push(entryOf(current.key, current.value))
        current.continue()
      }
      transaction.oncomplete = () => resolve(worlds.sort((a, b) => b.updated - a.updated))
      transaction.onabort = () => reject(transaction.error ?? new Error('Welten konnten nicht gelesen werden.'))
    })
  }

  async load(id: string): Promise<SaveRecord> {
    const db = await this.database()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE)
      const request = transaction.objectStore(STORE).get(id)
      transaction.oncomplete = () => {
        try {
          if (request.result === undefined) throw new Error('Diese Welt wurde nicht gefunden.')
          resolve(parseRecord(request.result, id))
        } catch (error) {
          reject(error)
        }
      }
      transaction.onabort = () => reject(transaction.error ?? new Error('Die Welt konnte nicht gelesen werden.'))
    })
  }

  put(record: SaveRecord, expected: number): Promise<void> {
    const save = this.tail.then(() => this.write(record, expected))
    this.tail = save.catch(() => undefined)
    return save
  }

  private async write(record: SaveRecord, expected: number): Promise<void> {
    parseRecord(record, record.id)
    const db = await this.database()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite')
      const store = transaction.objectStore(STORE)
      const read = store.get(record.id)
      let failure: unknown
      read.onsuccess = () => {
        try {
          const revision = read.result === undefined ? 0 : parseRecord(read.result, record.id).revision
          if (revision !== expected) throw new Error('Die Welt wurde in einem anderen Tab geändert. Diese Sitzung kann den neueren Stand nicht überschreiben.')
          store.put(record, record.id)
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Speichern wurde abgebrochen.'))
    })
  }

  private database(): Promise<IDBDatabase> {
    this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const factory = this.factory ?? globalThis.indexedDB
      if (!factory) throw new Error('IndexedDB ist in diesem Browser nicht verfügbar.')
      const request = factory.open(DATABASE, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => {
          db.close()
          this.connection = undefined
        }
        db.onclose = () => { this.connection = undefined }
        resolve(db)
      }
      request.onerror = () => reject(request.error ?? new Error('Der Browserspeicher konnte nicht geöffnet werden.'))
      request.onblocked = () => reject(new Error('Ein anderer Tab blockiert den Browserspeicher.'))
    }).catch(error => {
      this.connection = undefined
      throw error
    })
    return this.connection
  }
}
