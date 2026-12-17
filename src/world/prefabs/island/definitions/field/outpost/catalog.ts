import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { boardApproach } from '../../../parts/board-approach'
import { definePrefab } from '../../../prefab-design'
import { markers } from './plans/markers'
import { gates } from './plans/gates'
import { bowers } from './plans/bowers'
import { gardens } from './plans/gardens'
import { towers } from './plans/towers'
import { walks } from './plans/walks'
import { rings } from './plans/rings'
import { yards } from './plans/yards'

export interface OutpostSpec {
  id: string
  name: string
  story: string
  kind: 'Mal' | 'Tor' | 'Laube' | 'Beet' | 'Turm' | 'Steg' | 'Ring' | 'Hof'
  span: 3 | 5 | 7
  floor: number
  accent: number
  loot: number
  site?: 'field' | 'forest' | 'mountain'
  build: (p: IslandPrefab, spec: OutpostSpec) => void
}

export const outpostSpecs = [...markers, ...gates, ...bowers, ...gardens, ...towers, ...walks, ...rings, ...yards]

/** Carry the path across the site and tie both ends into the hillside. */
function placeOutpost(p: IslandPrefab, spec: OutpostSpec) {
  const { span, kind, floor } = spec
  p.describe('Art', kind)
  p.describe('Hoflänge', span)
  if (kind !== 'Steg') {
    if (kind === 'Laube') {
      for (const z of [-span, span]) for (const x of [-1, 1]) p.post(x, -1, z, p.palette.beam)
    } else {
      for (let z = -span; z <= span; z++) for (const x of [-1, 0, 1]) p.post(x, -1, z, p.palette.stone)
    }
    p.box(-1, 0, -span, 1, 0, span, floor)
    p.box(-1, 1, -span, 1, 3, span, Block.Air)
    for (const turn of [0, 2] as const) p.place(boardApproach, [0, 0, 0], { start: span + 1 }, turn)
  }
  spec.build(p, spec)
  const x = p.appearance('Proviant', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.treasure(x, 1, -span, [
    { id: spec.loot, count: 1 + Math.floor(p.roll(61, x, -span) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export const outposts = outpostSpecs.map(spec => definePrefab({
  lore: { stories: [spec.story] },
  id: spec.id, name: spec.name, family: 'outpost', site: spec.site ?? 'field',
  profile: { width: 5, length: spec.span, height: 8, groundProbeReach: Math.max(6, spec.span + 1),
    maxGroundRelief: spec.site === 'mountain' ? 12 : 6, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => placeOutpost(p, spec)))
