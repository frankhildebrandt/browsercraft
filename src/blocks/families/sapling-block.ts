import type { IslandBiome } from '../../world/biomes'
import type { TreeKind } from '../../world/tree-crowns'
import { BlockType } from '../block-type'
import type { Box } from '../geometry'

// Slots leave room for growth stages and compacted leaf bundles of the same species.
export const TREE_SEED_BASE = 12000
export const GROWTH_STAGES = 3
export const MAX_LEAF_BUNDLE = 8
const litterBounds: Box = [[.19, 0, .19], [.81, .32, .81]]
const saplingBounds: readonly Box[] = [
  [[.27, 0, .27], [.73, .34, .73]], [[.20, 0, .20], [.80, .57, .80]], [[.13, 0, .13], [.87, .86, .87]],
]
const saplingOptions = (stage: number) =>
  ({ solid: false, occludes: false, render: 'tree-sprite', burnTicks: 6, box: saplingBounds[stage] } as const)

export const litterStates = Array.from({ length: MAX_LEAF_BUNDLE }, (_, i) =>
  Array.from({ length: i + 2 }, (_, seeds) => ({ count: i + 1, seeds }))).flat()

export function litterOffset(count: number, seeds: number) {
  return (count - 1) * (count + 2) / 2 + seeds
}

interface Species {
  readonly leaves: number
  readonly log: number
  readonly kind: TreeKind
  readonly name: string
  readonly sprout: string
  readonly color: string
  readonly biome?: IslandBiome
}

export type TreeSeed = Species & { readonly id: number; readonly litter: number }

export class SaplingBlock extends BlockType {
  readonly seed: TreeSeed

  constructor(slot: number, species: Species) {
    const id = TREE_SEED_BASE + slot * 64
    super(id, species.name, species.color, .08, saplingOptions(0))
    this.seed = { ...species, id, litter: id + GROWTH_STAGES }
  }

  override get stateCount() { return GROWTH_STAGES + litterStates.length }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const { seed } = this
    if (offset < GROWTH_STAGES) return new BlockType(this.id + offset, seed.sprout, this.color, this.hardness,
      { ...saplingOptions(offset), build: false, creative: false, drop: seed.id })
    const { count, seeds } = litterStates[offset - GROWTH_STAGES]
    const name = seeds ? `Laub mit ${seed.name}` : 'Herabgefallenes Laub'
    return new BlockType(this.id + offset, name, this.color, 0,
      { drop: seed.leaves, dropCount: count, solid: false, occludes: false, render: 'tree-sprite',
        build: false, floats: true, burnTicks: 4, box: litterBounds })
  }
}
