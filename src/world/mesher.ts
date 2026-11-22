import { Block, blocks } from './blocks'
import { AREA, HEIGHT, SIZE, columnIndex, insideIsland } from './grid'
import { growGrass } from './grass-data'
import { noise } from './noise'
import { oceanBlock } from './ocean'
import { isWater, waterHeight } from './water-level'
import { waterCorner, waterDirection } from './water-surface'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile } from './tiles'

const FACES = [
  { normal: [-1, 0, 0], vertices: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: .81 },
  { normal: [1, 0, 0], vertices: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: .94 },
  { normal: [0, 0, -1], vertices: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: .88 },
  { normal: [0, 0, 1], vertices: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: .96 },
  { normal: [0, 1, 0], vertices: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1 },
  { normal: [0, -1, 0], vertices: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: .66 },
]
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]]

export interface SurfaceMesh {
  positions: Float32Array<ArrayBuffer>
  normals: Int8Array<ArrayBuffer>
  colors: Uint8Array<ArrayBuffer>
  uv: Float32Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
}
export interface WaterMesh extends SurfaceMesh { depth: Float32Array<ArrayBuffer>; flow: Float32Array<ArrayBuffer> }
export interface SectionMesh {
  y: number
  land?: SurfaceMesh
  water?: WaterMesh
  grass?: Float32Array<ArrayBuffer>
  campfires?: Uint8Array<ArrayBuffer>
}
type NeighborData = ReadonlyArray<Uint16Array | undefined>

function buffer() {
  return { positions: [] as number[], normals: [] as number[], colors: [] as number[], uv: [] as number[], indices: [] as number[] }
}

function pack(data: ReturnType<typeof buffer>): SurfaceMesh | undefined {
  if (!data.indices.length) return
  return {
    positions: new Float32Array(data.positions), normals: new Int8Array(data.normals),
    colors: new Uint8Array(data.colors), uv: new Float32Array(data.uv), indices: new Uint32Array(data.indices),
  }
}

function surrounding(read: Uint16Array, neighbors: NeighborData, x: number, y: number, z: number): number {
  if (y < 0) return Block.Base
  if (y >= HEIGHT) return Block.Air
  if ((x < 0 || x >= SIZE) && (z < 0 || z >= SIZE)) {
    const diagonal = 4 + Number(x >= SIZE) + Number(z >= SIZE) * 2
    return neighbors[diagonal]?.[columnIndex((x + SIZE) % SIZE, y, (z + SIZE) % SIZE)] ?? Block.Air
  }
  if (x < 0) return neighbors[0]?.[columnIndex(SIZE - 1, y, z)] ?? Block.Air
  if (x >= SIZE) return neighbors[1]?.[columnIndex(0, y, z)] ?? Block.Air
  if (z < 0) return neighbors[2]?.[columnIndex(x, y, SIZE - 1)] ?? Block.Air
  if (z >= SIZE) return neighbors[3]?.[columnIndex(x, y, 0)] ?? Block.Air
  return read[columnIndex(x, y, z)]
}

function depthBelow(data: Uint16Array, index: number): number {
  let depth = data[index] === Block.Water ? 1 : waterHeight(data[index])
  for (let below = index - AREA; isWater(data[below]); below -= AREA) depth++
  return depth
}

export function meshColumn(data: Uint16Array, neighbors: NeighborData, cx = 0, cz = 0): SectionMesh[] {
  const sections: SectionMesh[] = []
  const read = (x: number, y: number, z: number) => insideIsland(cx * SIZE + x, cz * SIZE + z)
    ? surrounding(data, neighbors, x, y, z) : oceanBlock(y)
  const width = SIZE + 1
  const weathering = new Float32Array(width ** 2)
  for (let z = 0; z < width; z++) {
    for (let x = 0; x < width; x++) {
      const wx = cx * SIZE + x
      const wz = cz * SIZE + z
      weathering[x + z * width] = noise(wx / 11, wz / 11, 270) * .15 + noise(wx / 4, wz / 4, 671) * .07
    }
  }
  for (let base = 0; base < HEIGHT; base += SIZE) {
    const land = buffer()
    const water = buffer()
    const depths: number[] = []
    const flows: number[] = []
    const grass: number[] = []
    const campfires: number[] = []
    for (let index = base * AREA; index < (base + SIZE) * AREA; index++) {
      const id = data[index]
      if (id === Block.Air) continue
      const x = index % SIZE
      const y = Math.floor(index / AREA)
      const z = Math.floor(index / SIZE) % SIZE
      if (id === Block.Campfire) {
        campfires.push(x, y - base, z)
        continue
      }
      if (id === Block.Meadow && data[index + AREA] === Block.Air) {
        growGrass(grass, x, y - base, z, cx * SIZE + x, cz * SIZE + z)
      }
      const liquid = isWater(id)
      const target = liquid ? water : land
      let flow: ReturnType<typeof waterDirection> | undefined
      for (const face of FACES) {
        const [dx, dy, dz] = face.normal
        const neighbor = read(x + dx, y + dy, z + dz)
        if (blocks[neighbor]?.occludes || (liquid && isWater(neighbor)) || (id === Block.Leaves && neighbor === id)) continue
        const first = target.positions.length / 3
        const tile = faceTile(id, dy)
        const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
        const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
        const depth = liquid && dy > 0 ? depthBelow(data, index) : 1
        if (liquid) flow ??= waterDirection(read, x, y, z, id)
        for (let corner = 0; corner < 4; corner++) {
          const [vx, vy, vz] = face.vertices[corner]
          const height = liquid && vy ? waterCorner(read, x + vx, y, z + vz) : vy
          target.positions.push(x + vx, y - base + height, z + vz)
          target.normals.push(dx, dy, dz)
          const variation = weathering[x + vx + (z + vz) * width]
          const shade = Math.round((liquid ? 1 : .78 + variation) * face.shade * 255)
          target.colors.push(shade, shade, shade)
          if (flow) {
            depths.push(depth)
            flows.push(...flow)
          }
          target.uv.push((u + UV[corner][0] * TILE_RESOLUTION) / ATLAS_SIZE,
            1 - (v + (1 - UV[corner][1]) * TILE_RESOLUTION) / ATLAS_SIZE)
        }
        target.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
      }
    }
    const liquid = pack(water)
    if (land.indices.length || liquid || campfires.length) sections.push({
      y: base, land: pack(land), grass: grass.length ? new Float32Array(grass) : undefined,
      water: liquid && { ...liquid, depth: new Float32Array(depths), flow: new Float32Array(flows) },
      campfires: campfires.length ? new Uint8Array(campfires) : undefined,
    })
  }
  return sections
}
