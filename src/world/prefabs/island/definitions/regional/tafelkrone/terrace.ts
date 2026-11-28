import { Block } from '../../../../../block-ids'
import { entranceSteps } from '../../../parts/entrance-steps'
import { cliffChamber, type CliffRoom } from '../../../parts/mesa-terraces/chamber'
import { ravine } from '../../../parts/mesa-terraces/ravine'
import { rockFace } from '../../../parts/mesa-terraces/rock-face'
import { cliffShelter } from '../../../parts/mesa-terraces/shelter'
import { defineRegionalSite } from '../../../parts/regional/design'

const chamberSlots = {
  'Mittlere Kammerreihe': [-7, -2, 3, 8],
  'Westnische': [-8, -3, 2, 7],
  'Ostnische': [8, 3, -2, -7],
} as const
const glass = { Bernstein: Block.AmberAbbeyWindow, Blaugrün: Block.TealAbbeyWindow, Klar: Block.ClearBasaltWindow }
const uses: readonly CliffRoom[] = ['samples', 'charts', 'rest', 'pottery']

export default defineRegionalSite({
  id: 'tafelkrone-terrace', biome: 'tafelkrone', name: 'Terrassenlager der Rotkante', site: 'field',
  lore: { stories: [
    'Heute teilen wir beim Fest den ersten Löffel. Danach bekommt jeder seine eigene Schüssel. So lange muss der Frieden schon halten.',
  ] },
  profile: { width: 11, length: 10, height: 8, groundProbeReach: 15, maxGroundRelief: 10, minimumDryRise: 7 },
  furnishing: Block.CeramicJug,
}, (p, { accent }) => {
  const { width: w, length: l } = p
  const layout = p.appearance('Kantenplan', ['Mittlere Kammerreihe', 'Westnische', 'Ostnische'])
  const rooms = p.appearance('Felskammern', [2, 3, 4])
  const span = p.appearance('Brückenweite', [3, 4, 5])
  const depth = p.appearance('Schluchttiefe', [4, 5, 6])
  const old = p.appearance('Baualter', ['Älteres Felslager', 'Jüngere Vermessungsstation']) === 'Älteres Felslager'
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Windgeschliffen']) === 'Windgeschliffen'
  const glazing = glass[p.appearance('Verglasung', ['Bernstein', 'Blaugrün', 'Klar'])]
  const canopy = p.appearance('Schutzdächer', ['Ockerleinen', 'Tonziegel']) === 'Ockerleinen' ? Block.CanvasOchre : Block.ClayRoofTile
  const rim = old ? Block.SandstoneAshlar : Block.TuffBricks
  const face = 4 - l

  p.foundation(w, l, Block.Sandstone, -1)
  p.box(-w, 0, -l, w, 0, l, rim)
  p.box(-w, 1, -l, w, 4, l, Block.Air)
  p.box(-1, 0, 2, 1, 0, l, Block.LarchParquet)
  p.box(-w + 1, 0, face + 1, w - 1, 0, face + 1, Block.OchreTile)
  p.place(ravine, [0, 0, 0], { width: w, span, depth, rim })
  p.place(rockFace, [0, 0, 0], { width: w, rear: -l, front: face, height: p.height, worn, sample: x => p.roll(33, x) })

  const slots = chamberSlots[layout]
  const order = layout === 'Mittlere Kammerreihe' ? [1, 2, 0, 3] : [0, 1, 2, 3]
  for (const [index, slot] of order.slice(0, rooms).entries()) {
    const x = slots[slot], height = p.roll(37, x) > .52 ? 3 : 2
    p.place(cliffChamber, [x, 0, face], { role: uses[index], depth: p.roll(39, x) > .49 ? 4 : 3, height,
      rim, glazing, weathering: worn ? p.roll(41, x) : 0 })
  }

  const storeSide = layout === 'Ostnische' ? 1 : -1
  for (const side of [-1, 1]) {
    const store = side === storeSide
    const x = side * (w - 3), z = l - (store ? 3 : 4)
    p.place(cliffShelter, [x, 0, z], { store, canopy })
    p.box(side * 3, 1, l - 1, side * 3, 2, l - 1, accent)
    p.lantern(side * 3, 3, l - 1)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
