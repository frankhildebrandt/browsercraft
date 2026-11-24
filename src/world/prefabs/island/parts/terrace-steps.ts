import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface TerraceSteps { rise: number; width: number; base: number; stair: number }

/** Join two raised terraces with walkable stairs rising toward local negative z. */
export function terraceSteps(p: PrefabBuilder, { rise, width, base, stair }: TerraceSteps) {
  for (let step = 1; step <= rise; step++) {
    const z = -step
    if (step > 1) p.box(0, 1, z, width - 1, step - 1, z, base)
    p.box(0, step, z, width - 1, step, z, stair + (p.rotation + 2) % 4)
    p.box(0, step + 1, z, width - 1, step + 3, z, Block.Air)
  }
}
