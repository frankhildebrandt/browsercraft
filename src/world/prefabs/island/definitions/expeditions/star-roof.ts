import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { bearingCourt, type Bearings } from '../../parts/star-roof/court'
import { assemblyHall, starShells } from '../../parts/star-roof/hall'
import type { RoofEnd } from '../../parts/star-roof/plan'
import { greatRoof } from '../../parts/star-roof/roof'

const mats = { Weidengeflecht: Block.WickerBlock, Bambuslamellen: Block.BambooSlats } as const

export default definePrefab({
  id: 'expedition-star-roof', name: 'Sternendach der Steuerleute', family: 'star-roof', site: 'shore',
  landmark: true, residents: ['stargazer', 'villager'], trimOffset: 0,
  profile: { width: 10, length: 18, height: 14, groundProbeReach: 15, maxGroundRelief: 5, faceWater: 'coast', requiresAccess: true },
  lore: { stories: [
    'Das Dach ruht auf Korallenplatten, die kaum höher sind als ein Mensch. Wer hinein will, zieht den Kopf ein, auch der Steuermann. Drinnen heißen die Sparren nach den Sternen, die über ihnen aufgehen.',
    'Vor dem Dach stehen die Peilsteine paarweise im Pflaster. Jedes Paar zeigt auf eine Nachbarinsel. Wer ablegen will, stellt sich auf die Windrose, schaut zwischen den Steinen hindurch und merkt sich den Stern darüber.',
    'Für jede Untiefe liegt eine Muschel auf den Sparrenlatten. Die Kinder lernen sie im Liegen. Wer eine vergisst, zieht am nächsten Regentag die Kokosschnur am ganzen Sparren nach.',
  ] },
}, p => {
  const end = p.appearance<RoofEnd>('Dachende', ['Vollwalm', 'Giebelluke'])
  const bearings = p.appearance<Bearings>('Peilsteine', ['drei Paare', 'vier Paare'])
  const mat = mats[p.appearance('Bodenmatten', ['Weidengeflecht', 'Bambuslamellen'])]
  assemblyHall(p, { end, mat })
  greatRoof(p, { end })
  starShells(p, { end, lying: (x, z) => p.roll(31, x, z) < .75 })
  bearingCourt(p, { bearings })
})
