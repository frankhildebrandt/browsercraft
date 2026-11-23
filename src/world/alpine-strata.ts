import { Block } from './block-ids'
import { hashAt, noise } from './noise'
import type { AlpineRange } from './alpine-ranges'

export class AlpineRockColumn {
  constructor(private readonly offset: number, private readonly thickness: number, private readonly province: number,
    private readonly range?: AlpineRange) {}

  blockAt(height: number) {
    const phase = (height + this.offset) / this.thickness
    const layer = phase - Math.floor(phase)
    if (this.range === 'saentis' || this.range === 'dreizinnen' || this.range === 'jura') {
      if (layer < .60) return Block.Limestone
      if (layer < .82) return this.province < .54 ? Block.Shale : Block.BlueSlate
    }
    if (this.range === 'eiger' && layer < .42) return this.province < .56 ? Block.BlueSlate : Block.Shale
    if (this.range === 'montblanc' && layer < .51) return Block.Granite
    if (layer < .34) return Block.Granite
    if (layer < .58) return this.province < .5 ? Block.BlueSlate : Block.Shale
    if (layer < .77) return this.province < .52 ? Block.Limestone : Block.Granite
    return this.province < .48 ? Block.Serpentine : Block.Limestone
  }
}

/** Fold continuous rock layers across the range, with a different mix in each province. */
export class AlpineStrata {
  private readonly slopeX: number
  private readonly slopeZ: number

  constructor(private readonly seed: number, private readonly range?: AlpineRange) {
    const bearing = hashAt(0, 3121, 0, seed) * Math.PI * 2
    this.slopeX = Math.cos(bearing) * .21
    this.slopeZ = Math.sin(bearing) * .21
  }

  column(x: number, z: number) {
    const fold = noise(x / 88, z / 104, this.seed + 3122)
    const province = noise(x / 144, z / 172, this.seed + 3123)
    return new AlpineRockColumn(38 + x * this.slopeX + z * this.slopeZ + 93 * fold, 98 + 26 * province, province, this.range)
  }

  surface(x: number, z: number, height: number, snowline: number, grassline: number, glacier: boolean): [number, number] {
    const rock = this.column(x, z)
    const fill = rock.blockAt(height - 2)
    if (glacier) return [Block.Ice, fill]
    const top = rock.blockAt(height)
    const exposure = noise(x / 31, z / 43, this.seed + 3124)
    const aboveSnowline = height - snowline
    if (top === Block.Granite && aboveSnowline > -10 && (aboveSnowline < 23 || exposure > .67)) return [Block.SnowyGranite, fill]
    if (aboveSnowline >= 0 && !(aboveSnowline < 47 && exposure > .68)) return [Block.Snow, fill]
    if (height <= grassline) return [Block.AlpineTurf, Block.Earth]
    if (height < snowline - 18 && exposure < .31) return [Block.PaleScree, fill]
    return [top, fill]
  }
}
