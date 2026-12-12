import { biomes } from './biomes'
import type { BiomeId, LegacyBiomeId } from './biomes'
import { AlpineRelief } from './alpine-relief'
import { AlpineStrata } from './alpine-strata'
import type { AlpineRange } from './alpine-ranges'
import { BiomeVariation, REGIONAL_TERRAIN_HEIGHT } from './biome-variation'
import type { MountainPoint } from './mountain-spine'
import { expansionProfile } from './expanded-biomes'
import type { ExpeditionDensity } from './expedition-density'
import { FjordRelief } from './fjord-relief'
import { expandedRelief } from './island-relief'
import { Block } from './block-ids'
import { HarborRelief } from './harbor-relief'
import { HEIGHT } from './grid'
import type { IslandShape } from './island-shape'
import { hashAt, noise } from './noise'
import { MountainAscents } from './mountain-ascent'
import { isMountainBiome } from './mountain-biomes'
import { MountainLandform } from './mountain-landform'
import { CrownMarch } from './crown-biome'
import { steppeHeight, steppeLayer } from './steppe-biome'
import { necropolisTerrace } from './necropolis-biome'
import { RiftRelief } from './rift-relief'
import { coastalSummits } from './mountain-summit'
import { islandCoastHeight, WATERLINE } from './ocean'
import { UrbanRegion } from './urban-region'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (min: number, max: number, value: number) => {
  const t = clamp((value - min) / (max - min))
  return t * t * (3 - 2 * t)
}

function snowyRock(height: number, snowline: number, windExposure: number) {
  return height >= snowline - 9 && (height < snowline + 18 || windExposure > .65)
}

export class BiomeLandscape {
  private readonly landmark: [number, number]
  private readonly alpine?: AlpineRelief
  private readonly alpineStrata?: AlpineStrata
  private readonly mountain?: MountainLandform
  private readonly variation?: BiomeVariation
  private readonly foothills: number
  private readonly harbor?: HarborRelief
  readonly urban?: UrbanRegion
  readonly fjord?: FjordRelief
  readonly rift?: RiftRelief
  private readonly crown?: CrownMarch
  readonly ascents?: MountainAscents
  readonly expanded
  private readonly volcanic
  readonly terrainHeight: number
  readonly summitHints: readonly MountainPoint[]

  constructor(readonly id: BiomeId, private readonly seed: number, private readonly outline: IslandShape, density: ExpeditionDensity,
    alpineHorns: boolean, readonly alpineRange?: AlpineRange) {
    this.landmark = outline.point(-.38, -.32)
    this.expanded = expansionProfile(id)
    if (id === 'windklamm') this.fjord = new FjordRelief(seed, outline)
    if (id === 'rotbruch') this.rift = new RiftRelief(seed, outline)
    if (id === 'kronenfall') this.crown = new CrownMarch(seed, outline.scale)
    this.volcanic = this.expanded?.lava || id === 'vulkan'
    if (id === 'alpen') {
      this.alpine = new AlpineRelief(seed, outline, this.landmark, alpineHorns, alpineRange)
      if (alpineHorns) this.alpineStrata = new AlpineStrata(seed, alpineRange)
    } else this.variation = new BiomeVariation(id, seed, outline.scale, this.landmark)
    const mountain = isMountainBiome(id)
    if (this.alpine || mountain || id === 'klippen' || id === 'frostfjord' || id === 'smaragdtal' || id === 'reifgrat' || id === 'windnadeln') {
      this.harbor = new HarborRelief(seed, outline)
    }
    if (mountain) this.mountain = new MountainLandform(id, seed, outline, (x, z) => this.harbor!.protects(x, z))
    this.terrainHeight = this.alpine || this.mountain ? HEIGHT - 32 : this.fjord ? 320 : REGIONAL_TERRAIN_HEIGHT
    this.foothills = this.alpine ? 90 * (1 - Math.exp(-.072 * Math.max(0, outline.scale - 8))) : 0
    const ground = (x: number, z: number) => this.naturalSurface(x, z)
    if (id === 'urban' && (density === 'normal' || density === 'reich')) this.urban = new UrbanRegion(seed, outline, ground, density === 'reich')
    const summits = this.alpine?.summits ?? this.mountain?.summits(outline, ground) ??
      (id === 'klippen' ? coastalSummits(outline, ground) : undefined)
    this.summitHints = summits ?? []
    if (summits) {
      const pointedSummits = this.alpine !== undefined && alpineHorns
      this.ascents = new MountainAscents(seed, outline, summits, ground, pointedSummits)
      if (this.alpine && pointedSummits && !this.ascents.routes.length) {
        this.alpine.moderateHorns()
        this.ascents = new MountainAscents(seed, outline, summits, ground, pointedSummits)
      }
    }
  }

