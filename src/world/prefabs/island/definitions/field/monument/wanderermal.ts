import { Block } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { approach } from '../../../parts/regional/fittings'

const signs = ['Steinmann', 'Wegkreuz', 'Vermessungsstein'] as const

export default definePrefab({
  lore: { stories: [
    'Beim Wanderermal ließ eine Frau ihre Ersatzsohlen für einen Fremden. Jahre später kehrte er zurück und setzte eine steinerne Bank daneben, damit sich der nächste Gast zum Flicken setzen konnte.',
  ] },
  id: 'monument-2', name: 'Wanderermal', family: 'monument', site: 'field',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 5, maxGroundRelief: 4, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const { width: w, length: l } = p
  const sign = p.appearance('Wegzeichen', signs)
  const rest = p.appearance('Rastplatz', ['Freier Weg', 'Steinbank', 'Tuchdach'])
  const worn = p.appearance('Erhaltung', ['Gepflegt', 'Bemoost']) === 'Bemoost'
  const edge = p.appearance('Wegseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1

  for (let z = -l; z <= l; z++) {
    for (const x of [-1, 0, 1]) {
      p.post(x, 0, z, worn && x !== 0 ? Block.MossCobble : Block.GardenPaving)
      p.box(x, 1, z, x, 3, z, Block.Air)
    }
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.place(wayMarker, [edge * (w - 1), 0, 0], { sign, worn })
  if (rest !== 'Freier Weg') {
    const x = -edge * (w - 1)
    for (const offset of [-1, 0, 1]) {
      for (const z of [-1, 0, 1]) p.post(x + offset, 0, z, worn ? Block.MossCobble : p.palette.stone)
    }
    p.box(x - 1, 1, -1, x + 1, 3, 1, Block.Air)
    p.box(x, 1, -1, x, 1, 0, Block.StoneHalf)
    if (rest === 'Tuchdach') {
      for (const z of [-1, 1]) p.box(x - edge, 1, z, x - edge, 2, z, Block.OakFence)
      p.box(x - 1, 3, -1, x + 1, 3, 1, worn ? Block.CanvasLinen : Block.CanvasOchre)
      p.cell(x - edge, 2, 0, Block.CopperLantern)
    }
  }
  approach(p, l + 1)
})

/** Stand the landmark beside the paving so the route remains clear. */
function wayMarker(p: PrefabBuilder, { sign, worn }: { sign: typeof signs[number]; worn: boolean }) {
  const rock = worn ? Block.MossedAshlar : p.palette.stone
  for (const z of [-1, 0, 1]) p.post(0, 0, z, rock)
  if (sign === 'Vermessungsstein') {
    p.cell(0, 1, 0, Block.SurveyStone)
  } else if (sign === 'Wegkreuz') {
    p.box(0, 1, 0, 0, 3, 0, rock)
    p.box(0, 2, -1, 0, 2, 1, p.palette.trim)
    p.cell(0, 3, 0, Block.BronzeMedallion)
  } else {
    p.box(0, 1, -1, 0, 1, 1, rock)
    p.cell(0, 2, 0, Block.CutStone)
    p.cell(0, 3, 0, Block.MemorialFinial)
  }
}
