import { smoothstep } from 'slop3.js/animation/interpolation'
import { Block } from '../block-ids'
import type { IslandBiome } from '../biomes'
import type { ColumnVoxels } from '../column-voxels'
import { AREA, SIZE } from '../grid'
import { visitVeins, type Geology } from '../geology'
import { hashAt, noise } from '../noise'
import { PrefabColumn } from '../prefabs/prefab-column'
import type { MoonBiome } from './biomes'
import { moonPrefabs } from './prefabs/catalog'
import { lunarPalette } from './prefabs/palette'
import { LunarSites } from './prefabs/placement'

export const LUNAR_GROUND = 60

/** Reuse the island soundtrack and rock palettes closest to the local minerals. */
const palettes = {
  kratermeer: 'basaltwueste', eisnadeln: 'reifgrat', glutgraeben: 'vulkan', prismenhain: 'kristallhochland', rostplateaus: 'kupfercanyon',
} satisfies Record<MoonBiome, IslandBiome>

type Profile = [relief: number, surface: number, mantle: number, rock: number]

/** A scattered impact basin with a raised lip and a shallow ejecta apron, contained in one grid cell. */
function crater(x: number, z: number, size: number, seed: number) {
  const gx = Math.floor(x / size), gz = Math.floor(z / size)
  const dx = x / size - gx - .35 - hashAt(gx, 1, gz, seed) * .30
  const dz = z / size - gz - .35 - hashAt(gx, 2, gz, seed) * .30
  const radius = .11 + hashAt(gx, 3, gz, seed) * .15
  const r = Math.hypot(dx, dz) / radius
  const rim = smoothstep(.73, 1, r) * smoothstep(1.34, 1, r)
  return size * radius * (rim * .30 - smoothstep(.95, .18, r) * .48)
}

/** The same sampler drives the walking surface, the distant mesh and the survey map. */
export class MoonLandscape {
  readonly palette: IslandBiome
  private plan?: LunarSites

  constructor(readonly biome: MoonBiome, private readonly seed: number, private readonly width: number,
    private readonly settled: boolean) {
    this.palette = palettes[biome]
  }

  /** Finds are planned once from the untouched relief. Moons of earlier generators stay empty. */
  get sites() {
    return this.plan ??= new LunarSites((x, z) => this.natural(x, z)[0], this.width / 2, this.seed,
      lunarPalette(this.biome, this.palette), this.settled ? moonPrefabs[this.biome] : [])
  }

  sample(x: number, z: number): Profile {
    const [height, ...layers] = this.natural(x, z)
    return [this.sites.surface(x, z, height), ...layers]
  }

  private natural(x: number, z: number): Profile {
    const { seed } = this
    const broad = noise(x / 56, z / 56, seed)
    const detail = noise(x / 11, z / 11, seed + 1)
    const dust = hashAt(x, 78, z, seed)
    const [rise, surface, mantle, rock] = this.profile(x, z, broad, detail, dust)
    const basin = crater(x + 24, z - 31, 82, seed + 2) + crater(x, z, 27, seed + 3)
    const relief = (broad - .5) * 13 + (detail - .5) * 4 + rise + basin * (this.biome === 'kratermeer' ? 1.65 : .55)
    const edge = this.width / 2 - Math.max(Math.abs(x + .5), Math.abs(z + .5))
    const rim = smoothstep(32, 0, edge) * (23 + 26 * detail)
    const height = LUNAR_GROUND + Math.round(relief * smoothstep(23, 45, Math.hypot(x, z)) + rim)
    return [height, surface, mantle, rock]
  }

  private profile(x: number, z: number, broad: number, detail: number, dust: number): Profile {
    const { seed } = this
    switch (this.biome) {
      case 'kratermeer': {
        const mare = broad + detail * .27 < .47
        const top = mare ? Block.GraveShale : dust < .09 ? Block.Pumice : Block.PaleScree
        return [mare ? -2 : 0, top, mare ? Block.Basalt : Block.Tuff, Block.Granite]
      }
      case 'eisnadeln': {
        const ice = noise(x / 8 + broad * 4, z / 20, seed + 6)
        const spike = Math.pow(smoothstep(.48, .98, ice), 3) * (14 + 31 * detail)
        return [spike, spike > 3 ? Block.Rimeglass : detail > .52 ? Block.Ice : Block.Snow, Block.Ice, Block.RimeShale]
      }
      case 'glutgraeben': {
        const fault = Math.abs(noise(x / 29 + detail * .27, z / 43, seed + 4) - .5)
        const trench = smoothstep(.16, .008, fault)
        const top = fault < .036 ? Block.Emberstone : fault < .12 ? Block.Obsidian : dust < .24 ? Block.Cinder : Block.Basalt
        return [7 - trench * 17, top, Block.ScarRock, Block.Basalt]
      }
      case 'prismenhain': {
        const gx = Math.floor(x / 14), gz = Math.floor(z / 14)
        const dx = Math.abs(x - 14 * gx - 4 - 6 * hashAt(gx, 1, gz, seed))
        const dz = Math.abs(z - 14 * gz - 4 - 6 * hashAt(gx, 2, gz, seed))
        const r = Math.max(dx, dz, (dx + dz) * .72)
        const rise = (7 + 24 * hashAt(gx, 3, gz, seed)) * smoothstep(3.9, 1.3, r)
        const top = rise > 3 ? (r < 1 ? Block.Quartz : Block.Amethyst) : detail > .63 ? Block.BlueSlate : Block.VioletTuff
        return [rise, top, rise > 3 ? Block.AmethystVault : Block.VioletTuff, Block.BlueSlate]
      }
      case 'rostplateaus': {
        const steps = smoothstep(.36, .64, broad * .82 + detail * .18)
        const ledge = Math.round(steps * 4) * 6
        return [ledge - 8, steps > .96 ? Block.RedSand : detail < .36 ? Block.RedDust : Block.Ruststone,
          Block.RedClay, Block.Terracotta]
      }
    }
  }

  column(cx: number, cz: number, geology: Geology) {
    const left = cx * SIZE, north = cz * SIZE
    const profiles = Array.from({ length: AREA }, (_, i) => this.sample(left + i % SIZE, north + Math.floor(i / SIZE)))
    const sites = this.sites.at(cx, cz)
    const peak = Math.max(...profiles.map(([height]) => height), ...sites.map(site => site.columnTop(cx, cz)), LUNAR_GROUND + 24)
    const data = new Uint16Array(Math.ceil((peak + 2) / SIZE) * SIZE * AREA)
    for (let i = 0; i < AREA; i++) {
      const [height, top, fill, rock] = profiles[i]
      for (let y = 0; y <= height; y++) data[i + y * AREA] = y === height ? top : y > height - 4 ? fill : rock
    }
    visitVeins(geology, left, north, 1, peak, (i, y, block) => {
      if (y < profiles[i][0] - 4) data[i + y * AREA] = block
    })
    const brush = new PrefabColumn(data, cx, cz)
    for (const site of sites) brush.place(site)
    const sections: ColumnVoxels['sections'] = new Map()
    return { data, sections, oceanFloor: null }
  }
}
