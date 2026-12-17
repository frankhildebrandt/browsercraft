export const SIZE = 16
export const WIDTH = 256
export const LEGACY_ISLAND_WIDTH = 2048
export const MAX_ISLAND_WIDTH = 10_000
export const HEIGHT = 1024
export const MIN_Y = -300
export const SURFACE_HEIGHT = 160
export const MIN = -WIDTH / 2
export const MAX = MIN + WIDTH - 1
export const AREA = SIZE * SIZE
export const BIOME_GENERATOR_VERSION = 6
export const GEOLOGY_GENERATOR_VERSION = 8
export const LARGE_ISLAND_GENERATOR_VERSION = 9
export const SHAPED_ISLAND_GENERATOR_VERSION = 10
export const FLORA_GENERATOR_VERSION = 15
export const MOUNTAIN_GENERATOR_VERSION = 17
export const REGIONAL_ISLANDS_VERSION = 18
export const SNOW_MINERALS_VERSION = 19
export const PREFAB_VARIATION_VERSION = 20
export const MOUNTAIN_ASCENT_VERSION = 21
export const ARCHITECTURE_VERSION = 22
export const URBAN_REGION_VERSION = 23
export const EXPEDITION_GENERATOR_VERSION = 24
export const FJORD_GENERATOR_VERSION = 25
export const RIFT_GENERATOR_VERSION = 26
export const NECROPOLIS_GENERATOR_VERSION = 27
export const STEPPE_GENERATOR_VERSION = 28
export const CROWN_GENERATOR_VERSION = 29
export const REGIONAL_SITE_GENERATOR_VERSION = 30
export const ALPINE_HORNS_GENERATOR_VERSION = 31
export const ALPINE_RANGES_GENERATOR_VERSION = 32
export const MOUNTAIN_TRAILS_GENERATOR_VERSION = 33
export const SUMMIT_VARIANTS_GENERATOR_VERSION = 34
export const WIDE_TRAILS_GENERATOR_VERSION = 35
export const VARIED_TRAILS_GENERATOR_VERSION = 36
export const CONNECTED_TRAILS_GENERATOR_VERSION = 37
export const LANTERN_TRAILS_GENERATOR_VERSION = 38
export const TRAIL_NETWORK_GENERATOR_VERSION = 39
export const BIOME_TRAILS_GENERATOR_VERSION = 40
export const CONNECTED_PREFABS_GENERATOR_VERSION = 41
export const SHARED_TRAILS_GENERATOR_VERSION = 42
export const ALPINE_EXPEDITIONS_GENERATOR_VERSION = 43
export const CAVE_GENERATOR_VERSION = 44
export const ABBEY_GENERATOR_VERSION = 45
export const PREFAB_LOOT_GENERATOR_VERSION = 46
export const CARAVANSERAI_GENERATOR_VERSION = 47
export const REEF_GALLERY_GENERATOR_VERSION = 48
export const HILLSIDE_CLOISTER_GENERATOR_VERSION = 49
export const BRIDGED_SUMMITS_GENERATOR_VERSION = 50
export const MOON_SOUND_COURT_GENERATOR_VERSION = 51
export const ROOT_MONASTERY_GENERATOR_VERSION = 52
export const WOODLAND_PASSAGES_GENERATOR_VERSION = 53
export const CRYSTAL_MINE_GENERATOR_VERSION = 54
export const ARCHED_COURT_GENERATOR_VERSION = 55
export const FOUR_GATE_COURT_GENERATOR_VERSION = 56
export const CARAVAN_REST_GENERATOR_VERSION = 57
export const SHADED_COURT_GENERATOR_VERSION = 58
export const COURT_GARDEN_GENERATOR_VERSION = 59
export const HILLSIDE_BED_GENERATOR_VERSION = 60
export const STONE_GARDEN_GENERATOR_VERSION = 61
export const CLAY_TERRACE_GENERATOR_VERSION = 62
export const SEED_GARDEN_GENERATOR_VERSION = 63
export const OVERGROWN_BED_GENERATOR_VERSION = 64
export const SMELTING_YARD_GENERATOR_VERSION = 65
export const ASH_CHAMBER_GENERATOR_VERSION = 66
export const FIELD_KILN_GENERATOR_VERSION = 67
export const GLASS_HUT_GENERATOR_VERSION = 68
export const EDGE_CLAY_KILN_GENERATOR_VERSION = 69
export const LIME_KILN_GENERATOR_VERSION = 70
export const WAYSIDE_CROSS_GENERATOR_VERSION = 71
export const WIND_ROSE_GENERATOR_VERSION = 72
export const RED_TORSO_GENERATOR_VERSION = 73
export const SILENT_WATCH_GENERATOR_VERSION = 74
export const METRO_GENERATOR_VERSION = 75
export const METRO_STATIONS_GENERATOR_VERSION = 76
export const METRO_NETWORK_GENERATOR_VERSION = 77
export const METRO_WAYPOINT_GENERATOR_VERSION = 78
export const METRO_TRAINS_GENERATOR_VERSION = 79
export const METRO_SURFACE_STOPS_GENERATOR_VERSION = 80
export const UNDERCITY_GENERATOR_VERSION = 81
export const CITADEL_GENERATOR_VERSION = 82
export const METRO_COVERAGE_GENERATOR_VERSION = 86
export const CABLEWAY_GENERATOR_VERSION = 87
export const METRO_RUNNING_GRADE_GENERATOR_VERSION = 88
export const WALKING_GRADE_GENERATOR_VERSION = 89
export const METRO_TRAILS_GENERATOR_VERSION = 90
export const METRO_RIGHT_OF_WAY_GENERATOR_VERSION = 91
export const OCEAN_LINER_GENERATOR_VERSION = 92
export const METRO_CLEARING_GENERATOR_VERSION = 93
export const PREFAB_DISTRIBUTION_GENERATOR_VERSION = 94
export const METRO_INTERCHANGE_GENERATOR_VERSION = 95
export const GENERATOR_VERSION = METRO_INTERCHANGE_GENERATOR_VERSION
export const REGISTRY_VERSION = 1
export const MIN_VIEW_DISTANCE = 2
export const MAX_VIEW_DISTANCE = 16
export const UNKNOWN = -1

