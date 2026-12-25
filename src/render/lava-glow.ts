import { blocks } from '../blocks/catalog'
import { lavaLight } from '../blocks/light'
import { columnVoxel } from '../world/column-voxels'
import { AREA, SIZE } from '../world/grid'
import { isLava } from '../world/lava-level'
import type { Column, World } from '../world/world'
import type { FieldSource } from './light-field-request'
import { lightPasses } from './light-paths'

/** Light loses one level per block, so one source in three blocks each way still reads as an even glow. */
const SPACING = 3
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

const lava = Uint8Array.from(blocks, (_, id) => Number(isLava(id)))

type LoadedColumn = Column & { data: NonNullable<Column['data']> }
interface Glow { readonly revision: number; readonly sources: readonly FieldSource[] }

const isLoaded = (column: Column): column is LoadedColumn => column.data !== undefined
const isOpen = (id: number) => lightPasses(id) && !lava[id]

/** Lakes shine from their surface and falls from their sides. Lava enclosed by lava or rock stays out. */
function shines(column: LoadedColumn, x: number, y: number, z: number) {
  if (x % SPACING === 1 && z % SPACING === 1 && isOpen(columnVoxel(column, x, y + 1, z))) return true
  return y % SPACING === 0 && SIDES.some(([dx, dz]) => {
    const nx = x + dx, nz = z + dz
    return nx >= 0 && nz >= 0 && nx < SIZE && nz < SIZE && isOpen(columnVoxel(column, nx, y, nz))
  })
}

function survey(column: LoadedColumn): FieldSource[] {
  const sources: FieldSource[] = []
  for (const [cy, cells] of [[0, column.data] as const, ...column.sections]) {
    for (let index = 0; index < cells.length; index++) {
      if (!lava[cells[index]]) continue
      const x = index % SIZE, z = Math.floor(index % AREA / SIZE), y = cy * SIZE + Math.floor(index / AREA)
      if (shines(column, x, y, z)) sources.push({ cell: [column.x * SIZE + x, y, column.z * SIZE + z], light: lavaLight })
    }
  }
  return sources
}

/** Let lava light its surroundings through the terrain light field. Unchanged columns keep their sources. */
export class LavaGlow {
  private readonly glows = new WeakMap<Column, Glow>()

  sources(world: World): FieldSource[] {
    return Array.from(world.columns.values()).filter(isLoaded).flatMap(column => this.of(column))
  }

  private of(column: LoadedColumn) {
    let glow = this.glows.get(column)
    if (glow?.revision !== column.revision) {
      glow = { revision: column.revision, sources: survey(column) }
      this.glows.set(column, glow)
    }
    return glow.sources
  }
}
