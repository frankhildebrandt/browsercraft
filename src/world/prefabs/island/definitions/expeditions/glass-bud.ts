import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { definePrefab } from '../../prefab-design'
import type { PrefabBuilder } from '../../prefab-builder'
import { DOME_TOP, chandelier, glassDome, hangingFinds, type DomeStyle } from '../../parts/glass-bud/dome'
import { drum, hallFurnishing } from '../../parts/glass-bud/hall'
import type { Profile } from '../../parts/glass-bud/plan'
import { cascadeRoom, forecourt, plinth } from '../../parts/glass-bud/plinth'

const glasses = { Violett: Block.RootVioletGlass, Bernstein: Block.RootAmberGlass, Grün: Block.RootGreenGlass } as const
const metals = {
  Patina: { rib: Block.OxidizedCopper, lattice: Block.CopperGrille },
  Kupfer: { rib: Block.CopperPanel, lattice: Block.CopperGrille },
  Zinn: { rib: Block.TinPlate, lattice: Block.SteelGrating },
} as const
const accent = regionalBlockIds.kristallhochland

/** Local row of the dome's axis, which puts the middle of house and forecourt on the anchor. */
export const DOME_AXIS = -3

export default definePrefab({
  id: 'expedition-glass-bud', name: 'Glashaus der stillen Steine', family: 'glass-bud', site: 'mountain',
  landmark: true, residents: ['curio', 'miner'], trimOffset: 0,
  profile: { width: 9, length: 12, height: DOME_TOP, groundProbeReach: 11, maxGroundRelief: 14, requiresAccess: true },
  lore: { stories: [
    'Wer ausgelernt hat, hängt seinen ersten sauberen Fund an einem Wollfaden in die Kuppel. Die Steine drehen sich im Luftzug und berühren einander nie. Die Abstände hat die Lehrmeisterin mit dem Unterarm gemessen.',
    'Zwischen den Kristallen hängt ein Blechknopf. Er ist das Einzige im Haus, das bei Wind klingt. Daran merken die Sammler unten am Becken, dass oben eine Tür offen steht.',
    'Unter der Kuppel läuft Schmelzwasser über vier Stufen in ein Becken. Dort wird der Lehm von den Funden gewaschen, bevor gewogen wird. Wer einen Stein im Becken verliert, zahlt die Runde.',
  ] },
}, p => {
  const glass = glasses[p.appearance('Kuppelglas', ['Violett', 'Bernstein', 'Grün'])]
  const profile = p.appearance<Profile>('Kuppelform', ['Knospe', 'Zwiebel'])
  const metal = metals[p.appearance('Rippen', ['Patina', 'Kupfer', 'Zinn'])]
  p.place(glassHouse, [0, 0, DOME_AXIS], { glass, profile, ...metal })
})

function glassHouse(p: PrefabBuilder, style: DomeStyle) {
  plinth(p)
  forecourt(p)
  drum(p, { accent })
  // The cascade breaks through the hall's floor.
  cascadeRoom(p, { accent })
  hallFurnishing(p)
  glassDome(p, style)
  hangingFinds(p, style)
  chandelier(p, style)
}
