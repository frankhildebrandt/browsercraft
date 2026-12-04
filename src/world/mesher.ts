import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import { AREA, MIN_Y, SIZE, WIDTH, insideIsland } from './grid'
import { grassType, growGrass } from './grass-data'
import { noise } from './noise'
import { WATERLINE, oceanBlock } from './ocean'
import { isLava, lavaCorner } from './lava-level'
import { linerWorksKind } from './liner-works'
import { floodedReefOrnament } from './reef-water'
import { FALLING_WATER, RIVER_WATER, isWater, waterHeight } from './water-level'
import { openSwellCorner } from './water-surface'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile } from './tiles'
import { woodVariantOf } from './wood-species'
import { planterOffset } from './potted-plants'
import { detailMesh } from './mesh/details'
import { boundaryFaces, exposedSectionFaces, hidesFace, solidSectionFaces, waterMeetsPane } from './mesh/occlusion'
import { meshColumnAt, sample, surrounding, visibleSections } from './mesh/neighborhood'
import { MeshSkylight } from './mesh/skylight'
import { continuousSea } from './mesh/open-sea'
import { WaterVertices } from './mesh/water-vertices'
import type { MeshColumn, NeighborData } from './mesh/neighborhood'
import { FACES, SurfaceBuffer, UV } from './mesh/surface-buffer'
import type { SectionMesh } from './mesh/surface-buffer'

export type { SectionMesh, SurfaceMesh, WaterMesh } from './mesh/surface-buffer'
export { miningSurfaces } from './mesh/details'

const ALL_FACES = (1 << FACES.length) - 1

