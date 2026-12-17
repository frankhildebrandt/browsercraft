import { Block, Item } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { landwardSteps } from '../../../parts/signal-station/quarters'
import { slateGable } from '../../../parts/slate-gable'
import { wellMaintenance } from '../../../parts/well-maintenance'
import { wellShaft } from '../../../parts/well-shaft'

const covers = ['Offenes Schöpfjoch', 'Giebelhaube', 'Brunnenlaube'] as const
type Cover = typeof covers[number]

export default definePrefab({
  lore: { stories: [
    'Als der Dorfbrunnen trocken schien, ließ der Küfer seine kleinste Glocke hinab. Sie kam nass herauf. Ein längeres Seil genügte, und niemand musste das Dorf verlassen.',
  ] },
  id: 'well-5', name: 'Tiefer Dorfbrunnen', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 4, length: 4, height: 7, groundProbeReach: 7, maxGroundRelief: 6, minimumDryRise: 11,
    requiresAccess: true }, trimOffset: 4,
}, p => {
  const depth = p.appearance('Schachttiefe', [6, 8, 10])
  const width = p.appearance('Schachtweite', [3, 5])
  const cover = p.appearance('Brunnenhaube', covers)
  const side = p.appearance('Wartungsseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const worn = p.appearance('Erhaltung', ['Gepflegt', 'Abgewetzt']) === 'Abgewetzt'
  const rounded = p.appearance('Fassung', ['Abgerundet', 'Eckig']) === 'Abgerundet'
  const { palette: { stone, trim } } = p
  const outer = (width + 1) / 2
  const w = Math.max(p.width, outer + 2), l = p.length + 1
  const rim = worn ? Block.MossedAshlar : Block.LimestoneAshlar

  p.foundation(w, l, stone)
  p.box(-w, 1, -l, w, 3, l, Block.Air)
  p.box(-1, 0, outer + 1, 1, 0, l, Block.GardenPaving)
  p.place(wellShaft, [0, 0, 0], { width, depth, stone, rim, rounded })
  p.place(wellMaintenance, [0, 0, 0], { outer, depth, side, loot: [
    { id: Block.CeramicJug, count: 1 }, { id: Block.RopeCoil, count: 1 }, { id: Item.Rod, count: 2 + Math.floor(p.roll(72) * 3) },
  ] })
  p.place(wellCover, [0, 0, 0], { outer, cover, worn })
  p.place(landwardSteps, [0, 0, 0], { run: l + 1, stair: Block.LimestoneStairs, footing: stone })

  p.cell(-side * (outer + 1), 1, 1, Block.WoodenSeat)
  p.cell(-side * outer, 2, 1, Block.CeramicJug)
  p.cell(side * (outer + 1), 1, l - 1, trim)
  p.cell(side * (outer + 1), 2, l - 1, Block.PaperLantern)
  p.workspot('water', 0, outer + 1, [0, 0], 1)
})

/** Fit the pulley and its selected cover over the well while keeping the side landing clear. */
function wellCover(p: PrefabBuilder, { outer, cover, worn }: { outer: number; cover: Cover; worn: boolean }) {
  const { beam } = p.palette
  for (const x of [-outer - 1, outer + 1]) {
    p.box(x, 1, 0, x, 4, 0, beam)
    if (cover === 'Brunnenlaube') for (const z of [-outer - 1, outer + 1]) p.box(x, 1, z, x, 4, z, beam)
  }
  p.box(-outer - 1, 4, 0, outer + 1, 4, 0, beam)
  p.cell(0, 4, 0, Block.BrassPanel)
  if (cover === 'Offenes Schöpfjoch') return
  p.place(slateGable, [0, 0, 0], { width: outer + 1, length: cover === 'Brunnenlaube' ? outer + 1 : 1,
    eaves: 5, wall: beam, tile: worn ? Block.SlateRoof : Block.ClayRoof })
}
