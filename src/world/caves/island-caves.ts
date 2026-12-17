import { Block } from '../block-ids'
import { type TrailGround, trailKey } from '../graded-trail'
import { chunkOf, columnKey } from '../grid'
import { hashAt } from '../noise'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import type { Terrain } from '../terrain'
import { CaveMouth, type CaveEntrance } from './cave-mouth'
import { caveName, caveStyle, type CaveStyle } from './cave-biomes'
import { stampCaveSystems } from './cave-system'
import type { CaveRoof } from 'slop3.js/voxel/caves'
import { SubsurfaceCaves } from './subsurface-caves'

type Connect = (entrance: CaveEntrance, free: (x: number, z: number) => boolean) => boolean

/** Survey the entrances once and stamp only the caves overlapping the generated chunk. */
export class IslandCaves {
  readonly entrances: CaveEntrance[] = []
  private readonly mouths = new Map<string, CaveMouth[]>()
  private readonly cuts = new Map<number, number>()
  private readonly subsurface: SubsurfaceCaves

  constructor(terrain: Terrain, seed: number, blocked: (x: number, z: number) => boolean, connect: Connect) {
    this.subsurface = new SubsurfaceCaves(terrain, seed)
    const [dockX, , dockZ] = terrain.dock.trailHead
    const protectedGround = (x: number, z: number) => x < terrain.minX + 12 || x > terrain.maxX - 12 ||
      z < terrain.minZ + 12 || z > terrain.maxZ - 12 || Math.hypot(x, z) < 24 ||
      terrain.dock.reserves(x - 1, x + 1, z - 1, z + 1) || blocked(x, z)
    const native: TrailGround = (x, z) => {
      if (protectedGround(x, z)) return
      const y = terrain.surface(x, z)
      if (y > terrain.waterlineAt(x, z) + 7 && terrain.naturalSurfaceBlock(x, z, y) !== Block.Lava) return [x, y, z]
    }
    const max = terrain.discoveryDensity === 'reich' && Math.min(terrain.width, terrain.depth) >= 384 ? 2 : 1
    const ground = { surface: (x: number, z: number) => terrain.surface(x, z), dry: (x: number, z: number) => terrain.waterlineAt(x, z),
      blocked: (x: number, z: number) => protectedGround(x, z) || this.cuts.has(trailKey(x, z)) ||
        terrain.naturalSurfaceBlock(x, z) === Block.Lava }
    const radii = [28, 44, 62, 84, 110, 148, 200, 270, 355]
    for (const [band, radius] of radii.entries()) {
      for (let i = 0; i < 10; i++) {
        const angle = (i + hashAt(band, 920, i, seed)) / 10 * Math.PI * 2
        const start = native(dockX + Math.round(Math.cos(angle) * radius), dockZ + Math.round(Math.sin(angle) * radius))
        if (!start || this.entrances.some(({ approach }) => Math.hypot(start[0] - approach[0], start[2] - approach[2]) < 50)) continue
        const first = Math.floor(hashAt(start[0], 901, start[2], seed) * 4)
        const gorge = start[1] > ground.dry(start[0], start[2]) + 20 && hashAt(start[0], 902, start[2], seed) > .40
        const style = caveStyle(terrain.biome, hashAt(start[0], 903, start[2], seed))
        const name = caveName(style, gorge) + (this.entrances.length ? ' am Höhenweg' : '')
        const mouth = [0, 1, 2, 3].map(offset => (first + offset) % 4).map(direction =>
          CaveMouth.survey(start, name, gorge ? 'gorge' : 'cave', direction, seed, ground)).find(candidate => candidate)
        if (!mouth || !connect(mouth.entrance, (x, z) => !mouth.cuts.has(trailKey(x, z)) && !this.cuts.has(trailKey(x, z)))) continue
        this.add(mouth, style)
        if (this.entrances.length >= max) return
      }
    }
  }

  private add(mouth: CaveMouth, style: CaveStyle) {
    this.entrances.push(mouth.entrance)
    this.subsurface.connectMouth(mouth, style)
    const columns = new Set<string>()
    for (const { x, z } of mouth.cuts.values()) {
      columns.add(columnKey(chunkOf(x), chunkOf(z)))
      const floor = mouth.surface(x, z)
      if (floor !== undefined) this.cuts.set(trailKey(x, z), floor)
    }
    for (const key of columns) {
      const list = this.mouths.get(key)
      if (list) list.push(mouth)
      else this.mouths.set(key, [mouth])
    }
  }

  surface(x: number, z: number) { return this.cuts.get(trailKey(x, z)) }

  *surfaceCuts() { yield* this.cuts }

  stamp(brush: VoxelBrush, cx: number, cz: number, rock: number, roof: CaveRoof) {
    const bedrock = (x: number, z: number) => Math.min(roof(x, z), (this.surface(x, z) ?? Infinity) - 2)
    stampCaveSystems(this.subsurface.at(cx, cz), brush, cx, cz, bedrock)
    for (const mouth of this.mouths.get(columnKey(cx, cz)) ?? []) mouth.stamp(brush, rock)
  }
}