export const validSavedGenerator = (version: unknown): version is number =>
  typeof version === 'number' && Number.isInteger(version) && version >= 1 && version <= GENERATOR_VERSION
export const playableGenerator = (version: number) => validSavedGenerator(version) && version >= REGIONAL_SITE_GENERATOR_VERSION

export type Vec3 = [number, number, number]
export const sameCell = (a: Vec3, b: Vec3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]
export type BlockReader = (x: number, y: number, z: number) => number

export const chunkOf = (value: number) => Math.floor(value / SIZE)
export const localOf = (value: number) => value - chunkOf(value) * SIZE
export const columnKey = (cx: number, cz: number) => `${cx},${cz}`
/** Keep both borders on chunk edges, even with an odd number of sections. */
export const islandMin = (size: number) => -Math.ceil(size / (SIZE * 2)) * SIZE

export function insideIsland(x: number, z: number, width: number = WIDTH, depth = width) {
  const minX = islandMin(width), minZ = islandMin(depth)
  return x >= minX && x < minX + width && z >= minZ && z < minZ + depth
}
export const inBounds = (x: number, y: number, z: number, width: number = WIDTH, depth = width) =>
  insideIsland(x, z, width, depth) && y >= MIN_Y && y < HEIGHT

export const columnIndex = (x: number, y: number, z: number) => x + z * SIZE + y * AREA
export const OUTER_CELL_START = HEIGHT * WIDTH ** 2
const OUTER_RADIUS = LEGACY_ISLAND_WIDTH / 2
const OUTER_PLANE = LEGACY_ISLAND_WIDTH ** 2
const EXTENDED_PLANE = MAX_ISLAND_WIDTH ** 2
const EXTENDED_MIN = islandMin(MAX_ISLAND_WIDTH)
export const EXTENDED_CELL_START = OUTER_CELL_START + OUTER_PLANE * (HEIGHT - MIN_Y)
export const EXTENDED_CELL_COUNT = EXTENDED_PLANE * (HEIGHT - MIN_Y)

/** Keep all legacy addresses and give outer cells a separate, size-independent address range. */
export function cellIndex(x: number, y: number, z: number) {
  if (insideIsland(x, z)) return x - MIN + WIDTH * (z - MIN + WIDTH * y)
  if (insideIsland(x, z, LEGACY_ISLAND_WIDTH)) return OUTER_CELL_START + (x + OUTER_RADIUS) +
    LEGACY_ISLAND_WIDTH * (z + OUTER_RADIUS + LEGACY_ISLAND_WIDTH * (y - MIN_Y))
  return EXTENDED_CELL_START + (x - EXTENDED_MIN) +
    MAX_ISLAND_WIDTH * (z - EXTENDED_MIN + MAX_ISLAND_WIDTH * (y - MIN_Y))
}

export function cellCoordinates(index: number): Vec3 {
  if (index >= EXTENDED_CELL_START) {
    const offset = index - EXTENDED_CELL_START
    const layer = offset % EXTENDED_PLANE
    return [layer % MAX_ISLAND_WIDTH + EXTENDED_MIN, MIN_Y + Math.floor(offset / EXTENDED_PLANE),
      Math.floor(layer / MAX_ISLAND_WIDTH) + EXTENDED_MIN]
  }
  if (index >= OUTER_CELL_START) {
    const offset = index - OUTER_CELL_START
    const layer = offset % OUTER_PLANE
    return [layer % LEGACY_ISLAND_WIDTH - OUTER_RADIUS, MIN_Y + Math.floor(offset / OUTER_PLANE),
      Math.floor(layer / LEGACY_ISLAND_WIDTH) - OUTER_RADIUS]
  }
  const y = Math.floor(index / WIDTH ** 2)
  const layer = index - y * WIDTH ** 2
  return [layer % WIDTH + MIN, y, Math.floor(layer / WIDTH) + MIN]
}

const cellHeight = (index: number) => index >= EXTENDED_CELL_START ? MIN_Y + Math.floor((index - EXTENDED_CELL_START) / EXTENDED_PLANE) :
  index < OUTER_CELL_START ? Math.floor(index / WIDTH ** 2) : MIN_Y + Math.floor((index - OUTER_CELL_START) / OUTER_PLANE)
export const compareCells = (a: number, b: number) => cellHeight(a) - cellHeight(b) || a - b

export function validCellIndex(index: unknown, width: number = MAX_ISLAND_WIDTH, depth = width): index is number {
  if (typeof index !== 'number' || !Number.isSafeInteger(index)) return false
  const [x, y, z] = cellCoordinates(index)
  return y > MIN_Y && inBounds(x, y, z, width, depth) && cellIndex(x, y, z) === index
}

export function columnCoordinates(index: number): Vec3 {
  const y = Math.floor(index / AREA)
  const layer = index - y * AREA
  return [layer % SIZE, y, Math.floor(layer / SIZE)]
}
