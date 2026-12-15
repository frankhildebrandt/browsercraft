import { LightProbes } from 'slop3.js/lighting/visibility'
import { CellReach } from 'slop3.js/voxel/reach'
import { MAX_LIGHT_REACH } from '../blocks/catalog'
import type { BlockReader, Vec3 } from '../world/grid'
import { clearLightPath, lightPasses } from './light-paths'

const budget = { cellsPerLight: 96, probes: 384 }

/** Share a room flood and sight lines across the light sources of one camera layout. */
export class LightVisibility {
  private readonly cell: Vec3
  private readonly probes: LightProbes
  private room?: CellReach
  readonly center: Vec3

  constructor(private readonly read: BlockReader, [x, y, z]: Vec3) {
    this.cell = [Math.floor(x), Math.floor(y), Math.floor(z)]
    this.center = [this.cell[0] + .5, this.cell[1] + .5, this.cell[2] + .5]
    this.probes = new LightProbes(this.passable, point => clearLightPath(read, this.center, point), budget)
  }

  private readonly passable = (x: number, y: number, z: number) => lightPasses(this.read(x, y, z))

  illuminates(emitter: Vec3, position: Vec3, reach: number) {
    if (clearLightPath(this.read, this.center, position, emitter)) return true
    const steps = Math.abs(emitter[0] - this.cell[0]) + Math.abs(emitter[1] - this.cell[1]) + Math.abs(emitter[2] - this.cell[2])
    if (steps <= reach) {
      this.room ??= new CellReach(this.cell, MAX_LIGHT_REACH, this.passable)
      if (this.room.reaches(emitter, reach)) return true
    }
    return this.probes.near(emitter, reach)
  }
}
