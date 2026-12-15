import { Publication } from 'slop3.js/render/publication'
import type { SectionMesh } from './mesher'
import type { Column } from './world'

type Replacement = { revision: number; sections: readonly SectionMesh[] }

/** Only already visible neighbours need to wait for each other when a seam opens. */
export class MeshPublication {
  private readonly queue: Publication<Column, readonly SectionMesh[]>

  constructor(publish: (x: number, z: number, sections: readonly SectionMesh[]) => void) {
    this.queue = new Publication((column, sections) => publish(column.x, column.z, sections))
  }

  waiting(column: Column) { return this.queue.waiting(column) }
  join(columns: readonly Column[]) { this.queue.join(columns.filter(column => column.meshed >= 0)) }
  accept(column: Column, { revision, sections }: Replacement) { this.queue.accept(column, revision, sections) }
  unload(column: Column) { this.queue.unload(column) }
}
