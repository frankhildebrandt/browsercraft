import { architectureDirections } from '../../blocks/geometry'
import { columnKey, SIZE, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { Terrain } from '../terrain'
import { caveStyle, type CaveStyle } from './cave-biomes'
import type { CaveMouth } from './cave-mouth'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import type { CaveRoof } from 'slop3.js/voxel/caves'
import { CaveSystem, stampCaveSystems } from './cave-system'
import type { Underground } from './underground'

const TILE = 160
const HALF = TILE / 2
const CACHE = 96
const owner = (at: number) => Math.floor((at + HALF) / TILE)
const round = (value: number) => Math.round(value)

/** Separate chambers of generators 44 to 97, derived per district on demand. */
export class SubsurfaceCaves implements Underground {
  private readonly districts = new Map<string, { system: CaveSystem; anchor: Vec3 } | undefined>()
  private readonly exposed: CaveSystem

  constructor(private readonly terrain: Terrain, private readonly seed: number) {
    this.exposed = new CaveSystem(seed + 8205)
  }

  private inland(x: number, z: number) {
    const t = this.terrain
    return t.edgeDistance(x, z) >= 16 && t.surface(x, z) > t.waterlineAt(x, z) + 3
  }

  private district(tx: number, tz: number) {
    const key = columnKey(tx, tz)
    if (this.districts.has(key)) {
      const cached = this.districts.get(key)
      this.districts.delete(key)
      this.districts.set(key, cached)
      return cached
    }
    if (this.districts.size >= CACHE) this.districts.delete(this.districts.keys().next().value!)
    const district = this.buildDistrict(tx, tz)
    this.districts.set(key, district)
    return district
  }

  private buildDistrict(tx: number, tz: number) {
    const roll = (tag: number) => hashAt(tx, tag, tz, this.seed)
    const core = tx === 0 && tz === 0
    if (!core && roll(8200) < .29) return
    for (let i = 0; i < 6; i++) {
      const x = tx * TILE + round(46 * (roll(8210 + i * 2) - .5))
      const z = tz * TILE + round(46 * (roll(8211 + i * 2) - .5))
      if (!this.inland(x, z)) continue
      const anchor: Vec3 = [x, Math.min(this.terrain.surface(x, z) - 23, 9 - Math.floor(roll(8230) * 28)), z]
      const style = caveStyle(this.terrain.biome, core ? .51 : roll(8231))
      const system = new CaveSystem(this.seed ^ Math.floor(roll(8232) * 2 ** 32))
      system.chamber(anchor, style, 'shelf', roll(8233) < .44 || core)

      const angle = roll(8234) * Math.PI * 2
      const spread = 24 + roll(8235) * 7
      const dx = round(Math.cos(angle) * spread), dz = round(Math.sin(angle) * spread)
      const lower: Vec3 = [x + dx, anchor[1] - 27 - Math.floor(roll(8236) * 30), z + dz]
      if (this.inland(lower[0], lower[2])) {
        system.chamber(lower, caveStyle(this.terrain.biome, core ? .53 : roll(8237)), 'deep', roll(8238) < .28)
        if (core || roll(8239) > .22) system.connect(anchor, lower, 6 * (roll(8240) - .5))
      }
      const side: Vec3 = [x - dz, anchor[1] - 6 - Math.floor(roll(8241) * 10), z + dx]
      if (roll(8242) > .40 && this.inland(side[0], side[2])) {
        system.chamber(side, caveStyle(this.terrain.biome, roll(8243)), 'shelf', false)
        if (roll(8244) > .48) system.connect(anchor, side, roll(8245) * 7 - 3.5, 2.6)
      }
      return { system, anchor }
    }
  }

  connectMouth(mouth: CaveMouth, style: CaveStyle) {
    const [sx, sy, sz] = mouth.interior
    const [dx, dz] = architectureDirections[mouth.direction]
    const offset = hashAt(sx, 8270, sz, this.seed) < .5 ? -1 : 1
    const bend = 5 * offset
    const chamber: Vec3 = [sx + dx * 16 - dz * bend, sy - 9, sz + dz * 16 + dx * bend]
    if (!this.inland(chamber[0], chamber[2])) {
      chamber[0] = sx
      chamber[2] = sz
    }
    chamber[1] = Math.min(chamber[1], this.terrain.surface(chamber[0], chamber[2]) - 18)
    this.exposed.chamber(chamber, style, 'shelf', hashAt(sx, 8272, sz, this.seed) < .26)
    this.exposed.connect(mouth.interior, chamber, 2 * offset, 3)

    const branch: Vec3 = [chamber[0] + dz * bend * 4, chamber[1] - 5, chamber[2] - dx * bend * 4]
    if (hashAt(sx, 8274, sz, this.seed) < .57 && this.inland(branch[0], branch[2])) {
      branch[1] = Math.min(branch[1], this.terrain.surface(branch[0], branch[2]) - 18)
      const chamberStyle = style === 'magma' ? 'geode' : caveStyle(this.terrain.biome, hashAt(sx, 8275, sz, this.seed))
      this.exposed.chamber(branch, chamberStyle, 'shelf', hashAt(sx, 8276, sz, this.seed) < .23)
      this.exposed.connect(chamber, branch, -2 * offset, 2.65)
    }

    const candidate = this.district(owner(chamber[0]), owner(chamber[2]))?.anchor
    if (candidate && hashAt(sx, 8273, sz, this.seed) < .58 &&
      Math.hypot(candidate[0] - chamber[0], candidate[2] - chamber[2]) < 44 && Math.abs(candidate[1] - chamber[1]) < 30) {
      this.exposed.connect(chamber, candidate, 4 * offset)
    }
  }

  stamp(brush: VoxelBrush, cx: number, cz: number, roof: CaveRoof) {
    stampCaveSystems(this.at(cx, cz), brush, cx, cz, roof)
  }

  private at(cx: number, cz: number) {
    const system = this.district(owner(cx * SIZE), owner(cz * SIZE))?.system
    return system ? [this.exposed, system] : [this.exposed]
  }
}
