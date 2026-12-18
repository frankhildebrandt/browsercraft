import { blocks } from '../blocks/catalog'
import type { IslandBiome } from './biomes'
import { Block } from './block-ids'
import { HEIGHT, SIZE, columnKey, type Vec3 } from './grid'
import { hashAt, seedHash } from './noise'
import { WATERLINE } from './ocean'
import type { Column, World } from './world'

export type UnicornVariant = 'alpine' | 'steppe' | 'grassland' | 'woodland' | 'summit' | 'snow'

export interface UnicornPasture {
  id: string
  variant: UnicornVariant
  seed: number
  from: Vec3
  to: Vec3
  /** Inclusive limits for the centre of the hooves. Every direct route in this rectangle is clear. */
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
}

const habitats: Partial<Record<IslandBiome, UnicornVariant>> = {
  alpen: 'alpine', koenigsgipfel: 'alpine', smaragdtal: 'alpine', reifgrat: 'alpine',
  steppe: 'steppe', savanne: 'steppe', grauweite: 'steppe',
  temperate: 'grassland', hafermark: 'grassland', donnerweiden: 'grassland', mediterran: 'grassland', kronenfall: 'grassland',
  birkenhain: 'woodland', herbstwald: 'woodland', nadelwald: 'woodland', nebelwald: 'woodland', mammutwald: 'woodland',
  tafelkrone: 'summit', winterlande: 'snow', frostfjord: 'snow',
}

const grazingGround: Record<UnicornVariant, ReadonlySet<number>> = {
  alpine: new Set([Block.AlpineTurf, Block.Snow, Block.SnowyGranite]),
  steppe: new Set([Block.DryGrass, Block.RedClay, Block.SteppeDust, Block.SpringLoam]),
  grassland: new Set([Block.Meadow, Block.HeatherTurf, Block.FallowTurf]),
  woodland: new Set([Block.Meadow, Block.DarkSoil, Block.Moss, Block.PineDuff]),
  summit: new Set([Block.AlpineTurf, Block.Granite, Block.SnowyGranite, Block.Snow, Block.Shale,
    Block.BlueSlate, Block.Limestone, Block.Serpentine, Block.PaleScree, Block.RedClay, Block.Sandstone, Block.RedSand]),
  snow: new Set([Block.Snow, Block.SnowyGranite]),
}

const pastureSpacing = 2 * SIZE
const sides = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const

// A two-cell margin keeps the grazing muzzle and turning hindquarters in the same loaded chunk as the hooves.
const clearance = 2
const passable = (id: number) => id === Block.Air || blocks[id]?.render === 'forage' ||
  (blocks[id]?.rootsOnPlanter && !blocks[id].solid)

function distanceSquared(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number) {
  const dx = Math.max(minX - x, 0, x - maxX), dz = Math.max(minZ - z, 0, z - maxZ)
  return dx * dx + dz * dz
}

/** Validate the entire sweep, including the space used when the animal turns at either end. */
function clearPasture(world: World, ground: ReadonlySet<number>, x: number, y: number, z: number, dx: number, dz: number) {
  for (let oz = -clearance; oz <= dz + clearance; oz++) {
    for (let ox = -clearance; ox <= dx + clearance; ox++) {
      const underHooves = ox >= -1 && oz >= -1 && ox <= dx + 1 && oz <= dz + 1
      if (underHooves && !ground.has(world.voxelAt(x + ox, y - 1, z + oz))) return false
      for (let h = 0; h < 3; h++) {
        if (!passable(world.voxelAt(x + ox, y + h, z + oz))) return false
      }
    }
  }
  return true
}

/** Grow each clear side in turn. Keeping the full two-cell margin inside this chunk makes one revision sufficient. */
function grazingBounds(world: World, ground: ReadonlySet<number>, column: Column, x: number, y: number, z: number, dx: number, dz: number) {
  let minX = x, maxX = x + dx, minZ = z, maxZ = z + dz
  const left = column.x * SIZE + clearance, back = column.z * SIZE + clearance
  const span = SIZE - 2 * clearance
  let expanded: boolean
  do {
    expanded = false
    for (const [east, south] of sides) {
      const sx = (east > 0 ? maxX : minX) + east, sz = (south > 0 ? maxZ : minZ) + south
      if (sx < left || sx >= left + span || sz < back || sz >= back + span) continue
      if (!clearPasture(world, ground, sx, y, sz, east ? 0 : maxX - minX, south ? 0 : maxZ - minZ)) continue
      minX = Math.min(minX, sx)
      maxX = Math.max(maxX, sx)
      minZ = Math.min(minZ, sz)
      maxZ = Math.max(maxZ, sz)
      expanded = true
    }
  } while (expanded)
  return { minX: minX + .5, maxX: maxX + .5, minZ: minZ + .5, maxZ: maxZ + .5 }
}

/** Each 32 m square can sustain one animal. Its pasture depends only on the seed and the local voxels. */
export class UnicornHabitats {
  private readonly seed: number
  private readonly variant: UnicornVariant | undefined
  private readonly peaks: { x: number; z: number; minimum: number; reach: number }[]
  private readonly cache = new WeakMap<Column, { revision: number; pasture?: UnicornPasture }>()

