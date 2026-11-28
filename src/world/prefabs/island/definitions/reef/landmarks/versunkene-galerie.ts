import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import type { IslandPrefab } from '../../../island-prefab'
import { arch } from '../../../parts/arch'
import { reefChamber } from '../../../parts/reef-chamber'

function colonnade(p: IslandPrefab, z: number, span: number) {
  p.place(arch, [0, 0, z], { halfWidth: span, height: 3 })
  for (const x of [-span, span]) {
    p.cell(x, 0, z, Block.TideMosaic)
    p.box(x, 1, z, x, 2, z, Block.Travertine)
    p.cell(x, 3, z, Block.ShellRelief)
  }
}

export default definePrefab({
  lore: { stories: [
    'Im Wandelgang liegt eine umgekippte Säule quer zur Strömung. Dort ruhten die ersten Taucher, bis ihr Atem ruhig genug für den Rückweg war. Einer ritzte das Wort Bank hinein.',
  ] },
  id: 'landmark-reef-gallery', name: 'Versunkene Arkadengalerie', site: 'reef', family: 'reef-landmark', landmark: true,
  profile: { width: 7, length: 7, height: 6, groundProbeReach: 10 }, trimOffset: 3 }, p => {
  const layout = p.appearance('Galerie', ['Prozessionsgang', 'Kreuzgalerie', 'Säulenhof'])
  const rooms = p.appearance('Seitenkammern', [1, 2, 3])
  const damage = p.appearance('Bauzustand', ['Algenbewachsen', 'Strömungsrisse', 'Versandet'])
  const span = p.appearance('Arkadenspannweite', [3, 4])
  const { width: w, length: l, palette } = p
  p.foundation(w, l, palette.stone)
  const mosaic = p.appearance('Mosaik', ['Muschelband', 'Jadewellen', 'Gezeitenmuster'])
  const floor = mosaic === 'Muschelband' ? Block.ShellRelief : mosaic === 'Jadewellen' ? Block.JadeInlay : Block.TideMosaic
  p.box(-1, 0, -l, 1, 0, l, floor)
  p.box(0, 1, -l, 0, 6, l, Block.Water)
  for (const z of layout === 'Säulenhof' ? [-l, l] : [-l, -3, 3, l]) colonnade(p, z, span)
  if (layout === 'Kreuzgalerie') {
    for (const x of [-span, span]) p.place(arch, [x, 0, 0], { halfWidth: 3, height: 3 }, 1)
  } else if (layout === 'Säulenhof') {
    for (const x of [-span, span]) for (const z of [-2, 2]) {
      p.box(x, 1, z, x, 3, z, Block.Travertine)
      p.cell(x, 4, z, Block.ShellRelief)
    }
  }
  for (const x of [-span + 1, span - 1]) {
    p.cell(x, 1, l - 2, Block.Travertine)
    p.cell(x, 2, l - 2, Block.LitTidePrism)
  }
  p.box(-1, 1, -l + 2, 1, 1, -l + 1, Block.ShellRelief)
  p.cell(0, 2, -l + 2, Block.TidePrism)
  for (const x of [-2, 2]) for (let z = -l + 2; z <= l - 1; z += 2) {
    if (z === l - 2 || p.roll(168, x, z) > (damage === 'Algenbewachsen' ? .91 : .54)) continue
    p.cell(x, 1, z, damage === 'Versandet' ? Block.CoralSand : z % 3 ? Block.Lanternweed : Block.Starwort)
  }

  const bays = ([-1, 1] as const).flatMap(side => [-3, 3].map(z => ({ side, z, score: p.roll(254, side, z) })))
    .sort((a, b) => a.score - b.score)
  const roles = ['depot', 'garden', 'shrine'] as const
  for (const [index, { side, z }] of bays.slice(0, rooms).entries()) {
    p.place(reefChamber, [side * (w - 3), 0, z], { room: roles[index], damaged: damage === 'Strömungsrisse',
      pearls: 1 + Math.floor(p.roll(258, side, z) * 3) }, side < 0 ? 1 : 3)
  }
})
