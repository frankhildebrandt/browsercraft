import { SnapshotReceiver, SnapshotSender, type Snapshots } from 'slop3.js/render/snapshots'
import { columnBuffers, type ColumnVoxels } from './column-voxels'
import type { Column, World } from './world'

const MAX_COLUMNS = 36
const MAX_BYTES = 16 * 1024 * 1024

export type MeshSnapshots = Snapshots<ColumnVoxels>

/** Only copy new column revisions, preserving empty neighbour slots in the worker payload. */
export class MeshSnapshotSender {
  private readonly sender = new SnapshotSender(MAX_COLUMNS, MAX_BYTES)

  prepare(world: World, columns: (Column | undefined)[]) {
    return this.sender.prepareFrom(columns, source => source?.data ? source.revision : undefined,
      source => world.meshData(source!.x, source!.z)!, columnBuffers)
  }
}

export class MeshSnapshotReceiver extends SnapshotReceiver<ColumnVoxels> {}
