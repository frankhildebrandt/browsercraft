import { Block } from './block-ids'
import type { IslandBiome } from './biomes'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'

interface Habitat {
  land?: readonly [light: number, companion: number, coverage: number]
  lake?: readonly [light: number, coverage: number]
  coast?: readonly [light: number, coverage: number]
  seaGrowth?: number
}

const habitats: Partial<Record<IslandBiome, Habitat>> = {
  mondseen: { land: [Block.Moonbell, Block.GlowMoss, .12], lake: [Block.Starwort, .52], seaGrowth: .13 },
  leuchtmoor: { land: [Block.VeilMushroom, Block.BogFern, .15], lake: [Block.Lanternweed, .42],
    coast: [Block.Lanternweed, .19], seaGrowth: .22 },
  kelpkueste: { land: [Block.GlowMoss, Block.BogFern, .035], coast: [Block.Lanternweed, .12], seaGrowth: .46 },
  perlenlagune: { coast: [Block.Starwort, .21], seaGrowth: .25 },
  nebelwald: { land: [Block.VeilMushroom, Block.BogFern, .078], lake: [Block.Lanternweed, .28] },
  sumpf: { land: [Block.GlowMoss, Block.BogFern, .084], coast: [Block.Lanternweed, .09], seaGrowth: .25 },
  mangroven: { land: [Block.GlowMoss, Block.BogFern, .05], coast: [Block.Lanternweed, .09], seaGrowth: .23 },
  suedsee: { coast: [Block.Starwort, .072], seaGrowth: .22 },
  kristallhochland: { land: [Block.Moonbell, Block.GlowMoss, .042], lake: [Block.Starwort, .31] },
  smaragdtal: { lake: [Block.Starwort, .18] },
  vulkan: { seaGrowth: .045 },
  basaltwueste: { seaGrowth: .045 },
  salzpfanne: { seaGrowth: .045 },
  sporendelta: { land: [Block.GroundSpore, Block.BogFern, .1], lake: [Block.TideBlossom, .32], seaGrowth: .32 },
  flutgarten: { coast: [Block.TideBlossom, .47], seaGrowth: .43 },
  nebelterrassen: { land: [Block.GlowMoss, Block.BogFern, .05], lake: [Block.TideBlossom, .31] },
  daemmerhain: { land: [Block.GroundSpore, Block.Moonbell, .16], lake: [Block.Starwort, .33], seaGrowth: .19 },
  sonnengeoden: { land: [Block.GlowMoss, Block.GroundSpore, .08], lake: [Block.TideBlossom, .34] },
  wurzelwildnis: { land: [Block.GroundSpore, Block.BogFern, .11], lake: [Block.Lanternweed, .29] },
  sturmwerften: { coast: [Block.TideBlossom, .15], seaGrowth: .3 },
  windklamm: { seaGrowth: .34 },
}

export class IslandFlora {
  private readonly habitat: Habitat

  constructor(biome: IslandBiome, private readonly seed: number) {
    this.habitat = habitats[biome] ?? {}
  }

  land(x: number, y: number, z: number, ground: number): number | undefined {
    const { land } = this.habitat
    if (!land || Math.hypot(x, z) < 10 || y > 128 ||
      ground === Block.Lava || ground === Block.Ice || ground === Block.Snow) return
    const patch = noise(x / 10, z / 10, this.seed + 1329)
    if (hashAt(x, 1330, z, this.seed) >= land[2] * (.2 + patch * 1.4)) return
    return hashAt(x, 1331, z, this.seed) < .36 + patch * .25 ? land[0] : land[1]
  }

  /** Root plants in the shelf or lake bed and leave open water above the tallest fronds. */
  underwater(x: number, floor: number, z: number, level: number, frozen: boolean) {
    const depth = level - floor
    if (floor < 1 || depth < 3 || depth > 23) return
    const isLake = level > WATERLINE
    const luminous = isLake ? this.habitat.lake : this.habitat.coast
    const patch = noise(x / 7, z / 7, this.seed + 1332)
    const colony = .18 + patch ** 2 * 1.45
    if (!frozen && luminous && hashAt(x, 1333, z, this.seed) < luminous[1] * colony) return { id: luminous[0], height: 1 }
    const coverage = isLake ? .18 : this.habitat.seaGrowth ?? .12
    if (hashAt(x, 1334, z, this.seed) >= coverage * colony) return
    const stalk = !isLake && depth >= 7 && hashAt(x, 1335, z, this.seed) < .72
    return stalk ? { id: Block.RibbonKelp, height: Math.min(depth - 2, 2 + Math.floor(patch * 5)) } :
      { id: Block.Eelgrass, height: 1 }
  }
}
