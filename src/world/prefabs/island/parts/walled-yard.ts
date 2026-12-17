import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import { arch } from './arch'
import { masonryWall } from './masonry-wall'
import { approach } from './regional/fittings'

type Boundary = 'Mauer' | 'Sockel' | 'Hof' | 'Ruinengarten' | 'Fenster'

/** Enclose the yard and reserve its straight route from the field to a sheltered storage bay. */
export function walledYard<Style extends string>(p: IslandPrefab, forms: readonly [Style, ...Style[]], boundary: Boundary) {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const w = p.width - Number(tight)
  const l = p.length - Number(tight)
  const form = p.appearance('Hof', forms)
  const keep = p.appearance('Fund', ['Links', 'Rechts', 'Nord'])
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const worn = condition !== 'Gepflegt'
  const wall = {
    halfSpan: w, height: 3, stone, plinth: Block.CutStone, cornice,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwildert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(w, l, stone)
  p.box(1 - w, 0, 1 - l, w - 1, 0, l - 1, Block.GardenPaving)
  p.box(1 - w, 1, 1 - l, w - 1, 4, l - 1, Block.Air)
  for (const z of [-l, l]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-w, w]) {
    p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: l }, 1)
    if (boundary === 'Fenster') {
      for (let z = 2 - l; z < l - 1; z += 2) {
        if (z !== 0) p.cell(x, 2, z, Block.IronWindow + (p.rotation + 1) % 2)
      }
    }
    if (boundary === 'Hof' || boundary === 'Sockel') {
      p.box(x, 2, 1, x, 3, l - 1, Block.Air)
      if (boundary === 'Sockel') p.box(x, 2, 1 - l, x, 3, -1, Block.Air)
      p.box(x, 2, l, 2 * Math.sign(x), 3, l, Block.Air)
    }
    if (boundary === 'Ruinengarten') for (let z = 2 - l; z < l; z += 3) {
      if (z !== 0) p.box(x, 2, z, x, 3, z, Block.Air)
    }
  }
  p.place(arch, [0, 0, l], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, l, 0, 2, l, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, l, Block.PaperLantern)
  if (worn) p.cell(w, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(w, 2, 1, Block.Air)
  p.cell(1, 1, 3, Block.GlowMoss)
  p.describe('Hofbreite', w)
  p.describe('Hoflänge', l)
  const chest = storage(p, keep, sealed)
  approach(p, l + 1)
  return { w, l, stone, form, ...chest }
}

/** Support the gate from the sides, leaving space for the lid and the player's head. */
function storage(p: IslandPrefab, keep: 'Links' | 'Rechts' | 'Nord', sealed: boolean) {
  const { beam } = p.palette
  const north = keep === 'Nord'
  const side = keep === 'Links' ? -1 : 1
  const x = north ? 0 : side * 2
  const z = north ? -1 : 0
  const chestX = north ? 1 : x
  const chestZ = north ? -2 : 1
  if (north) {
    for (const u of [-1, 1]) p.box(u, 1, z, u, 2, z, beam)
    p.box(-1, 3, -2, 1, 3, z, beam)
  } else {
    p.box(x, 1, -1, x, 2, -1, beam)
    p.box(x + side, 1, 1, x + side, 2, 1, beam)
    p.box(x, 3, -1, x + side, 3, 1, beam)
  }
  if (sealed) p.cell(x, 1, z, Block.OakGate + (p.rotation + Number(!north)) % 2)
  p.describePoint('Tür', x, 1, z)
  p.describePoint('Stand', x, 1, north ? -2 : 0)
  p.describePoint('Kisten', chestX, 1, chestZ)
  return { chestX, chestZ }
}