  constructor(private readonly world: World) {
    this.seed = seedHash(world.seed + ':unicorns')
    const terrain = world.terrain
    this.variant = terrain.moon ? undefined : habitats[terrain.biome]
    const mountains = this.variant === 'alpine' || this.variant === 'summit'
    this.peaks = (mountains ? terrain.summitHints : []).map(([x, z]) => {
      const rise = terrain.surface(Math.round(x), Math.round(z)) + 1 - WATERLINE
      return { x, z, minimum: WATERLINE + Math.max(60, rise * .70), reach: Math.min(80, 14 + rise * .22) }
    })
  }

  /** The room may load one missing candidate column per call, inside a field within hearing or sight of a player. */
  nearby(x: number, z: number, radius: number, load?: { radius: number; column: (x: number, z: number) => void }): UnicornPasture[] {
    const pastures: UnicornPasture[] = []
    if (!this.variant) return pastures
    let loaded = false
    const loadOne = (cx: number, cz: number) => {
      if (loaded || !load) return
      loaded = true
      load.column(cx * SIZE, cz * SIZE)
    }
    for (let gz = Math.floor((z - radius) / pastureSpacing); gz <= Math.floor((z + radius) / pastureSpacing); gz++) {
      for (let gx = Math.floor((x - radius) / pastureSpacing); gx <= Math.floor((x + radius) / pastureSpacing); gx++) {
        const left = gx * pastureSpacing, back = gz * pastureSpacing
        const fieldDistance = distanceSquared(x, z, left + clearance + .5, left + pastureSpacing - clearance - .5,
          back + clearance + .5, back + pastureSpacing - clearance - .5)
        if (fieldDistance > radius * radius) continue
        const pasture = this.pastureIn(gx, gz, this.variant, load && fieldDistance <= load.radius ** 2 ? loadOne : undefined)
        if (pasture?.bounds) {
          const { minX, maxX, minZ, maxZ } = pasture.bounds
          if (distanceSquared(x, z, minX, maxX, minZ, maxZ) <= radius * radius) pastures.push(pasture)
        }
      }
    }
    return pastures
  }

  private pastureIn(gx: number, gz: number, variant: UnicornVariant, load?: (cx: number, cz: number) => void) {
    const firstX = Math.floor(hashAt(gx, 0, gz, this.seed) * 2)
    const firstZ = Math.floor(hashAt(gx, 1, gz, this.seed) * 2)
    for (let offset = 0; offset < 4; offset++) {
      const cx = 2 * gx + (firstX ^ (offset & 1))
      const cz = 2 * gz + (firstZ ^ (offset >> 1))
      if (!this.world.contains(cx * SIZE, cz * SIZE)) continue
      const key = columnKey(cx, cz)
      let column = this.world.columns.get(key)
      if (!column?.data && load) {
        load(cx, cz)
        column = this.world.columns.get(key)
      }
      // Wait for this candidate. Skipping an unknown chunk would make wildlife depend on streaming order.
      if (!column?.data) return
      let cached = this.cache.get(column)
      if (cached?.revision !== column.revision) {
        cached = { revision: column.revision, pasture: this.findPasture(column, variant) }
        this.cache.set(column, cached)
      }
      if (cached.pasture) return cached.pasture
    }
  }

  private findPasture(column: Column, variant: UnicornVariant): UnicornPasture | undefined {
    const { x: cx, z: cz } = column
    const seed = Math.floor(hashAt(cx, 2, cz, this.seed) * 0x100000000)
    const interior = SIZE - 2 * clearance
    const cells = interior ** 2
    // 37 is coprime to the 144 interior cells, so even a small clearing gets visited exactly once.
    for (let attempt = 0; attempt < cells; attempt++) {
      const cell = (seed + attempt * 37) % cells
      const localX = cell % interior, localZ = Math.floor(cell / interior)
      const x = cx * SIZE + clearance + localX
      const z = cz * SIZE + clearance + localZ
      const y = this.world.precipitationCeiling(x, z)
      if (y <= WATERLINE || y + 3 > HEIGHT) continue
      const surface = this.world.voxelAt(x, y - 1, z)
      const high = this.peaks.some(peak => y >= peak.minimum && (x - peak.x) ** 2 + (z - peak.z) ** 2 <= peak.reach ** 2)
      if (!high && variant === 'summit') continue
      const snowy = surface === Block.Snow && this.world.terrain.biome === 'reifgrat'
      const kind = high ? 'summit' : snowy ? 'snow' : variant
      const ground = grazingGround[kind]
      if (!ground.has(surface) || kind === 'snow' && surface !== Block.Snow) continue
      const preferX = hashAt(x, 0, z, seed) < .5
      const maxLength = 2 + Math.floor(hashAt(x, 1, z, seed) * 4)
      for (const alongX of [preferX, !preferX]) {
        const limit = Math.min(maxLength, interior - 1 - (alongX ? localX : localZ))
        for (let length = limit; length >= 2; length--) {
          const dx = alongX ? length : 0, dz = alongX ? 0 : length
          if (clearPasture(this.world, ground, x, y, z, dx, dz)) {
            return { id: columnKey(cx, cz), variant: kind, seed,
              from: [x + .5, y, z + .5], to: [x + dx + .5, y, z + dz + .5],
              bounds: grazingBounds(this.world, ground, column, x, y, z, dx, dz) }
          }
        }
      }
    }
  }
}
