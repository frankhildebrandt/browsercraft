import { Block } from '../block-ids'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import { hashAt } from '../noise'
import type { CaveStyle } from './cave-biomes'
import type { CaveVolume } from 'slop3.js/voxel/caves'

const usable = (id: number) => id === Block.Air || id === Block.Water || id === Block.Lava

/** Dress natural chambers with short, self-contained underground prefab pieces. */
export class CaveLandmark {
  constructor(readonly chamber: CaveVolume, private readonly style: CaveStyle, private readonly seed: number,
    private readonly developed = false) {}

  stamp(brush: VoxelBrush) {
    const [x, , z] = this.chamber.center
    const y = this.chamber.floor
    const write = (dx: number, dy: number, dz: number, block: number) => brush.write(x + dx, y + dy, z + dz, block, usable)
    if (this.style === 'mine' && this.developed) {
      for (const dz of [-3, 2]) {
        for (const dx of [-2, 2]) brush.fill([x + dx, y, z + dz], [x + dx, y + 3, z + dz], Block.LarchLog, usable)
        brush.fill([x - 2, y + 3, z + dz], [x + 2, y + 3, z + dz], Block.LarchLog, usable)
      }
      for (let dz = -4; dz <= 3; dz++) if (hashAt(x, dz, z, this.seed) > .20) write(0, 0, dz, Block.MineTrack)
      write(3, 0, 0, Block.FreightCrate)
      write(3, 1, 0, Block.CopperLantern)
      write(-3, 0, 1, Block.RopeCoil)
    } else if (this.style === 'ossuary' && this.developed) {
      for (const dx of [-2, 2]) {
        for (let dy = 0; dy <= 2; dy++) write(dx, dy, 2, Block.CryptMasonry)
        write(dx, 3, 2, Block.OssuaryRelief)
      }
      write(0, 0, 2, Block.CarvedKeystone)
      write(0, 1, 2, Block.WardLantern)
      write(-3, 0, -2, Block.CeramicJug)
    } else if (this.style === 'geode') {
      for (const [dx, dz] of [[2, 2], [-3, 1], [3, -3], [-2, -4], [1, 4]]) {
        write(dx, 0, dz, Block.QuartzPillar)
        const size = 1 + Math.floor(hashAt(x + dx, 953, z + dz, this.seed) * 2)
        for (let dy = 1; dy <= size; dy++) write(dx, dy, dz, dz % 2 ? Block.Amethyst : Block.Quartz)
      }
      if (this.developed) write(1, 1, 4, Block.QuartzLantern)
    } else if (this.style === 'spring') {
      for (const [dx, dz] of [[-3, 2], [2, -3], [0, 4]]) {
        write(dx, 0, dz, Block.MossCobble)
        write(dx, 1, dz, dz === 4 ? Block.Lanternweed : Block.Starwort)
      }
    } else if (this.style === 'frost' || this.style === 'magma') {
      const [base, tip] = this.style === 'frost' ? [Block.BlueSlate, Block.Ice] : [Block.Obsidian, Block.Sulfur]
      for (const [dx, dz] of [[2, -2], [-3, 1], [3, 2]]) {
        write(dx, 0, dz, base)
        write(dx, 1, dz, base)
        if (hashAt(x + dx, y, z + dz, this.seed) > .28) write(dx, 2, dz, tip)
      }
    }
  }
}
