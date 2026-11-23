import { isFlow, RIVER_WATER } from '../world/water-level'
import { validateBlockGeometry } from './block-geometry'
import type { BlockType } from './block-type'

export class BlockRegistry {
  readonly types: readonly BlockType[]
  readonly byId: readonly BlockType[]
  readonly creativeIds: readonly number[]

  constructor(types: readonly BlockType[]) {
    this.types = Object.freeze([...types])
    const states: BlockType[] = []
    for (const type of this.types) {
      const count = type.stateCount
      if (!Number.isInteger(count) || count < 1 || count > 0x10000) {
        throw new RangeError(`Ungültige Zustandsanzahl für ${type.name}.`)
      }
      for (let offset = 0; offset < count; offset++) {
        const block = type.stateAt(offset)
        const { id } = block
        if (!Number.isInteger(id) || id < 0 || id > 0xffff || isFlow(id) || id === RIVER_WATER) {
          throw new RangeError(`Ungültige Block-ID ${id} für ${type.name}.`)
        }
        if (states[id]) throw new Error(`Block-ID ${id} ist durch ${states[id].name} und ${type.name} belegt.`)
        validateBlockGeometry(block)
        states[id] = block
      }
    }
    this.byId = Object.freeze(states)
    this.creativeIds = Object.freeze(states.flatMap(block => block.creative ? [block.id] : []))
  }

  get(id: number): BlockType | undefined { return this.byId[id] }
}
