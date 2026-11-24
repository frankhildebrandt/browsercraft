import { columnBuffers, type ColumnVoxels } from './column-voxels'
import type { Column, World } from './world'

const MAX_COLUMNS = 36
const MAX_BYTES = 16 * 1024 * 1024

export interface MeshSnapshot {
  revision: number
  column?: ColumnVoxels
}
export interface MeshSnapshots {
  snapshots: (MeshSnapshot | undefined)[]
  release: number[]
}

/** Track the immutable column revisions already held by one mesh worker. */
export class MeshSnapshotSender {
  private readonly remote = new Map<number, number>()
  private allocated = 0

  prepare(world: World, columns: (Column | undefined)[]): MeshSnapshots & { buffers: ArrayBuffer[] } {
    const buffers: ArrayBuffer[] = []
    const snapshots = columns.map(source => {
      if (!source?.data) return
      const { x, z, revision } = source
      const known = this.remote.get(revision)
      if (known !== undefined) {
        this.remote.delete(revision)
        this.remote.set(revision, known)
        return { revision }
      }
      const column = world.meshData(x, z)!
      const transfers = columnBuffers(column)
      const bytes = transfers.reduce((total, buffer) => total + buffer.byteLength, 0)
      buffers.push(...transfers)
      this.remote.set(revision, bytes)
      this.allocated += bytes
      return { revision, column }
    })
    const release: number[] = []
    for (const [revision, bytes] of this.remote) {
      if (this.remote.size <= MAX_COLUMNS && this.allocated <= MAX_BYTES) break
      this.remote.delete(revision)
      this.allocated -= bytes
      release.push(revision)
    }
    return { snapshots, release, buffers }
  }
}

export class MeshSnapshotReceiver {
  private readonly stored = new Map<number, ColumnVoxels>()

  resolve({ snapshots, release }: MeshSnapshots) {
    const columns = snapshots.map(snapshot => {
      if (!snapshot) return
      if (snapshot.column) {
        this.stored.set(snapshot.revision, snapshot.column)
        return snapshot.column
      }
      const column = this.stored.get(snapshot.revision)
      if (!column) throw new Error('Missing voxel snapshot for a mesh job.')
      return column
    })
    for (const revision of release) this.stored.delete(revision)
    return columns
  }
}