  get profile() { return biomes[this.id] }
  get alpineSummitHints() { return this.alpine?.summits ?? [] }
  get mountainRock() {
    if (this.alpine) return Block.Granite
    if (this.fjord) return Block.FjordGneiss
    return Block.Stone
  }
  get harborProfile() { return this.harbor?.name }
  rockColumn(x: number, z: number) { return this.alpineStrata?.column(x, z) }

  /** The view from the island center toward the alpine landmark; the generator orients the starter trees by it. */
  get spawnLook() { return this.lookFrom([.5, this.surface(0, 0) + 1, .5]) }

  /** Yaw and pitch from a standing position toward the alpine landmark, raised a little toward its summit. */
  lookFrom([ox, oy, oz]: readonly [number, number, number]) {
    if (!this.alpine) return
    const [x, z] = this.alpine.landmark.map(Math.round)
    const rise = this.surface(x, z) - (oy - 1) - 2.6
    return { yaw: Math.atan2(ox - x, oz - z), pitch: .66 * Math.atan2(rise, Math.hypot(x - ox, z - oz)) }
  }

  surface(x: number, z: number, distanceToCoast = this.outline.inlandDistance(x, z)) {
    const raw = this.naturalSurface(x, z, distanceToCoast)
    const natural = this.urban?.height(x, z, raw) ?? raw
    const graded = this.ascents?.height(x, z, natural) ?? natural
    if (graded === natural) return Math.floor(natural)
    const clearing = smooth(14, 25, Math.hypot(x, z))
    const shore = smooth(2, 9, distanceToCoast)
    const harbor = 1 - smooth(16, 21, z) * (1 - smooth(13, 19, Math.abs(x)))
    return Math.floor(natural + (graded - natural) * clearing * shore * harbor)
  }

  private naturalSurface(x: number, z: number, distanceToCoast = this.outline.inlandDistance(x, z)) {
    const broad = noise(x / 58, z / 58, this.seed)
    const hills = noise(x / 25, z / 25, this.seed + 2)
    const detail = noise(x / 9, z / 9, this.seed + 3)
    const distance = Math.hypot(x, z)
    const clearing = 1 - smooth(5, 22, distance)
    const start = this.id === 'urban' ? 38 : 36
    const cliff = this.id === 'klippen' && (Math.abs(x) > 9 || z < 0) ? 1.54 : 1
    const coast = distanceToCoast * cliff
    const landward = this.alpine ? coast + Math.max(0, coast - 10) * .65 : coast
    const hill = this.foothills && coast > 16 ? this.foothills * smooth(16, 100, coast) *
      smooth(.33, .83, noise(x / 345, z / 420, this.seed + 972)) * (.54 + .46 * hills) : 0
    const relief = this.relief(x, z, broad, hills, detail) + hill
    const natural = this.alpine?.height(x, z, relief, landward) ?? this.variation?.height(relief, x, z) ?? relief
    const inland = natural * (1 - clearing) + start * clearing
    if (this.volcanic && coast > 17) {
      const rim = this.lavaRadius(x, z)
      if (rim <= 1) return WATERLINE + 9
      if (rim < 1.65) return Math.floor(Math.max(WATERLINE + 10 + (1.65 - rim) * 11, inland))
    }
    const coastal = islandCoastHeight(landward, inland)
    if (this.crown) return this.crown.height(coastal, x, z, coast)
    if (this.id === 'grauweite') return steppeHeight(coastal, x, z, coast, this.seed, this.outline.scale)
    if (this.id === 'nebelkrone') return necropolisTerrace(coastal, x, z, coast, this.seed, this.outline.scale)
    if (this.fjord) return this.fjord.height(coastal, x, z, coast)
    if (this.rift) return this.rift.height(coastal, x, z, coast)
    const height = Math.min(this.terrainHeight - 4, this.mountain?.height(coastal, x, z, coast) ?? coastal)
    return this.harbor?.height(height, x, z, distanceToCoast) ?? height
  }