export function meshColumn(data: MeshColumn, neighbors: NeighborData, cx = 0, cz = 0,
  islandWidth: number = WIDTH, layers?: readonly number[], islandDepth = islandWidth): SectionMesh[] {
  const sections: SectionMesh[] = []
  const read = (x: number, y: number, z: number) => insideIsland(cx * SIZE + x, cz * SIZE + z, islandWidth, islandDepth)
    ? surrounding(data, neighbors, x, y, z) : oceanBlock(y)
  const skylight = new MeshSkylight(data, neighbors, cx, cz, islandWidth, read, islandDepth)
  const waterVertices = new WaterVertices(read)
  const width = SIZE + 1
  const surface = data instanceof Uint16Array ? data : data.data
  let oceanFloor = 0
  if (!(data instanceof Uint16Array)) for (const y of data.oceanFloor ?? []) oceanFloor = Math.min(oceanFloor, y)
  const openSea = continuousSea(data)
  const weathering = new Float32Array(width ** 2)
  const swellCorners = new Uint8Array(width ** 2)
  // Until a neighbor arrives, the ocean backdrop shares these vertices at the streaming edge.
  const swellRead = (x: number, y: number, z: number) => meshColumnAt(data, neighbors, x, z) ? read(x, y, z) : oceanBlock(y)
  const swellAt = (x: number, z: number) => {
    const index = x + z * width
    const corner = swellCorners[index] ||= openSwellCorner(swellRead, x, z) ? 255 : 1
    return corner === 255 ? 255 : 0
  }
  for (let z = 0; z < width; z++) {
    for (let x = 0; x < width; x++) {
      const wx = cx * SIZE + x
      const wz = cz * SIZE + z
      weathering[x + z * width] = noise(wx / 11, wz / 11, 270) * .15 + noise(wx / 4, wz / 4, 671) * .07
    }
  }
  for (const cy of layers ?? visibleSections(data, neighbors)) {
    const base = cy * SIZE
    const offset = base * AREA
    const dense = offset >= 0 && offset + SIZE * AREA <= surface.length
    const voxels = dense ? surface : data instanceof Uint16Array ? undefined : data.sections.get(cy)
    const voxelOffset = dense ? offset : 0
    const solid = voxels ? solidSectionFaces(voxels, voxelOffset, base, read, dense) :
      base + SIZE <= oceanFloor ? exposedSectionFaces(base, read) : undefined
    if (solid === 0) continue
    const land = new SurfaceBuffer()
    const glass = new SurfaceBuffer()
    const water = new SurfaceBuffer()
    const depths: number[] = []
    const flows: number[] = []
    const swell: number[] = []
    let onlySeaTops = true
    const grass: number[] = []
    const millDrives: number[] = []
    const linerWorks: number[] = []
    const campfires: number[] = []
    const start = Math.max(0, MIN_Y - base) * AREA
    for (let index = start; index < AREA * SIZE; index++) {
      const x = index % SIZE
      const row = Math.floor(index / AREA)
      const z = Math.floor(index / SIZE) % SIZE
      const y = base + row
      let faces = solid === undefined ? ALL_FACES : solid & boundaryFaces(x, row, z)
      if (openSea && y >= 0 && y < WATERLINE) faces &= boundaryFaces(x, row, z) & 15
      if (!faces) continue
      const id = voxels ? voxels[voxelOffset + index] : sample(data, x, y, z)
      if (id === Block.Air) continue
      const block = blocks[id]
      const kind = block?.render
      if (id >= Block.StrauberAxle && id < Block.BarleyStamp + 4) millDrives.push(x, row, z, id - Block.StrauberAxle)
      const works = linerWorksKind(id)
      if (works !== undefined) linerWorks.push(x, row, z, works)
      if (kind === 'forage' || kind === 'tree-sprite' || kind === 'torch' || kind === 'architecture' || kind === 'furniture' ||
          (block?.rootsOnPlanter && planterOffset(id, x, y, z, read))) {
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
      const grainAxis = id === Block.Deadwood ? 'z' : id === Block.Deadwood + 1 ? 'x' : undefined
      const lava = isLava(id) ? [lavaCorner(read, x, y, z), lavaCorner(read, x + 1, y, z),
        lavaCorner(read, x, y, z + 1), lavaCorner(read, x + 1, y, z + 1)] : undefined
      const target = liquid ? water : land
      for (let direction = 0; direction < FACES.length; direction++) {
        if (!(faces & (1 << direction))) continue
        const face = FACES[direction]
        const [dx, dy, dz] = face.normal
        // A natural sea cell at a loading boundary continues into the ocean backdrop.
        if ((id === Block.Water || id === RIVER_WATER) && dy === 0 && y <= WATERLINE && (boundaryFaces(x, row, z) & (1 << direction)) &&
          !meshColumnAt(data, neighbors, x + dx, z + dz)) continue
        const neighbor = read(x + dx, y + dy, z + dz)
        if (liquid && (isWater(neighbor) || floodedReefOrnament(neighbor, read, x + dx, y + dy, z + dz))) continue
        if (liquid && waterMeetsPane(neighbor, direction) && waterHeight(id) === 1) continue
        if (lava && isLava(neighbor)) continue
        if (kind === 'foliage' && neighbor === id && !planterOffset(neighbor, x + dx, y + dy, z + dz, read)) continue
        if (hidesFace(neighbor, face.normal) && !planterOffset(neighbor, x + dx, y + dy, z + dz, read)) {
          // An overhang only hides a fluid face when the fluid reaches it.
          const gap = dy > 0 && ((liquid &&
            face.vertices.some(([vx, , vz]) => waterVertices.at(x + vx, y, z + vz).height < 1)) ||
            lava?.some(height => height < 1))
          if (!gap) continue
        }
        if (liquid && dy === 0) {
          const [ax, , az] = face.vertices[2]
          const [bx, , bz] = face.vertices[3]
          if (!waterVertices.at(x + ax, y, z + az).height && !waterVertices.at(x + bx, y, z + bz).height) continue
        }
        const first = target.positions.length / 3
        const tile = faceTile(liquid ? Block.Water : id, dy, dx, dz)
        const alongTrunk = grainAxis === 'z' ? !dz : grainAxis === 'x' && !dx
        const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
        const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
        if (liquid && (dy !== 1 || y !== WATERLINE)) onlySeaTops = false
        const surfaceStep = liquid && dy === 0 && id !== FALLING_WATER && isWater(read(x, y - 1, z))
        let ramp = false
        for (let corner = 0; corner < 4; corner++) {
          const [vx, vy, vz] = face.vertices[corner]
          const surface = liquid ? waterVertices.at(x + vx, y, z + vz) : undefined
          const height = !vy ? 0 : surface?.height ?? lava?.[vx + vz * 2] ?? vy
          if (surface && dy > 0 && height === 0) ramp = true
          target.positions.push(x + vx, y - base + height, z + vz)
          target.normals.push(dx, dy, dz)
          const variation = weathering[x + vx + (z + vz) * width]
          const shade = Math.round((liquid ? 1 : .78 + variation) * face.shade * 255)
          target.colors.push(shade, shade, shade)
          if (surface) {
            const lower = !vy && dy === 0 ? waterVertices.at(x + vx, y - 1, z + vz) : undefined
            const optics = lower?.height === 1 ? lower : surface
            depths.push(optics.depth)
            flows.push(optics.flow[0], optics.flow[1], surfaceStep ? -1 : optics.flow[2])
            swell.push(vy && y === WATERLINE && height === 1 ? swellAt(x + vx, z + vz) : 0)
          }
          let [tileU, tileV] = UV[corner]
          if (alongTrunk) {
            const across = grainAxis === 'z' ? vx : vz
            tileU = dy ? across : vy
            tileV = grainAxis === 'z' ? vz : vx
          }
          target.uv.push((u + tileU * TILE_RESOLUTION) / ATLAS_SIZE,
            1 - (v + (1 - tileV) * TILE_RESOLUTION) / ATLAS_SIZE)
        }
        if (ramp) {
          onlySeaTops = false
          const center = first + 4, end = flows.length
          target.positions.push(x + .5, y - base + waterHeight(id), z + .5)
          target.normals.push(dx, dy, dz)
          target.colors.push(255, 255, 255)
          target.uv.push((u + TILE_RESOLUTION / 2) / ATLAS_SIZE, 1 - (v + TILE_RESOLUTION / 2) / ATLAS_SIZE)
          depths.push((depths[first] + depths[first + 1] + depths[first + 2] + depths[first + 3]) / 4)
          for (let i = end - 12; i < end - 9; i++) flows.push((flows[i] + flows[i + 3] + flows[i + 6] + flows[i + 9]) / 4)
          swell.push(0)
          for (let edge = 0; edge < 4; edge++) target.indices.push(first + edge, first + (edge + 1) % 4, center)
        } else target.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
      }
    }
    const liquid = skylight.shade(water.pack(), base, true)
    if (land.indices.length || liquid || glass.indices.length || campfires.length) sections.push({
      y: base, land: skylight.shade(land.pack(), base), glass: skylight.shade(glass.pack(), base),
      openSea: openSea && onlySeaTops && base <= WATERLINE && WATERLINE < base + SIZE,
      grass: grass.length ? new Float32Array(grass) : undefined,
      water: liquid && { ...liquid, depth: new Float32Array(depths), flow: new Float32Array(flows), swell: new Uint8Array(swell) },
      millDrives: millDrives.length ? new Uint8Array(millDrives) : undefined,
      linerWorks: linerWorks.length ? new Uint8Array(linerWorks) : undefined,
      campfires: campfires.length ? new Uint8Array(campfires) : undefined,
    })
  }
  return sections
}
