import { trailKey } from './graded-trail'
import { chunkOf, columnKey, type Vec3 } from './grid'
import type { PrefabColumn } from './prefabs/prefab-column'

interface TrailFixture { readonly base: Vec3; readonly stack: readonly number[] }

/** Store sparse scenery by column and expose the same voxels to the terrain overview. */
export class TrailFixtures {
  private readonly fixtures = new Map<number, TrailFixture>()
  private readonly columns = new Map<string, TrailFixture[]>()

  has(x: number, z: number) { return this.fixtures.has(trailKey(x, z)) }
  topAt(x: number, z: number): Vec3 | undefined {
    const fixture = this.fixtures.get(trailKey(x, z))
    if (fixture) return [x, fixture.base[1] + fixture.stack.length, z]
  }
  at(chunk: string): readonly TrailFixture[] { return this.columns.get(chunk) ?? [] }

  protected add(base: Vec3, stack: readonly number[]) {
    const [x, , z] = base
    const chunk = columnKey(chunkOf(x), chunkOf(z))
    const fixture = { base, stack }
    this.fixtures.set(trailKey(x, z), fixture)
    const list = this.columns.get(chunk)
    if (list) list.push(fixture)
    else this.columns.set(chunk, [fixture])
  }

  private *blocks(fixtures: Iterable<TrailFixture>): IterableIterator<[Vec3, number]> {
    for (const { base: [x, y, z], stack } of fixtures) {
      for (const [i, block] of stack.entries()) yield [[x, y + i + 1, z], block]
    }
  }

  overview() { return this.blocks(this.fixtures.values()) }

  stamp(column: PrefabColumn, chunk: string) {
    for (const [[x, y, z], block] of this.blocks(this.at(chunk))) column.write(x, y, z, block)
  }
}
