import { blocks } from '../blocks/catalog'
import { architectureStates } from './architecture-blocks'
import { Block } from './block-ids'
import type { BlockReader, Vec3 } from './grid'
import { detailMesh } from './mesh/details'
import { hidesFace } from './mesh/occlusion'
import { FACES, SurfaceBuffer } from './mesh/surface-buffer'
import type { SurfaceMesh } from './mesh/surface-buffer'
import type { PrefabOrigin } from './prefabs/island/prefab-dice'
import { canvasExtent } from './prefabs/island/parts/titanic/canvas'
import { Lighter } from './prefabs/island/parts/titanic/berth'
import { BOW, funnelStations } from './prefabs/island/parts/titanic/frame'
import { linerAfloat, lightersAlongside } from './prefabs/island/parts/titanic/liner'
import { FUNNEL_TOP, funnelRake } from './prefabs/island/parts/titanic/machinery-plan'
import { faceTile } from './tiles'
import { isWater } from './water-level'

/** Brightness of plating against the baked face shade, matching the weathered faces of the moored ship. */
const WEATHERED = .8
/** The fourth funnel only ventilates, so a ship under way smokes from the forward three. */
const WORKING_FUNNELS = 3
const [MIN_X, MIN_Y, MIN_S] = canvasExtent.min
const size = canvasExtent.size
const detailed = new Set(['forage', 'tree-sprite', 'torch', 'architecture', 'furniture'])

/**
 * The ship as a model that can leave her berth. Cells lie in her own frame around the point amidships on the
 * waterline: +X to starboard, Y above the waterline block and the bow to -Z, each cell reaching from its coordinates
 * one block further.
 */
export interface LinerModel {
  readonly land?: SurfaceMesh
  readonly glass?: SurfaceMesh
  /** Crowns of the funnels that smoke under way. */
  readonly funnels: readonly Vec3[]
  /** The water she displaces: for every row of cells along Z the first and the last cell of her waterline. */
  readonly waterline: readonly WaterlineRow[]
  /** The water under the coal lighters of a coaling port, which cast off with her, as rows like her waterline. */
  readonly alongside: readonly WaterlineRow[]
}

export type WaterlineRow = readonly [z: number, port: number, starboard: number]

const address = (x: number, y: number, z: number) => x - MIN_X + size[0] * (z - BOW - MIN_S + size[2] * (y - MIN_Y))

const inside = (x: number, y: number, z: number) => x >= MIN_X && x < MIN_X + size[0] && y >= MIN_Y && y < MIN_Y + size[1] &&
  z >= BOW + MIN_S && z < BOW + MIN_S + size[2]

const OPEN = 1
const IN_SIGHT = 2

/**
 * Mark the open space around the ship and what stands in it. A look along each axis from either side passes cells
 * as {@link OPEN} until a block hides what lies behind it or a pane closes a room, and everything it meets on the way
 * is {@link IN_SIGHT}. Rooms, machinery and the inside of the plating stay out of the model.
 */
function surveyOutside(read: BlockReader) {
  const marks = new Uint8Array(size[0] * size[1] * size[2])
  const origin: Vec3 = [MIN_X, MIN_Y, BOW + MIN_S]
  const cell: Vec3 = [0, 0, 0]
  for (const axis of [0, 1, 2] as const) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3
    for (let a = 0; a < size[u]; a++) for (let b = 0; b < size[v]; b++) for (const step of [1, -1]) {
      cell[u] = origin[u] + a
      cell[v] = origin[v] + b
      for (let i = step > 0 ? 0 : size[axis] - 1; i >= 0 && i < size[axis]; i += step) {
        cell[axis] = origin[axis] + i
        const id = read(...cell)
        if (blocks[id].occludes) break
        marks[address(...cell)] |= IN_SIGHT
        if (architectureStates.get(id)?.block.design.glass) break
        marks[address(...cell)] |= OPEN
      }
    }
  }
  return marks
}

/** The rows of cells her hull fills in the layer of the water surface. */
function waterline(read: BlockReader) {
  const rows: WaterlineRow[] = []
  for (let z = BOW + MIN_S; z < BOW + MIN_S + size[2]; z++) {
    let port = Infinity, starboard = -Infinity
    for (let x = MIN_X; x < MIN_X + size[0]; x++) {
      if (read(x, 0, z) === Block.Air) continue
      port = Math.min(port, x)
      starboard = Math.max(starboard, x)
    }
    if (port <= starboard) rows.push([z, port, starboard])
  }
  return rows
}

/** The rows of cells that the coal lighters at `stations` fill beside her. */
const lighterRows = (stations: readonly number[]) => stations.flatMap(station =>
  Array.from({ length: Lighter.length }, (_, row): WaterlineRow => [BOW + station + row, Lighter.inboard, Lighter.outboard]))

type Outside = (x: number, y: number, z: number) => boolean

/** The faces of a block of plating that look into the open. */
function plate(land: SurfaceBuffer, id: number, x: number, y: number, z: number, outside: Outside) {
  for (const { normal, vertices, shade } of FACES) {
    const [dx, dy, dz] = normal
    if (outside(x + dx, y + dy, z + dz)) land.face([x, y, z], vertices, normal, faceTile(id, dy, dx, dz), shade * WEATHERED)
  }
}

/** The faces of a see-through cube, such as a pane, that no neighbour hides. */
function cube(land: SurfaceBuffer, id: number, x: number, y: number, z: number, read: BlockReader) {
  for (const { normal, vertices, shade } of FACES) {
    const [dx, dy, dz] = normal
    if (!hidesFace(read(x + dx, y + dy, z + dz), normal)) land.face([x, y, z], vertices, normal, faceTile(id, dy, dx, dz), shade * WEATHERED)
  }
}

/** Mesh the outside of the liner that lies at the berth `origin`, with the textures and block shapes of the ship. */
export function linerModel(origin: PrefabOrigin): LinerModel {
  const canvas = linerAfloat(origin)
  const read: BlockReader = (x, y, z) => {
    const id = canvas.get(x, y, z - BOW)
    return id === undefined || isWater(id) ? Block.Air : id
  }
  const marks = surveyOutside(read)
  const outside: Outside = (x, y, z) => !inside(x, y, z) || (marks[address(x, y, z)] & OPEN) !== 0
  const land = new SurfaceBuffer(), glass = new SurfaceBuffer()
  for (let y = MIN_Y; y < MIN_Y + size[1]; y++) for (let z = BOW + MIN_S; z < BOW + MIN_S + size[2]; z++) {
    for (let x = MIN_X; x < MIN_X + size[0]; x++) {
      const id = read(x, y, z)
      if (id === Block.Air) continue
      if (blocks[id].occludes) plate(land, id, x, y, z, outside)
      else if (!marks[address(x, y, z)]) continue
      else if (detailed.has(blocks[id].render)) detailMesh(land, glass, [x, y, z], 0, id, read)
      else cube(land, id, x, y, z, read)
    }
  }
  const funnels = funnelStations.slice(0, WORKING_FUNNELS)
    .map((station): Vec3 => [0, FUNNEL_TOP, BOW + station + funnelRake(FUNNEL_TOP - 1)])
  return { land: land.pack(), glass: glass.pack(), funnels, waterline: waterline(read), alongside: lighterRows(lightersAlongside(origin)) }
}
