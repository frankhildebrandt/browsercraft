import { Block } from '../../../world/block-ids'
import type { Vec3 } from '../../../world/grid'
import { torchWalls, wallTorchId } from '../../../world/torch-state'
import { woodVariant, type Wood } from '../../../world/wood-species'
import { WoodenBlock } from '../../families/wooden-block'
import type { Box, MountedModel, MountedPart } from '../../geometry'
import { fireGlow, type LightEmission } from '../../light'

export const torchLight: LightEmission = {
  kind: 'torch', color: 0xffa35a, reach: 18, power: 12, height: .86,
  flicker: true, flameOffset: .07, distant: fireGlow,
}

const stick: readonly MountedPart[] = [
  { box: [[-.055, 0, -.055], [.055, .63, .055]], surface: 'Bark', tilted: true },
  { box: [[-.094, .54, -.094], [.094, .70, .094]], surface: 'Bedrock', tilted: true },
  { box: [[-.073, .70, -.073], [.073, .79, .073]], surface: 'Glow', tilted: true },
]
const bracket: readonly MountedPart[] = [
  { box: [[-.12, .17, .949], [.12, .40, 1]], surface: 'Bedrock' },
  { box: [[-.074, .25, .80], [.074, .32, .957]], surface: 'Bedrock' },
]
const lean = 1 / Math.sqrt(10)

/** The wall is along local +Z. Rotate the complete mount onto the selected wall. */
function transform(direction?: number) {
  const point = ([x, y, z]: Vec3, tilted: boolean): Vec3 => {
    if (direction === undefined) return [.5 + x, y, .5 + z]
    if (tilted) [y, z] = [.112 + (3 * y + z) * lean, .925 + (3 * z - y) * lean]
    const [dx, dz] = torchWalls[direction]
    return [.5 + x * dz + (z - .5) * dx, y, .5 + (z - .5) * dz - x * dx]
  }
  const normal = ([x, y, z]: Vec3, tilted: boolean): Vec3 => {
    if (direction === undefined) return [x, y, z]
    // Integer ratios preserve the lean in the compact mesh normal buffer.
    if (tilted) [x, y, z] = [3 * x, 3 * y + z, 3 * z - y]
    const [dx, dz] = torchWalls[direction]
    return [x * dz + z * dx, y, z * dz - x * dx]
  }
  return { point, normal }
}

function torchModel(direction?: number): MountedModel {
  const { point, normal } = transform(direction)
  const parts = direction === undefined ? stick : [...bracket, ...stick]
  const bounds = parts.map(({ box: [min, max], tilted }): Box => {
    const corners = [min[0], max[0]].flatMap(x => [min[1], max[1]].flatMap(y =>
      [min[2], max[2]].map(z => point([x, y, z], Boolean(tilted)))))
    const extrema = (pick: typeof Math.min): Vec3 => [0, 1, 2].map(axis => pick(...corners.map(p => p[axis]))) as Vec3
    return [extrema(Math.min), extrema(Math.max)]
  })
  return { parts, bounds, point, normal, flame: direction === undefined ? undefined : point([0, .79, 0], true) }
}

const standing = torchModel()
const mounted = torchWalls.map((_, direction) => torchModel(direction))
export const torchShape = (direction?: number) => direction === undefined ? standing : mounted[direction]

class TorchBlock extends WoodenBlock {
  override get stateCount() { return 1 + torchWalls.length }

  override stateAt(offset: number) {
    return offset === 0 ? this : this.secondaryState(wallTorchId(this.id, offset - 1) - this.id)
  }

  override forWood(wood: Wood) {
    const id = woodVariant(this.id, wood)
    return new TorchBlock(id, `${this.name} (${wood.name})`, wood.color, this.hardness, this.optionsWith({ drop: id }))
  }
}

export default new TorchBlock(Block.Torch, 'Fackel', '#ffb34f', .22, {
  solid: false, render: 'torch', occludes: false, mountedModel: torchShape, light: torchLight,
})
