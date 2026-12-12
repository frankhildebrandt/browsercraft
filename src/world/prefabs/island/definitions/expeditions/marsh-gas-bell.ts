import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { PrefabBuilder } from '../../prefab-builder'
import { basin } from '../../parts/marsh-gas-bell/basin'
import { bell } from '../../parts/marsh-gas-bell/bell'
import { guideFrame, stairTower } from '../../parts/marsh-gas-bell/frame'
import { gaugeHouse, yard } from '../../parts/marsh-gas-bell/gauge-house'
import type { WorksStyle } from '../../parts/marsh-gas-bell/plan'

const sheets = {
  Patina: { sheet: Block.OxidizedCopper, rivets: Block.CopperPanel },
  Kupfer: { sheet: Block.BeatenCopper, rivets: Block.OxidizedCopper },
  Zinn: { sheet: Block.TinPlate, rivets: Block.IronCasement },
} as const
const frames = {
  Eisen: { beam: Block.IronCasement, rail: Block.IronFence },
  Teerholz: { beam: Block.TarredTimber, rail: Block.CopperFence },
} as const

/** Local row of the bell's axis, which puts the middle of the whole works on the anchor. */
export const BELL_AXIS = -4

export default definePrefab({
  id: 'expedition-marsh-gas-bell', name: 'Moorlichtglocke am Blasengrund', family: 'marsh-gas-bell', site: 'field',
  landmark: true, residents: ['warden', 'villager'], trimOffset: 0,
  profile: { width: 10, length: 14, height: 20, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Die Glocke steigt, wenn das Moor atmet, und sinkt, wenn die Laternen brennen. Die Wächterin liest den Stand an den Nietreihen ab. Bei fünf Reihen über dem Rand gibt es Licht bis zum Morgen, bei dreien nur bis zum Abendessen.',
    'Die erste Glocke war ein umgedrehter Kupferkessel mit einem Stein obenauf. Der Stein liegt heute auf dem Scheitel der großen Glocke. Niemand hat je ausgerechnet, ob er dort etwas nützt.',
    'Wer hier eine Laterne füllt, schreibt nichts auf. Er nimmt sie vom Haken und hängt sie am Morgen wieder hin. Ein Haken ist seit Jahren leer. Die Wächterin putzt ihn trotzdem.',
  ] },
}, p => {
  const rows = { 'drei Nietreihen': 3, 'vier Nietreihen': 4, 'fünf Nietreihen': 5 }[
    p.appearance('Füllstand', ['drei Nietreihen', 'vier Nietreihen', 'fünf Nietreihen'])]
  const sheet = sheets[p.appearance('Glockenblech', ['Patina', 'Kupfer', 'Zinn'])]
  const frame = frames[p.appearance('Gerüst', ['Eisen', 'Teerholz'])]
  p.place(gasworks, [0, 0, BELL_AXIS], { ...sheet, ...frame, rows })
})

function gasworks(p: PrefabBuilder, style: WorksStyle) {
  basin(p, style)
  yard(p)
  bell(p, style)
  guideFrame(p, style)
  gaugeHouse(p)
  stairTower(p, style)
}
