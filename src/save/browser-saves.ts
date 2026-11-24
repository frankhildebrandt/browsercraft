import { SaveService } from './save-service'

export type SaveOperations = Pick<SaveService, 'list' | 'load' | 'loadIsland' | 'put' | 'transfer'>
type Operation = keyof SaveOperations
type Arguments<K extends Operation> = Parameters<SaveOperations[K]>
type Result<K extends Operation> = Awaited<ReturnType<SaveOperations[K]>>

export type SaveRequest = { [K in Operation]: { id: number; operation: K; args: Arguments<K> } }[Operation]
export type SaveReply = { id: number; ms: number } & ({ value: unknown } | { error: string })

interface Pending {
  operation: Operation
  resolve: (value: unknown) => void
  reject: (reason: Error) => void
}

/** Keep IndexedDB, record validation and recovery off the browser's render thread. */
export class BrowserSaves implements SaveOperations {
  private worker?: Worker
  private fallback?: SaveService
  private serial = 0
  private readonly pending = new Map<number, Pending>()

  constructor(private readonly timing: (operation: Operation, ms: number) => void) {}

  list() { return this.run('list') }
  load(...args: Arguments<'load'>) { return this.run('load', ...args) }
  loadIsland(...args: Arguments<'loadIsland'>) { return this.run('loadIsland', ...args) }
  put(...args: Arguments<'put'>) { return this.run('put', ...args) }
  transfer(...args: Arguments<'transfer'>) { return this.run('transfer', ...args) }

  private run<K extends Operation>(operation: K, ...args: Arguments<K>): Promise<Result<K>> {
    const worker = this.worker ?? this.openWorker()
    if (!worker) {
      const fallback = this.fallback ??= new SaveService()
      const fn = fallback[operation] as (...args: Arguments<K>) => Promise<Result<K>>
      return fn.apply(fallback, args)
    }
    return new Promise((resolve, reject) => {
      const id = ++this.serial
      this.pending.set(id, { operation, resolve: value => resolve(value as Result<K>), reject })
      try { worker.postMessage({ id, operation, args } as SaveRequest) }
      catch (error) { this.pending.delete(id); reject(error) }
    })
  }

  private openWorker() {
    if (this.fallback) return
    try {
      const worker = new Worker(new URL('./save.worker.ts', import.meta.url), { type: 'module' })
      this.worker = worker
      worker.onmessage = ({ data }: MessageEvent<SaveReply>) => {
        const request = this.pending.get(data.id)
        if (!request) return
        this.pending.delete(data.id)
        this.timing(request.operation, data.ms)
        if ('error' in data) request.reject(new Error(data.error))
        else request.resolve(data.value)
      }
      worker.onerror = worker.onmessageerror = () => {
        worker.terminate()
        this.worker = undefined
        const error = new Error('Der Hintergrunddienst für Spielstände wurde unterbrochen.')
        for (const request of this.pending.values()) request.reject(error)
        this.pending.clear()
      }
      return worker
    } catch {
      return undefined
    }
  }
}