  private relief(x: number, z: number, broad: number, hills: number, detail: number) {
    const ridge = 1 - Math.abs(2 * hills - 1)
    const hill = Math.max(0, 1 - this.radius(x, z, 64))
    if (this.expanded) return expandedRelief(this.expanded.relief, x - this.landmark[0], z - this.landmark[1], broad, hills, detail)
    switch (this.id as LegacyBiomeId) {
      case 'mediterran': return 31 + broad * 10 + hills * 12 + detail * 4 + hill * 15
      case 'sumpf': return 26 + broad * 6 + hills * 5 + detail * 2 - 3 * (1 - smooth(.22, .48, hills))
      case 'wueste': {
        const dune = .5 + .5 * Math.sin(x * .106 + z * .061 + hills * 4 + broad * 2)
        return 31 + broad * 9 + dune ** 2 * (5 + hills * 14) + detail * 2
      }
      case 'steppe': return 32 + broad * 10 + hills * 5 + detail * 1.8 + hill * 5
      case 'vulkan': {
        const radius = this.radius(x, z, 31) + (detail - .5) * .21
        const rim = Math.exp(-((radius - .8) ** 2) / .12)
        return 33 + broad * 8 + hills * 4 + rim * (33 + detail * 9) - (1 - smooth(.28, .72, radius)) * 3
      }
      case 'urban': return 34 + broad * 8 + detail * 2
      case 'regenwald': return 30 + broad * 11 + hills * 16 + detail * 5 + hill * 16 - 8 * (1 - smooth(.19, .41, broad))
      case 'nadelwald': return 32 + broad * 11 + hills * 13 + detail * 4 + hill * 13
      case 'schlamm': return 29 + broad * 7 + hills * 4 + ridge * 3 - 6 * (1 - smooth(.05, .25, ridge))
      case 'winterlande': {
        const pond = smooth(.2, .63, this.radius(x, z, 21))
        return 25 + (broad * 11 + hills * 9 + detail * 2 + hill * 11) * pond
      }
      case 'alpen': return 32 + 10 * broad + ridge ** 3 * 8
      case 'klippen': return 46 + broad * 10 + hills * 4 + detail * 3 + hill * 9
      case 'suedsee': return 31 + broad * 5 + hills * 4 + detail * 2 - 8 * (1 - smooth(.24, .72, this.radius(x, z, 33)))
    }
  }

  layer(x: number, z: number, height: number): [top: number, fill: number] {
    const [ground, fill, coast] = this.profile.terrain
    const distance = this.outline.inlandDistance(x, z)
    const detail = noise(x / 14, z / 14, this.seed + 41)
    if (this.volcanic && distance > 17 && this.lavaRadius(x, z) <= 1) return [Block.Lava, Block.Obsidian]
    if (distance < -10) return [Block.Sand, Block.Sand]
    if (this.fjord) return this.fjord.layer(x, z, height, detail)
    if (this.crown) return this.crown.layer(x, z, height, distance, detail)
    if (this.id === 'grauweite') return steppeLayer(height, distance, detail)
    if (this.rift) return this.rift.layer(x, z, height, distance, detail)
    if (height <= WATERLINE + 2 && (distance < 18 || height <= WATERLINE)) {
      if (this.id === 'suedsee' && height >= WATERLINE - 9 && height < WATERLINE - 1 && detail > .53) return [Block.Coral, Block.Sand]
      return [coast, fill]
    }
    if (this.expanded) {
      const mountain = this.mountain?.rock(x, z, height)
      if (this.id === 'koenigsgipfel' && mountain === Block.Snow && detail > .49) return [Block.SnowyGranite, fill]
      if (mountain !== undefined) return [mountain, fill]
      const crest = this.expanded.frozen ? height > 62 || detail > .78 : detail > .58 || (height > 55 && detail > .45)
      return [crest ? this.expanded.accent : ground, fill]
    }
    switch (this.id as LegacyBiomeId) {
      case 'mediterran':
        return [height > 47 || detail > .67 ? Block.Limestone : detail < .34 ? Block.Terracotta : ground, fill]
      case 'sumpf':
        return [height <= WATERLINE + 4 && detail < .54 ? Block.Mud : ground, fill]
      case 'wueste':
        if (Math.hypot(x - 1, z - 9) < 6) return [Block.Meadow, Block.Earth]
        return [height > 49 && detail > .56 ? Block.Sandstone : ground, fill]
      case 'steppe':
        return [detail < .37 ? Block.RedClay : ground, fill]
      case 'vulkan': {
        const radius = this.radius(x, z, 31)
        if (radius < .42 && detail > .39) return [Block.Emberstone, Block.Basalt]
        return [height > 51 || detail > .57 ? Block.Basalt : ground, fill]
      }
      case 'urban':
        return [this.urban?.surface(x, z) ?? Block.Meadow, fill]
      case 'regenwald':
        return [detail < .36 ? Block.Meadow : ground, fill]
      case 'nadelwald':
        return [height > 54 ? Block.Stone : detail < .36 ? Block.Meadow : ground, fill]
      case 'schlamm':
        return [detail > .65 ? Block.Silt : ground, fill]
      case 'winterlande':
        return [ground, fill]
      case 'alpen': {
        const alpine = this.alpine!
        const snowline = alpine.snowline + detail * 28
        const glacier = alpine.glacier(x, z, height)
        if (this.alpineStrata) {
          const exposed = this.alpineRange && height > WATERLINE + 24 && height <= alpine.grassline &&
            (height - this.surface(x - 3, z) > 10 || height - this.surface(x + 3, z) > 10 ||
              height - this.surface(x, z - 3) > 10 || height - this.surface(x, z + 3) > 10)
          return this.alpineStrata.surface(x, z, height, snowline, exposed ? -Infinity : alpine.grassline, glacier)
        }
        const top = glacier ? Block.Ice : snowyRock(height, snowline, noise(x / 34, z / 42, this.seed + 123))
          ? Block.SnowyGranite : height >= snowline ? Block.Snow :
          height > alpine.treeline - 7 ? Block.Granite : ground
        return [top, fill]
      }
      case 'klippen':
        return [height <= 36 || detail > .72 ? Block.Shale : ground, fill]
      case 'suedsee':
        return [height > 38 && detail > .56 ? Block.Meadow : ground, fill]
    }
  }

