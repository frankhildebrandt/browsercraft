import type { IslandBiome } from '../../world/biomes'
import { BlockType } from '../block-type'
import type { Box } from '../geometry'

const forageSprite: Box = [[.08, 0, .08], [.92, .86, .92]]

export interface FoodPlant {
  readonly biome: IslandBiome
  readonly block: number
  readonly item: number
  readonly name: string
  readonly plant: string
  readonly shape: 'brush' | 'cactus' | 'grain' | 'pod' | 'mushroom' | 'rosette'
  /** Satiation restored by eating one item: herbs and berries little, fruit and mushrooms more, nuts and grain most. */
  readonly nutrition: number
  readonly color: string
}

export class ForageBlock extends BlockType {
  constructor(readonly food: FoodPlant) {
    super(food.block, food.plant, food.color, .24, {
      drop: food.item, solid: false, occludes: false, render: 'forage', build: false, burnTicks: 8, sprite: forageSprite,
    })
  }
}
