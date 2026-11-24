import { entryOf, parseRecord } from './save-record'
import type { SaveRecord, WorldEntry } from './save-record'
import { playableGenerator } from '../world/grid'
import { recoverIsland, regenerateIsland } from './regenerate-island'
import { GeneratedChestChecks } from './saved-chests'

const STORE = 'worlds'
const ISLANDS = 'visited-islands'
const DATABASE = 'wuerfelwild'
const DATABASE_VERSION = 8
type LoadedIsland = SaveRecord & { recovered?: true }

function upgradeIslands(store: IDBObjectStore) {
  const request = store.openCursor()
  request.onsuccess = () => {
    const cursor = request.result
    if (!cursor) return
    const id = Array.isArray(cursor.primaryKey) ? cursor.primaryKey[0] : cursor.primaryKey
    let record: SaveRecord
    try {
      record = parseRecord(cursor.value, String(id), true)
    } catch {
      cursor.continue()
      return
    }
    if (!playableGenerator(record.generator)) cursor.update(regenerateIsland(record))
    cursor.continue()
  }
}

export class SaveService {
  private connection?: Promise<IDBDatabase>
  private tail: Promise<unknown> = Promise.resolve()
  private readonly chestChecks = new GeneratedChestChecks()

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

  load(id: string): Promise<LoadedIsland> {
    return this.read(STORE, id, id, 'Diese Welt wurde nicht gefunden.')
  }

  loadIsland(id: string, code: string): Promise<LoadedIsland> {
    return this.read(ISLANDS, [id, code], id, 'Der Spielstand der Zielinsel wurde nicht gefunden.')
  }

  private async read(store: string, key: IDBValidKey, id: string, missing: string): Promise<LoadedIsland> {
    const db = await this.database()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(store, 'readwrite')
      const islands = transaction.objectStore(store)
      const request = islands.get(key)
      let loaded: LoadedIsland | undefined
      let failure: unknown
      request.onsuccess = () => {
        try {
          if (request.result === undefined) throw new Error(missing)
          try { loaded = this.parse(request.result, id) }
          catch {
            const replacement = recoverIsland(request.result, id)
            this.parse(replacement, id)
            islands.put(replacement, key)
            loaded = { ...replacement, recovered: true }
          }
        } catch (error) {
          failure = error
        }
      }
      transaction.oncomplete = () => loaded ? resolve(loaded) : reject(failure)
      transaction.onabort = () => reject(transaction.error ?? new Error('Die Welt konnte nicht gelesen werden.'))
    })
  }

  put(record: SaveRecord, expected: number): Promise<void> {
    return this.enqueue(() => this.write(record, expected))
  }

  transfer(arrival: SaveRecord, departure: SaveRecord, expected: number): Promise<void> {
    return this.enqueue(() => this.write(arrival, expected, departure))
  }

  private enqueue(write: () => Promise<void>): Promise<void> {
    const save = this.tail.then(write)
    this.tail = save.catch(() => undefined)
    return save
  }

  private async write(record: SaveRecord, expected: number, departure?: SaveRecord): Promise<void> {
    this.parse(record, record.id)
    const source = departure?.expedition?.current
    const destination = record.expedition?.current
    if (departure) {
      this.parse(departure, record.id)
      if (!source || !destination || source === destination || departure.revision !== record.revision ||
        !record.expedition?.islands.some(island => island.code === source)) throw new Error('Die Inselreise ist ungültig.')
    }
    const db = await this.database()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(departure ? [STORE, ISLANDS] : STORE, 'readwrite')
      const store = transaction.objectStore(STORE)
      const read = store.get(record.id)
      let failure: unknown
      read.onsuccess = () => {
        try {
          const revision = read.result === undefined ? 0 : this.parse(read.result, record.id).revision
          if (revision !== expected) throw new Error('Die Welt wurde in einem anderen Tab geändert. Diese Sitzung kann den neueren Stand nicht überschreiben.')
          if (departure && source && destination) {
            const islands = transaction.objectStore(ISLANDS)
            islands.put({ ...departure, expedition: undefined }, [record.id, source])
            islands.delete([record.id, destination])
          }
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

  private parse(value: unknown, id: string) { return parseRecord(value, id, false, this.chestChecks) }

  private database(): Promise<IDBDatabase> {
    this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const factory = this.factory ?? globalThis.indexedDB
      if (!factory) throw new Error('IndexedDB ist in diesem Browser nicht verfügbar.')
      const request = factory.open(DATABASE, DATABASE_VERSION)
      request.onupgradeneeded = ({ oldVersion }) => {
        if (oldVersion < 1) request.result.createObjectStore(STORE)
        if (oldVersion < 2) request.result.createObjectStore(ISLANDS)
        if (oldVersion > 0) {
          const transaction = request.transaction!
          upgradeIslands(transaction.objectStore(STORE))
          upgradeIslands(transaction.objectStore(ISLANDS))
        }
      }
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
