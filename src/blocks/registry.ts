import { isFlow, RIVER_WATER } from '../world/water-level'
import { validateBlockGeometry } from './block-geometry'
import type { BlockType } from './block-type'
import { blockAudioProfiles, type BlockAudioProfile } from './block-audio'

export class BlockRegistry {
  readonly types: readonly BlockType[]
  readonly byId: readonly BlockType[]
  /** The ID of the defining type for every registered state ID. */
  readonly baseIds: readonly number[]
  readonly creativeIds: readonly number[]
  readonly audioById: readonly BlockAudioProfile[]

  constructor(types: readonly BlockType[]) {
    this.types = Object.freeze([...types])
    const states: BlockType[] = []
    const bases: number[] = []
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
        bases[id] = type.id
      }
    }
    this.byId = Object.freeze(states)
    this.baseIds = Object.freeze(bases)
    this.creativeIds = Object.freeze(states.flatMap(block => block.creative ? [block.id] : []))
    const audio: BlockAudioProfile[] = []
    const resolving = new Set<number>()
    const resolve = (id: number): BlockAudioProfile => {
      if (audio[id]) return audio[id]
      const block = states[id]
      if (!block) return blockAudioProfiles.stone
      if (resolving.has(id)) throw new Error(`Zyklische Audio-Materialreferenz für Block ${id}.`)
      resolving.add(id)
      const profile = typeof block.audio === 'number' ? resolve(block.audio) : block.audio
      audio[id] = profile
      resolving.delete(id)
      return profile
    }
    states.forEach(block => resolve(block.id))
    this.audioById = Object.freeze(audio)
  }

  get(id: number): BlockType | undefined { return this.byId[id] }
}