  frozen(x: number, z: number, surface: number) {
    return (this.id === 'winterlande' || this.expanded?.frozen) && surface < WATERLINE && this.outline.inlandDistance(x, z) > 17
  }

  treeChance(x: number, z: number, height: number, forest: number) {
    const treeline = this.alpine?.treeline ?? (this.fjord ? 145 : 81)
    if (height <= WATERLINE || height > treeline) return 0
    if (this.ascents?.reserves(x, z, 3)) return 0
    if (this.volcanic && this.lavaRadius(x, z) < 1.65) return 0
    if (this.urban?.reserves(x, z)) return 0
    if (this.id === 'wueste' && Math.hypot(x - 1, z - 9) > 7) return 0
    if (this.id === 'vulkan' && this.radius(x, z, 31) < 1.24) return 0
    return this.profile.density * (.32 + forest * .95) * (this.variation?.treeCover(x, z) ?? 1) *
      (this.fjord?.treeCover(x, z, height) ?? this.crown?.treeCover(x, z) ?? 1)
  }

  decoration(x: number, z: number, height: number, top: number): readonly number[] {
    if (height <= WATERLINE || Math.hypot(x, z) < 8) return []
    const choice = hashAt(x, 182, z, this.seed)
    if (this.id === 'grauweite' && height > WATERLINE + 7 &&
      (top === Block.WindLimestone || top === Block.SteppeDust) && choice < .0015) return [Block.LimeRib]
    if (this.rift && top === Block.Sulfur && choice < .075) return [Block.SulfurGlass]
    if (this.id === 'wueste' && top === Block.DuneSand && choice < .012) {
      return Array(2 + Math.floor(hashAt(x, 11, z, this.seed) * 4)).fill(Block.Cactus)
    }
    if (this.id === 'sumpf' && top === Block.Mud && choice < .14) return [Block.Reeds]
    if (this.id === 'regenwald' && top === Block.JungleSoil && choice < .027) return [Block.Bamboo, Block.Bamboo, Block.Bamboo]
    return []
  }

  private radius(x: number, z: number, scale: number) {
    return Math.hypot(x - this.landmark[0], z - this.landmark[1]) / scale
  }

  private lavaRadius(x: number, z: number) {
    return this.radius(x, z, this.id === 'basaltwueste' ? 13 : 9) + (noise(x / 13, z / 13, this.seed + 37) - .5) * .36
  }
}
