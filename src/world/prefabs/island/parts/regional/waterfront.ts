import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder } from '../../prefab-builder'
import { approach, railing, regionalRoof, type RegionalMaterials } from './fittings'

/** Raised quay or wetland shelter with routes beneath and alongside the walkable floor. */
export function waterfront(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { beam, wood, stone } } = p
  const pier = p.appearance('Landung', ['Gerader Steg', 'Seitensteg links', 'Seitensteg rechts'])
  const x = pier === 'Gerader Steg' ? 0 : pier === 'Seitensteg links' ? -w + 1 : w - 2
  for (const px of [-w, 0, w]) for (const pz of [-l, 0, l]) p.post(px, 0, pz, pz === l ? stone : beam)
  p.box(-w, 0, -l, w, 0, l, wood)
  p.box(x, 0, l + 1, x + 1, 0, l + 3, accent)
  for (const px of [x, x + 1]) p.post(px, 0, l + 3, stone)
  p.place(railing, [0, 0, 0], { minX: -w, maxX: w, minZ: -l, maxZ: l, y: 1 })
  for (const px of [-w, w]) {
    for (const pz of [-l, -1]) p.box(px, 1, pz, px, h - 1, pz, beam)
    p.box(px, h - 1, -l, px, h - 1, -1, accent)
  }
  p.place(regionalRoof, [0, 0, -1], { width: w, length: l - 1, eaves: h, rise: .55, tile: roof ?? accent })
  p.cell(w - 1, 1, -l + 1, furnishing)
  p.lantern(-w + 1, 1, -l + 1)
  if (p.design.site === 'shallows') {
    const lowestRung = Math.max(-3, p.ground(x, l + 4) + 1)
    if (lowestRung <= 0) p.box(x, lowestRung, l + 4, x, 0, l + 4, Block.OakLadder + (p.rotation + 2) % 4)
  } else {
    approach(p, l + 4, 0, x)
  }
}

/** Flooded arcades leave room to swim through and support plants on shallow rubble. */
export function reef(p: IslandPrefab, { accent, furnishing }: RegionalMaterials) {
  const { width: w, length: l, palette: { stone } } = p
  const layout = p.appearance('Überflutete Anlage', ['Doppelbogen', 'Seitentor', 'Offener Hof'])
  for (const x of [-w + 1, w - 1]) {
    p.box(x, 0, -l, x, 0, l, stone)
    for (const z of [-l, 0, l]) p.post(x, 0, z, stone)
  }
  p.box(-w + 1, 0, -l, w - 1, 0, -l, accent)
  p.box(-w + 1, 0, 0, w - 1, 0, 0, accent)
  p.place(swimGate, [0, 0, -l], { half: w - 1, accent })
  if (layout === 'Doppelbogen') p.place(swimGate, [0, 0, l], { half: w - 1, accent })
  if (layout === 'Seitentor') p.place(swimGate, [-w + 1, 0, 0], { half: 2, accent }, 1)
  if (layout === 'Offener Hof') for (const x of [-w + 1, w - 1]) p.cell(x, 1, l, accent)
  for (const x of [-w + 1, w - 1]) {
    p.cell(x, 1, 1, furnishing)
    p.cell(x, 1, -1, furnishing)
  }
}

function swimGate(p: PrefabBuilder, { half, accent }: { half: number; accent: number }) {
  for (const x of [-half, half]) {
    p.post(x, 2, 0, p.palette.stone)
    p.cell(x, 3, 0, accent)
  }
  p.box(-half, 3, 0, half, 3, 0, accent)
  p.box(-1, 4, 0, 1, 4, 0, p.palette.stone)
}
