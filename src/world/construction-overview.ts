import { Block } from './block-ids'
import { blocks } from '../blocks/catalog'
import { cellCoordinates, cellIndex, inBounds, MAX_ISLAND_WIDTH } from './grid'
import type { Vec3 } from './grid'
import { CONSTRUCTION_TILE as SIZE } from './construction-tiles'
import { miningSurfaces } from './mesher'
import { planterOffset } from './potted-plants'
import type { SurfaceMesh } from './mesher'
import { ATLAS_SIZE, ATLAS_TILES, TILE_STRIDE, faceTile } from './tiles'

export interface ConstructionMesh {
  positions: Float32Array<ArrayBuffer>
  normals: Int8Array<ArrayBuffer>
  colors: Uint8Array<ArrayBuffer>
  tiles: Uint16Array<ArrayBuffer>
  shades: Uint8Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
}

const signs = [-1, 1] as const
const axes = [0, 1, 2] as const
const faceShades = [.81, .94, .66, 1, .88, .96]

function rectangle(mask: Uint16Array, x: number, y: number, value: number) {
  let width = 1, height = 1
  while (x + width < SIZE && mask[y * SIZE + x + width] === value) width++
  rows: while (y + height < SIZE) {
    const start = (y + height) * SIZE + x
    for (let i = 0; i < width; i++) if (mask[start + i] !== value) break rows
    height++
  }
  for (let row = y; row < y + height; row++) mask.fill(0, row * SIZE + x, row * SIZE + x + width)
  return [width, height]
}

/** Combine exposed faces of equal material while preserving thinner parts and roof slopes. */
export function constructionMesh(coord: Vec3, payload: Float64Array, palette: Uint8Array): ConstructionMesh {
  const origin: Vec3 = [coord[0] * SIZE, coord[1] * SIZE, coord[2] * SIZE]
  const cells = new Map<number, number>()
  for (let i = 0; i < payload.length; i += 2) cells.set(payload[i], payload[i + 1])
  const read = (x: number, y: number, z: number) => inBounds(x, y, z, MAX_ISLAND_WIDTH)
    ? cells.get(cellIndex(x, y, z)) ?? Block.Air : Block.Air

  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = []
  const tiles: number[] = [], shades: number[] = []
  const planes = new Map<number, Uint16Array>()
  const planeSize = SIZE + 1
  const addVertex = (point: Vec3, normal: Vec3, tile: number, shade: number) => {
    positions.push(...point)
    normals.push(...normal)
    tiles.push(tile)
    shades.push(Math.round(shade * 255))
    for (let c = 0; c < 3; c++) colors.push(Math.round(palette[tile * 3 + c] * shade))
  }
  const detail = (shape: SurfaceMesh, at: Vec3) => {
    const base = positions.length / 3
    for (let i = 0; i < shape.positions.length / 3; i++) {
      const p = i * 3
      const u = Math.floor(shape.uv[i * 2] * ATLAS_SIZE / TILE_STRIDE)
      const v = Math.floor((1 - shape.uv[i * 2 + 1]) * ATLAS_SIZE / TILE_STRIDE)
      addVertex([at[0] + shape.positions[p], at[1] + shape.positions[p + 1], at[2] + shape.positions[p + 2]],
        [shape.normals[p], shape.normals[p + 1], shape.normals[p + 2]], v * ATLAS_TILES + u, shape.colors[p] / 255)
    }
    for (const index of shape.indices) indices.push(base + index)
  }

  for (const [index, id] of cells) {
    const [x, y, z] = cellCoordinates(index)
    const local: Vec3 = [x - origin[0], y - origin[1], z - origin[2]]
    if (local.some(value => value < 0 || value >= SIZE)) continue
    const kind = blocks[id].render
    if ((kind !== 'opaque' && kind !== 'foliage') || planterOffset(id, x, y, z, read)) {
      const { land } = miningSurfaces(id, [x, y, z], read)
      if (land) detail(land, local)
      continue
    }
    for (const axis of axes) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3
      for (const direction of signs) {
        const nx = x + (axis === 0 ? direction : 0), ny = y + (axis === 1 ? direction : 0), nz = z + (axis === 2 ? direction : 0)
        const other = read(nx, ny, nz)
        if ((blocks[other]?.occludes || (kind === 'foliage' && other === id)) && !planterOffset(other, nx, ny, nz, read)) continue
        const face = axis * 2 + Number(direction > 0)
        const plane = face * planeSize + local[axis] + Number(direction > 0)
        let mask = planes.get(plane)
        if (!mask) planes.set(plane, mask = new Uint16Array(SIZE ** 2))
        mask[local[v] * SIZE + local[u]] = 1 + faceTile(id, axis === 1 ? direction : 0)
      }
    }
  }

  for (const [plane, mask] of planes) {
    const face = Math.floor(plane / planeSize), axis = Math.floor(face / 2)
    const u = (axis + 1) % 3, v = (axis + 2) % 3
    const positive = face % 2 === 1
    const normal: Vec3 = [0, 0, 0]
    normal[axis] = positive ? 1 : -1
    for (let t = 0; t < SIZE; t++) {
      for (let s = 0; s < SIZE; s++) {
        const value = mask[t * SIZE + s]
        if (!value) continue
        const [w, h] = rectangle(mask, s, t, value)
        const base = positions.length / 3
        for (const [du, dv] of [[0, 0], [w, 0], [w, h], [0, h]]) {
          const point: Vec3 = [0, 0, 0]
          point[axis] = plane % planeSize
          point[u] = s + du
          point[v] = t + dv
          addVertex(point, normal, value - 1, faceShades[face] * .9)
        }
        if (positive) indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
        else indices.push(base, base + 2, base + 1, base, base + 3, base + 2)
      }
    }
  }
  return { positions: new Float32Array(positions), normals: new Int8Array(normals),
    colors: new Uint8Array(colors), tiles: new Uint16Array(tiles), shades: new Uint8Array(shades), indices: new Uint32Array(indices) }
}
