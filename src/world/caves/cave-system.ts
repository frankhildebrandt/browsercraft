import { chunkOf, columnKey, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import { caveLiquid, type CaveStyle } from './cave-biomes'
import { CaveLandmark } from './cave-landmark'
import { CaveVolume, caveTube, type CaveRoof } from 'slop3.js/voxel/caves'

interface PassageColumn { volumes: CaveVolume[]; landmarks: CaveLandmark[] }

/** Index each chamber and passage by chunk before any voxel storage is allocated. */
export class CaveSystem {
  private readonly columns = new Map<string, PassageColumn>()

  constructor(private readonly seed: number) {}

  chamber(at: Vec3, style: CaveStyle, depth: 'shelf' | 'deep', developed: boolean, dry = false) {
    const roll = (tag: number) => hashAt(at[0], tag, at[2], this.seed)
    const height = depth === 'deep' ? 8 + Math.floor(roll(811) * 6) : 6 + Math.floor(roll(811) * 4)
    const floor = at[1] - height + 2
    const block = dry ? undefined : caveLiquid(style)
    const volume = new CaveVolume(at, [9 + Math.floor(roll(812) * 7), height, 9 + Math.floor(roll(813) * 8)],
      this.seed, floor, block === undefined ? undefined : { block, level: floor + 2 })
    const landmark = new CaveLandmark(volume, style, this.seed, developed)
    this.index(volume, column => { column.volumes.push(volume); column.landmarks.push(landmark) })
    return volume
  }

  connect(from: Vec3, to: Vec3, bend: number, width?: number) {
    for (const shape of caveTube(from, to, this.seed, bend, width)) this.index(shape, column => column.volumes.push(shape))
  }

  at(cx: number, cz: number) { return this.columns.get(columnKey(cx, cz)) }

  protected index(shape: CaveVolume, add: (column: PassageColumn) => void) {
    for (let cz = chunkOf(shape.minZ); cz <= chunkOf(shape.maxZ); cz++) for (let cx = chunkOf(shape.minX); cx <= chunkOf(shape.maxX); cx++) {
      const key = columnKey(cx, cz)
      let column = this.columns.get(key)
      if (!column) this.columns.set(key, column = { volumes: [], landmarks: [] })
      add(column)
    }
  }
}

export function stampCaveSystems(systems: readonly CaveSystem[], brush: VoxelBrush, cx: number, cz: number, roof: CaveRoof) {
  const chunks = systems.flatMap(system => system.at(cx, cz) ?? [])
  if (!chunks.length) return
  for (const { volumes } of chunks) for (const volume of volumes) volume.stamp(brush, roof)
  for (const { volumes } of chunks) for (const volume of volumes) volume.stamp(brush, roof, true)
  for (const { landmarks } of chunks) for (const landmark of landmarks) landmark.stamp(brush)
}
