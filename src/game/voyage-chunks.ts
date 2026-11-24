import { ChunkManager, type ChunkSink } from '../world/chunk-manager'
import { columnKey } from '../world/grid'
import type { SectionMesh } from '../world/mesher'
import type { World } from '../world/world'

/** Prepare a small landing area in workers while the renderer still shows the departing island. */
export class VoyageChunks implements ChunkSink {
  private readonly staged = new Map<string, { x: number; z: number; sections: readonly SectionMesh[] }>()
  private readonly chunks: ChunkManager
  private target?: ChunkSink
  private fail?: (error: string) => void
  private canceled = false

  constructor(private readonly world: World, timing?: (ms: number) => void) {
    this.chunks = new ChunkManager(world, this, error => {
      if (this.fail) this.fail(error)
      else this.cancel()
    }, undefined, timing)
    this.chunks.update(world.dock.position, 2)
  }

  attach(target: ChunkSink, fail: (error: string) => void) {
    if (this.canceled) return
    this.target = target
    this.fail = fail
    for (const { x, z, sections } of this.staged.values()) target.setColumn(x, z, sections)
    this.staged.clear()
    return this.chunks
  }

  update() {
    if (!this.target && !this.canceled) this.chunks.update(this.world.dock.position, 2)
  }

  setColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    if (this.target) this.target.setColumn(x, z, sections)
    else this.staged.set(columnKey(x, z), { x, z, sections })
  }

  appendColumn(x: number, z: number, sections: readonly SectionMesh[]) {
    if (this.target) this.target.appendColumn?.(x, z, sections)
    else {
      const previous = this.staged.get(columnKey(x, z))
      if (previous) previous.sections = [...previous.sections, ...sections]
    }
  }

  removeColumn(x: number, z: number) {
    if (this.target) this.target.removeColumn(x, z)
    else this.staged.delete(columnKey(x, z))
  }

  cancel() {
    if (this.target || this.canceled) return
    this.canceled = true
    this.chunks.dispose()
    this.staged.clear()
    // A replacement manager must publish any geometry that was only staged here.
    for (const column of this.world.columns.values()) column.meshed = -1
  }
}
