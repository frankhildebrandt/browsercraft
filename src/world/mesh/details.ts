import { blocks } from '../../blocks/catalog'
import { unitBox } from '../../blocks/geometry'
import { doorStates } from '../construction'
import { doorAt } from '../doors'
import type { BlockReader, Vec3 } from '../grid'
import { planterOffset, pottedPlantShapes } from '../potted-plants'
import { torchMount } from '../torch-mount'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile, forageTile, treeSpriteTile } from '../tiles'
import { architectureMesh } from './architecture'
import { hidesFace } from './occlusion'
import { SurfaceBuffer, UV } from './surface-buffer'
import { torchMesh } from './torch'

/** Crossed, double-sided geometry for small, walkable plants and drops. */
function spriteMesh(target: SurfaceBuffer, x: number, y: number, z: number, tile: number, low: number, high: number, height: number) {
  const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
  const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
  for (const direction of [1, -1]) {
    const startZ = direction > 0 ? low : high
    const endZ = direction > 0 ? high : low
    const corners = [[low, 0, startZ], [high, 0, endZ], [high, height, endZ], [low, height, startZ]]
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
  const block = blocks[id]
  const offset = planterOffset(id, x, y, z, read)
  if (offset) {
    for (const part of pottedPlantShapes(id, offset)) land.cuboid(x, y - base, z, part, ([, dy]) => faceTile(id, dy))
    return
  }
  switch (block.render) {
    case 'forage':
    case 'tree-sprite': {
      const [[low], [high, height]] = (block.sprite ?? block.box)!
      const tile = block.render === 'forage' ? forageTile(id) : treeSpriteTile(id)
      return spriteMesh(land, x, y - base, z, tile, low, high, height)
    }
    case 'torch': return torchMesh(land, [x, y - base, z], id, block.mountedModel!(torchMount(id, cell, read)))
    case 'architecture': return architectureMesh(land, glass, cell, base, id, read)
    case 'furniture': {
      const parts = block.parts
      if (parts) {
        for (const part of parts) land.cuboid(x, y - base, z, part, ([dx, dy, dz]) => faceTile(id, dy, dx, dz))
        return
      }
      const box = block.box!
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
  if ((kind === 'opaque' || kind === 'foliage') && !planterOffset(id, x, y, z, read)) {
    land.cuboid(0, 0, 0, unitBox, normal => {
      const neighbor = at(normal[0], normal[1], normal[2])
      if (planterOffset(neighbor, normal[0], normal[1], normal[2], at) ||
          (!hidesFace(neighbor, normal) && !(kind === 'foliage' && neighbor === id))) {
        return faceTile(id, normal[1])
      }
    })
  } else if (kind) detailMesh(land, glass, [0, 0, 0], 0, id, at)
  return { land: land.pack(), glass: glass.pack() }
}
