import { BlockFaces } from 'slop3.js/voxel/block-faces'
import { neighborhood } from 'slop3.js/voxel/neighborhood'
import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import { fillUnderground } from './column-voxels'
import { AREA, HEIGHT, MIN_Y, SIZE, WIDTH, islandMin } from './grid'
import { grassType, growGrass } from './grass-data'
import { noise } from './noise'
import { WATERLINE, oceanBlock } from './ocean'
import { isLava, lavaCorner } from './lava-level'
import { linerWorksKind } from './liner-works'
import { floodedReefOrnament } from './reef-water'
import { FALLING_WATER, RIVER_WATER, isWater, waterHeight } from './water-level'
import { faceTile } from './tiles'
import { woodVariantOf } from './wood-species'
import { planterOffset } from './potted-plants'
import { detailMesh } from './mesh/details'
import { cellFaces, lava as lavaMask, opaque, sectionFaces, water as waterMask } from './mesh/face-masks'
import { hidesFace, waterMeetsPane } from './mesh/occlusion'
import { meshColumnAt, sample, visibleSections } from './mesh/neighborhood'
import { MeshSkylight } from './mesh/skylight'
import { continuousSea } from './mesh/open-sea'
import { ColumnWater } from './mesh/water-vertices'
import { fallingRivers } from './water-surface'
import type { MeshColumn, NeighborData } from './mesh/neighborhood'
import { atlas, FACES, SurfaceBuffer } from './mesh/surface-buffer'
import type { SectionMesh } from './mesh/surface-buffer'

export type { SectionMesh, SurfaceMesh, WaterMesh } from './mesh/surface-buffer'
export { miningSurfaces } from './mesh/details'

const ALL_FACES = (1 << FACES.length) - 1

export function meshColumn(data: MeshColumn, neighbors: NeighborData, cx = 0, cz = 0,
  islandWidth: number = WIDTH, layers?: readonly number[], islandDepth = islandWidth): SectionMesh[] {
  const sections: SectionMesh[] = []
  const minX = islandMin(islandWidth) - cx * SIZE, minZ = islandMin(islandDepth) - cz * SIZE
  const maxX = minX + islandWidth, maxZ = minZ + islandDepth
  const interior = minX <= 0 && minZ <= 0 && maxX >= SIZE && maxZ >= SIZE
  const read = neighborhood(SIZE, data, neighbors, sample, {
    minX, minZ, maxX, maxZ, minY: MIN_Y, maxY: HEIGHT, below: Block.Base, above: Block.Air, outside: oceanBlock,
  })
  const skylight = new MeshSkylight(data, neighbors, cx, cz, islandWidth, read, islandDepth)
  const rivers = fallingRivers(read)
  const waterVertices = new ColumnWater(read, (x, y, z) =>
    meshColumnAt(data, neighbors, x, z) ? read(x, y, z) : oceanBlock(y))
  const width = SIZE + 1
  const surface = data instanceof Uint16Array ? data : data.data
  let underground: Uint16Array<ArrayBuffer> | undefined
  let oceanFloor = 0
  if (!(data instanceof Uint16Array)) for (const y of data.oceanFloor ?? []) oceanFloor = Math.min(oceanFloor, y)
  const openSea = continuousSea(data)
  const weathering = new Float32Array(width ** 2)
  const terrain = new BlockFaces(atlas, { side: width, base: .78, variation: weathering })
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
    let voxels = dense ? surface : data instanceof Uint16Array ? undefined : data.sections.get(cy)
    // Expand mixed seafloor cells once so the face masks can read all six neighbours directly.
    if (!voxels && base < 0 && base + SIZE > oceanFloor && !(data instanceof Uint16Array)) {
      voxels = underground ??= new Uint16Array(AREA * SIZE)
      fillUnderground(underground, base, data)
    }
    const voxelOffset = dense ? offset : 0
    const solid = voxels ? sectionFaces.classify(voxels, voxelOffset, base, read, dense) :
      base + SIZE <= oceanFloor ? sectionFaces.exposed(base, read) : undefined
    if (solid === 0) continue
    const local = solid === undefined && interior && base >= MIN_Y && base + SIZE <= HEIGHT ? voxels : undefined
    const land = new SurfaceBuffer()
    const glass = new SurfaceBuffer()
    const water = waterVertices.section(base)
    const grass: number[] = []
    const millDrives: number[] = []
    const linerWorks: number[] = []
    const campfires: number[] = []
    const start = Math.max(0, MIN_Y - base) * AREA
    for (let index = start; index < AREA * SIZE; index++) {
      const edge = cellFaces.edges[index]
      let faces = solid === undefined ? ALL_FACES : solid & edge
      if (!faces) continue
      const x = index % SIZE
      const row = Math.floor(index / AREA)
      const z = Math.floor(index / SIZE) % SIZE
      const y = base + row
      if (openSea && y >= 0 && y < WATERLINE) faces &= edge & 15
      if (!faces) continue
      const id = voxels ? voxels[voxelOffset + index] : sample(data, x, y, z)
      if (id === Block.Air) continue
      const block = blocks[id]
      const kind = block?.render
      if (kind === 'empty') continue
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
      const molten = isLava(id)
      if (local) {
        const blockers = liquid ? waterMask : molten ? lavaMask : opaque
        faces &= cellFaces.visible(local, voxelOffset + index, index, blockers)
        if (!faces) continue
      }
      const grainAxis = id === Block.Deadwood ? 'z' : id === Block.Deadwood + 1 ? 'x' : undefined
      const lava = molten ? [lavaCorner(read, x, y, z), lavaCorner(read, x + 1, y, z),
        lavaCorner(read, x, y, z + 1), lavaCorner(read, x + 1, y, z + 1)] : undefined
      const shape = lava || grainAxis ? { heights: lava, grain: grainAxis } as const : undefined
      for (let direction = 0; direction < FACES.length; direction++) {
        if (!(faces & (1 << direction))) continue
        const face = FACES[direction]
        const [dx, dy, dz] = face.normal
        // A natural sea cell at a loading boundary continues into the ocean backdrop.
        if ((id === Block.Water || id === RIVER_WATER) && dy === 0 && y <= WATERLINE && (edge & (1 << direction)) &&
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
        const tile = faceTile(liquid ? Block.Water : id, dy, dx, dz)
        if (liquid) {
          const step = dy === 0 && isWater(read(x, y - 1, z)) && rivers(x, y, z) !== FALLING_WATER
          water.append(face, x, y, z, tile, waterHeight(id), step)
        } else terrain.append(land, face, x, row, z, tile, shape)
      }
    }
    const liquid = skylight.shade(water.pack(), base, true)
    if (land.indices.length || liquid || glass.indices.length || campfires.length) sections.push({
      y: base, land: skylight.shade(land.pack(), base), glass: skylight.shade(glass.pack(), base),
      openSea: openSea && water.onlySeaTops && base <= WATERLINE && WATERLINE < base + SIZE,
      grass: grass.length ? new Float32Array(grass) : undefined,
      water: liquid,
      millDrives: millDrives.length ? new Uint8Array(millDrives) : undefined,
      linerWorks: linerWorks.length ? new Uint8Array(linerWorks) : undefined,
      campfires: campfires.length ? new Uint8Array(campfires) : undefined,
    })
  }
  return sections
}
