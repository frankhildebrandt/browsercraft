import { hexColor } from 'slop3.js/materials/patterns'
import { otherWoods } from '../../world/wood-species'
import { WoodTile, woodTile } from '../../world/tiles'
import { chest } from './construction'
import { paint } from './surface'
import type { Surface } from './surface'
import { lantern, planks } from './wood'

export function woodenSurfaces(): Record<number, Surface> {
  return Object.fromEntries(otherWoods.flatMap(wood => {
    const color = hexColor(wood.color)
    return [
      [woodTile(wood, WoodTile.Boards), paint((u, v) => planks(u, v, 'boards', color, wood.index))],
      [woodTile(wood, WoodTile.Bench), paint((u, v) => planks(u, v, 'bench', color, wood.index))],
      [woodTile(wood, WoodTile.BenchTop), paint((u, v) => planks(u, v, 'benchTop', color, wood.index))],
      [woodTile(wood, WoodTile.Chest), paint((u, v) => chest(u, v, false, color))],
      [woodTile(wood, WoodTile.ChestTop), paint((u, v) => chest(u, v, true, color))],
      [woodTile(wood, WoodTile.Glow), paint((u, v) => lantern(u, v, color))],
    ]
  }))
}
