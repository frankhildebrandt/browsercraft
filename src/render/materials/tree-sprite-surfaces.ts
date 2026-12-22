import type { RGB } from 'slop3.js/materials/patterns'
import { TreeTile } from '../../world/tiles'
import { recipe, type Recipes } from './surface'

const green: RGB = [102, 148, 52]
const colors: Record<string, RGB> = { g: green, l: [156, 181, 72], d: [56, 88, 32], b: [111, 76, 47], s: [196, 138, 65], h: [236, 186, 90] }

const litter = ['.........dgg', '........dgld', '..dd...dglg.', '.ggld..gld..', '..gld.gd....', '...ggdb.....', '....dbggd...', '...bb.dggg..']
const litterWithSeed = [...litter.slice(0, 5), '...ggdb.hhs.', '....dbghssb.', '...bb.dssb..']
const diagrams = {
  [TreeTile.Leaves]: litter,
  [TreeTile.Seeded]: litterWithSeed,
  [TreeTile.Shoot]: ['............', '........dgg.', '..ggd..dgld.', '..dggbdgld..', '...dggbgg...', '.....bb.....', '.....bb.....', '....sbbb....'],
  [TreeTile.Sapling]: ['.....glg....', '....dgggd...', '.....gb.....', '..g..b..glg.', '.dgg.b.dggd.', '...ggbgg....', '.....b......', '.....b......'],
  [TreeTile.YoungTree]: ['.....ld.....', '....dgg.....', '...dgglg....', '..dglgggd...', '....gb.gd...', '..gggbgggg..', '....gbg.....', '.....b......'],
  [TreeTile.Seed]: ['............', '........b...', '.......sb...', '....hhhh....', '...hssssb...', '...ssssbb...', '....sbbb....', '............'],
}

export function treeSpriteSurfaces(): Recipes {
  return Object.fromEntries(Object.entries(diagrams).map(([tile, rows]) => [tile, recipe((u, v) => {
    const color = colors[rows[Math.floor(v * rows.length)][Math.floor(u * 12)]]
    return { color: color ?? green, alpha: Number(Boolean(color)), height: .46, roughness: .85 }
  })]))
}
