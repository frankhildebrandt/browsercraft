import type { SectionMesh } from './mesher'
import type { Column } from './world'

type Replacement = { revision: number; sections: readonly SectionMesh[] }

/** Keep both sides of an edited chunk boundary closed until their replacement meshes are ready. */
export class MeshPublication {
  private readonly batches = new Map<Column, Set<Column>>()
  private readonly replacements = new Map<Column, Replacement>()

  constructor(private readonly publish: (x: number, z: number, sections: readonly SectionMesh[]) => void) {}

  waiting(column: Column) { return this.batches.has(column) }

  join(columns: readonly Column[]) {
    const visible = columns.filter(column => column.meshed >= 0)
    if (visible.length < 2) return
    const batch = new Set(visible)
    for (const column of visible) {
      for (const related of this.batches.get(column) ?? []) batch.add(related)
    }
    for (const column of batch) this.batches.set(column, batch)
  }

  accept(column: Column, replacement: Replacement) {
    const batch = this.batches.get(column)
    if (!batch) {
      this.publish(column.x, column.z, replacement.sections)
      return
    }
    this.replacements.set(column, replacement)
    this.flush(batch)
  }

  unload(column: Column) {
    const batch = this.batches.get(column)
    this.batches.delete(column)
    this.replacements.delete(column)
    if (!batch) return
    batch.delete(column)
    this.flush(batch)
  }

  private flush(batch: Set<Column>) {
    for (const column of batch) {
      if (this.replacements.get(column)?.revision !== column.revision) return
    }
    for (const column of batch) {
      const { sections } = this.replacements.get(column)!
      this.replacements.delete(column)
      this.batches.delete(column)
      this.publish(column.x, column.z, sections)
    }
  }
}
