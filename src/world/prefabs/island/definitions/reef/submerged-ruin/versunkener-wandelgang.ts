import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { drownedPortico } from '../../../parts/drowned-portico'

const vaults = ['Kassettendecke', 'Durchbrochen', 'Nur Bogenreste'] as const

export default definePrefab({
  lore: { stories: [
    'In dem versunkenen Gang half eine eingeritzte Linie den blinden Bewohnern einst bis zur Haustür. Unter Wasser folgte ihr der erste Taucher auf demselben Weg wieder hinaus.',
  ] },
  id: 'submerged-ruin-1', name: 'Versunkener Wandelgang', family: 'submerged-ruin', site: 'reef',
  profile: { ...prefabProfiles.deep, height: 4, maxGroundRelief: 8 }, trimOffset: 0,
}, p => {
  const w = p.width, l = p.length
  const shape = p.appearance('Gangform', ['Gerade', 'Seitennische', 'Abgewinkelt'])
  const vault = p.appearance('Gewölbe', vaults)
  const side = p.roll(65) < .5 ? -1 : 1
  const bend = shape === 'Abgewinkelt' ? side * 2 : 0
  p.describe('Versatz', bend)
  for (let z = -l; z <= l; z++) {
    const x = z < 0 ? bend : 0
    const a = z === 0 ? Math.min(0, bend) - w : x - w
    const b = z === 0 ? Math.max(0, bend) + w : x + w
    galleryCourse(p, a, b, z, vault, l)
  }
  p.place(drownedPortico, [0, 0, l], { width: w })
  p.place(drownedPortico, [bend, 0, -l], { width: w, broken: vault === 'Nur Bogenreste' })
  if (!bend) p.place(drownedPortico, [0, 0, 0], { width: w, broken: vault !== 'Kassettendecke' })
  else p.cell(side * (w + 2), 2, 0, Block.ShellRelief)
  p.cell(-w, 2, l - 1, Block.Lanternweed)
  p.cell(bend + w, 2, 1 - l, Block.Lanternweed)
  p.cell(w, 2, l - 1, Block.TubeCoral)
  if (shape === 'Seitennische') shellAlcove(p, w, side)
  else p.cell(bend + side * (w - 1), 1, -2, Block.PearlClam)
})

/** Step the retaining walls and ceiling courses around a clear strip of water. */
function galleryCourse(p: IslandPrefab, left: number, right: number, z: number, vault: typeof vaults[number], length: number) {
  p.box(left, 1, z, right, 3, z, Block.Water)
  for (let x = left; x <= right; x++) {
    const edge = x === left || x === right
    p.post(x, 0, z, edge ? Block.TideLimestone : (x + z) % 2 ? Block.Travertine : Block.TideMosaic)
  }
  for (const edge of [left, right]) {
    p.cell(edge, 1, z, p.palette.stone)
    if (vault !== 'Nur Bogenreste' && z % 2 === 0) p.cell(edge, 2, z, p.palette.trim)
  }
  if (Math.abs(z) === length || z === 0) return
  if (vault === 'Kassettendecke' || (vault === 'Durchbrochen' && Math.abs(z) > 1 && p.roll(67, 0, z) > .55)) {
    for (const x of [left, right]) p.cell(x, 2, z, p.palette.trim)
    p.box(left, 3, z, right, 3, z, z % 2 === 0 ? p.palette.trim : p.palette.stone)
  }
}

/** Leave a lit shell niche open to the main passage at swimming height. */
function shellAlcove(p: IslandPrefab, w: number, side: number) {
  const edge = side * (w + 2)
  p.box(side * w, 1, 1, edge, 3, 3, Block.Water)
  for (let x = w; x <= w + 2; x++) {
    for (let z = 1; z <= 3; z++) p.post(side * x, 0, z, Block.Travertine)
  }
  p.box(edge, 1, 1, edge, 2, 3, p.palette.stone)
  p.box(side * w, 3, 1, edge, 3, 3, p.palette.trim)
  p.cell(edge, 2, 2, Block.Lanternweed)
  p.cell(side * (w + 1), 1, 2, Block.PearlClam)
}
