import { AtlasMeshBuilder, type AtlasMesh } from 'slop3.js/voxel/atlas-mesh'
import { GreedyFaces } from 'slop3.js/voxel/greedy'
import { Block } from './block-ids'
import { blocks } from '../blocks/catalog'
import { cellCoordinates, cellIndex, inBounds, MAX_ISLAND_WIDTH } from './grid'
import type { Vec3 } from './grid'
import { CONSTRUCTION_TILE as SIZE } from './construction-tiles'
import { miningSurfaces } from './mesh/details'
import { planterOffset } from './potted-plants'
import { ATLAS_TILES, faceTile } from './tiles'

export type { AtlasMesh as ConstructionMesh } from 'slop3.js/voxel/atlas-mesh'

const signs = [-1, 1] as const
const axes = [0, 1, 2] as const
const faceShades = [.81, .94, .66, 1, .88, .96]

/** Combine exposed faces of equal material while preserving thinner parts and roof slopes. */
export function constructionMesh(coord: Vec3, payload: Float64Array, palette: Uint8Array): AtlasMesh {
  const origin: Vec3 = [coord[0] * SIZE, coord[1] * SIZE, coord[2] * SIZE]
  const cells = new Map<number, number>()
  for (let i = 0; i < payload.length; i += 2) cells.set(payload[i], payload[i + 1])
  const read = (x: number, y: number, z: number) => inBounds(x, y, z, MAX_ISLAND_WIDTH)
    ? cells.get(cellIndex(x, y, z)) ?? Block.Air : Block.Air

  const mesh = new AtlasMeshBuilder(palette, ATLAS_TILES)
  const faces = new GreedyFaces(SIZE)
  for (const [index, id] of cells) {
    const [x, y, z] = cellCoordinates(index)
    const local: Vec3 = [x - origin[0], y - origin[1], z - origin[2]]
    if (local.some(value => value < 0 || value >= SIZE)) continue
    const kind = blocks[id].render
    if ((kind !== 'opaque' && kind !== 'foliage') || planterOffset(id, x, y, z, read)) {
      const { land } = miningSurfaces(id, [x, y, z], read)
      if (land) mesh.surface(land, local)
      continue
    }
    for (const axis of axes) {
      for (const direction of signs) {
        const nx = x + (axis === 0 ? direction : 0), ny = y + (axis === 1 ? direction : 0), nz = z + (axis === 2 ? direction : 0)
        const other = read(nx, ny, nz)
        if ((blocks[other]?.occludes || (kind === 'foliage' && other === id)) && !planterOffset(other, nx, ny, nz, read)) continue
        faces.add(local, axis, direction, faceTile(id, axis === 1 ? direction : 0))
      }
    }
  }
  faces.flush(quad => mesh.quad(quad, faceShades[quad.face] * .9))
  return mesh.pack()
}
