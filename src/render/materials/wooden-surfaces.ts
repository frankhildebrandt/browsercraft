import { hexColor } from 'slop3.js/materials/patterns'
import { otherWoods } from '../../world/wood-species'
import { WoodTile, woodTile } from '../../world/tiles'
import { chest } from './construction'
import { recipe, type Recipes } from './surface'
import { lantern, planks } from './wood'

export function woodenSurfaces(): Recipes {
  return Object.fromEntries(otherWoods.flatMap(wood => {
    const color = hexColor(wood.color)
    return [
      [woodTile(wood, WoodTile.Boards), recipe((u, v) => planks(u, v, 'boards', color, wood.index))],
      [woodTile(wood, WoodTile.Bench), recipe((u, v) => planks(u, v, 'bench', color, wood.index))],
      [woodTile(wood, WoodTile.BenchTop), recipe((u, v) => planks(u, v, 'benchTop', color, wood.index))],
      [woodTile(wood, WoodTile.Chest), recipe((u, v) => chest(u, v, false, color))],
      [woodTile(wood, WoodTile.ChestTop), recipe((u, v) => chest(u, v, true, color))],
      [woodTile(wood, WoodTile.Glow), recipe((u, v) => lantern(u, v, color))],
    ]
  }))
}
