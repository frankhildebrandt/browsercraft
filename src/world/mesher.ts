import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import { AREA, MIN_Y, SIZE, WIDTH, insideIsland } from './grid'
import { grassType, growGrass } from './grass-data'
import { noise } from './noise'
import { oceanBlock } from './ocean'
import { isWater, waterHeight } from './water-level'
import { waterCorner, waterDirection } from './water-surface'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile } from './tiles'
import { woodVariantOf } from './wood-species'
import { detailMesh } from './mesh/details'
import { boundaryFaces, hidesFace, solidSectionFaces } from './mesh/occlusion'
import { sample, surrounding, visibleSections } from './mesh/neighborhood'
import type { MeshColumn, NeighborData } from './mesh/neighborhood'
import { FACES, SurfaceBuffer, UV } from './mesh/surface-buffer'
import type { SectionMesh } from './mesh/surface-buffer'

export type { SectionMesh, SurfaceMesh, WaterMesh } from './mesh/surface-buffer'
export { miningSurfaces } from './mesh/details'

const ALL_FACES = (1 << FACES.length) - 1

export function meshColumn(data: MeshColumn, neighbors: NeighborData, cx = 0, cz = 0,
  islandWidth: number = WIDTH): SectionMesh[] {
  const sections: SectionMesh[] = []
  const read = (x: number, y: number, z: number) => insideIsland(cx * SIZE + x, cz * SIZE + z, islandWidth)
    ? surrounding(data, neighbors, x, y, z) : oceanBlock(y)
  const width = SIZE + 1
  const surface = data instanceof Uint16Array ? data : data.data
  const weathering = new Float32Array(width ** 2)
  for (let z = 0; z < width; z++) {
    for (let x = 0; x < width; x++) {
      const wx = cx * SIZE + x
      const wz = cz * SIZE + z
      weathering[x + z * width] = noise(wx / 11, wz / 11, 270) * .15 + noise(wx / 4, wz / 4, 671) * .07
    }
  }
  for (const cy of visibleSections(data, neighbors)) {
    const base = cy * SIZE
    const offset = base * AREA
    const dense = offset >= 0 && offset + SIZE * AREA <= surface.length
    const solid = dense ? solidSectionFaces(surface, offset, base, read) : undefined
    if (solid === 0) continue
    const land = new SurfaceBuffer()
    const glass = new SurfaceBuffer()
    const water = new SurfaceBuffer()
    const depths: number[] = []
    const flows: number[] = []
    const grass: number[] = []
    const campfires: number[] = []
    const start = Math.max(0, MIN_Y - base) * AREA
    for (let index = start; index < AREA * SIZE; index++) {
      const x = index % SIZE
      const row = Math.floor(index / AREA)
      const z = Math.floor(index / SIZE) % SIZE
      const faces = solid === undefined ? ALL_FACES : solid & boundaryFaces(x, row, z)
      if (!faces) continue
      const y = base + row
      const id = dense ? surface[offset + index] : sample(data, x, y, z)
      if (id === Block.Air) continue
      const kind = blocks[id]?.render
      if (kind === 'forage' || kind === 'torch' || kind === 'architecture' || kind === 'furniture') {
        detailMesh(land, glass, [x, y, z], base, id, read)
        continue
      }
      if (kind === 'campfire') {
        campfires.push(x, y - base, z, woodVariantOf(id)?.index ?? 0)
        continue
      }
      const growth = grassType[id]
      if (growth !== undefined && read(x, y + 1, z) === Block.Air) {
        growGrass(grass, x, y - base, z, cx * SIZE + x, cz * SIZE + z, growth)
      }
      const liquid = isWater(id)
      const target = liquid ? water : land
      let flow: ReturnType<typeof waterDirection> | undefined
      for (let direction = 0; direction < FACES.length; direction++) {
        if (!(faces & (1 << direction))) continue
        const face = FACES[direction]
        const [dx, dy, dz] = face.normal
        const neighbor = read(x + dx, y + dy, z + dz)
        if (hidesFace(neighbor, face.normal) || (liquid && isWater(neighbor)) || (kind === 'foliage' && neighbor === id)) continue
        const first = target.positions.length / 3
        const tile = faceTile(id, dy)
        const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
        const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
        let depth = 1
        if (liquid && dy > 0) {
          depth = id === Block.Water ? 1 : waterHeight(id)
          for (let below = y - 1; depth < 36 && isWater(read(x, below, z)); below--) depth++
        }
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
    const liquid = water.pack()
    if (land.indices.length || liquid || glass.indices.length || campfires.length) sections.push({
      y: base, land: land.pack(), glass: glass.pack(), grass: grass.length ? new Float32Array(grass) : undefined,
      water: liquid && { ...liquid, depth: new Float32Array(depths), flow: new Float32Array(flows) },
      campfires: campfires.length ? new Uint8Array(campfires) : undefined,
    })
  }
  return sections
}
