import { blocks } from '../../blocks/catalog'
import { blockBox, doorStates } from '../construction'
import { doorAt } from '../doors'
import type { BlockReader, Vec3 } from '../grid'
import { woodVariantOf } from '../wood-species'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, Tile, faceTile, forageTile } from '../tiles'
import { architectureMesh } from './architecture'
import { hidesFace } from './occlusion'
import { SurfaceBuffer, UV } from './surface-buffer'

const TORCH_PARTS = [
  { edge: .055, bottom: 0, top: .63, tile: Tile.Bark },
  { edge: .094, bottom: .54, top: .70, tile: Tile.Bedrock },
  { edge: .073, bottom: .70, top: .79, tile: Tile.Glow },
]

function torchMesh(target: SurfaceBuffer, x: number, y: number, z: number, id: number) {
  const wood = woodVariantOf(id)
  for (const { edge, bottom, top, tile } of TORCH_PARTS) {
    const surface = wood && tile === Tile.Bark ? faceTile(wood.boards, 0) : tile
    target.cuboid(x, y, z, [[.5 - edge, bottom, .5 - edge], [.5 + edge, top, .5 + edge]], () => surface)
  }
}

/** Crossed, double-sided geometry keeps a forage plant within its walkable voxel. */
function forageMesh(target: SurfaceBuffer, x: number, y: number, z: number, id: number) {
  const tile = forageTile(id)
  const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
  const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
  const low = .08, high = .92
  for (const direction of [1, -1]) {
    const startZ = direction > 0 ? low : high
    const endZ = direction > 0 ? high : low
    const corners = [[low, 0, startZ], [high, 0, endZ], [high, .86, endZ], [low, .86, startZ]]
    for (const side of [1, -1]) {
      const first = target.positions.length / 3
      for (let corner = 0; corner < 4; corner++) {
        const [px, py, pz] = corners[corner]
        target.positions.push(x + px, y + py, z + pz)
        target.normals.push(-direction * side, 0, side)
        target.colors.push(237, 237, 237)
        target.uv.push((u + UV[corner][0] * TILE_RESOLUTION) / ATLAS_SIZE,
          1 - (v + (1 - UV[corner][1]) * TILE_RESOLUTION) / ATLAS_SIZE)
      }
      if (side > 0) target.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
      else target.indices.push(first, first + 2, first + 1, first, first + 3, first + 2)
    }
  }
}

export function detailMesh(land: SurfaceBuffer, glass: SurfaceBuffer,
  cell: Vec3, base: number, id: number, read: BlockReader) {
  const [x, y, z] = cell
  switch (blocks[id].render) {
    case 'forage': return forageMesh(land, x, y - base, z, id)
    case 'torch': return torchMesh(land, x, y - base, z, id)
    case 'architecture': return architectureMesh(land, glass, cell, base, id, read)
    case 'furniture': {
      const box = blockBox(id)!
      const door = doorStates[id]
      const paired = door && doorAt(cell, read)?.paired
      land.cuboid(x, y - base, z, box, ([dx, dy, dz]) => {
        if (!door) return faceTile(id, dy)
        if (paired && dy === (door.upper ? -1 : 1)) return
        const panel = box[1][0] - box[0][0] < 1 ? dx : dz
        return panel ? faceTile(id, 0) : faceTile(door.kind.timber.boards, 0)
      })
    }
  }
}

/** Build the visible mining surfaces in the target cell's local coordinates. */
export function miningSurfaces(id: number, [x, y, z]: Vec3, read: BlockReader) {
  const kind = blocks[id]?.render
  const at: BlockReader = (dx, dy, dz) => read(x + dx, y + dy, z + dz)
  const land = new SurfaceBuffer(), glass = new SurfaceBuffer()
  if (kind === 'opaque' || kind === 'foliage') {
    land.cuboid(0, 0, 0, [[0, 0, 0], [1, 1, 1]], normal => {
      const neighbor = at(normal[0], normal[1], normal[2])
      if (!hidesFace(neighbor, normal) && !(kind === 'foliage' && neighbor === id)) return faceTile(id, normal[1])
    })
  } else if (kind) detailMesh(land, glass, [0, 0, 0], 0, id, at)
  return { land: land.pack(), glass: glass.pack() }
}
