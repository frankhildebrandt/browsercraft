import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'

/** Length of one level stretch before everything in front of it sits a block lower. */
const STRETCH = 7

/** How far a row has sunk towards the nose. */
export const sinkAt = (z: number) => Math.max(0, Math.floor((z + STRETCH - 1) / STRETCH))

/** Whether a row is the first one after a drop, where floors need a half-height tread. */
export const isDrop = (z: number) => sinkAt(z) > sinkAt(z - 1)

/** Draws a machine as if it stood level while its nose sinks over the edge, one block every stretch. */
export class TiltedBuilder implements Pick<PrefabBuilder, 'rotation' | 'box' | 'cell' | 'bed' | 'treasure'> {
  constructor(private readonly base: PrefabBuilder) {}

  get rotation() { return this.base.rotation }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) {
    const last = Math.max(z0, z1)
    for (let from = Math.min(z0, z1), z = from; z <= last; z++) {
      if (z < last && sinkAt(z + 1) === sinkAt(z)) continue
      this.base.box(x0, y0 - sinkAt(z), from, x1, y1 - sinkAt(z), z, block)
      from = z + 1
    }
  }

  cell(x: number, y: number, z: number, block: number) { this.box(x, y, z, x, y, z, block) }

  treasure(...[x, y, z, loot]: Parameters<PrefabBuilder['treasure']>) { this.base.treasure(x, y - sinkAt(z), z, loot) }

  bed(x: number, y: number, z: number, facing: number) { this.base.bed(x, y - sinkAt(z), z, facing) }
}
