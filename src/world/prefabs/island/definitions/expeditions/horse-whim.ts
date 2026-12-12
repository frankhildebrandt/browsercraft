import { definePrefab } from '../../prefab-design'
import { stoneApproach } from '../../parts/entrance-steps'
import { headhouse } from '../../parts/horse-whim/headhouse'
import { buttonMine } from '../../parts/horse-whim/mine'
import { coverings, entranceGable, finial, RADIUS, shingleCone, type Covering } from '../../parts/horse-whim/roof'
import { spoilHeap } from '../../parts/horse-whim/spoil'
import { ropeWhim, trackFloor } from '../../parts/horse-whim/whim'

const skins = Object.keys(coverings) as [Covering, ...Covering[]]

/** Distance of the whim's axis from the middle of the footprint. The parts are drawn around that axis. */
export const AXIS = 5

export default definePrefab({
  id: 'expedition-horse-whim', name: 'Rossgöpel am Knopfschacht', family: 'horse-whim', site: 'forest',
  landmark: true, residents: ['miner', 'potter'], trimOffset: 0,
  profile: { width: 9, length: 15, height: 16, groundProbeReach: 14, maxGroundRelief: 6, faceUphill: 'back', requiresAccess: true },
  lore: { stories: [
    'Zwei Pferde gingen hier acht Stunden im Kreis und hoben dabei zweiunddreißig Kübel Gestein. Ein Kübel fährt hinunter, während der andere heraufkommt. Die Pferde wussten das nicht und hielten es für einen sehr langen Weg.',
    'Unter der Welle, genau in der Mitte der Rennbahn, endet der Stollen. Die Bergleute nennen die Stelle Knopfort. Wer oben den Schwengel anschiebt, lässt unten Staub von der Firste rieseln.',
    'Am Gießherd werden immer fünf Knöpfe gegossen, vier in einer Reihe und einer daneben. Der fünfte kommt zuerst dran. Er sitzt innen am Mantel, und dort sieht ihn keiner, also darf er schief sein.',
  ] },
}, p => {
  const covering = p.appearance('Dachhaut', skins)
  const peak = p.appearance('Kegelspitze', ['Wetterfahne', 'Rauchhaube'])
  const side = p.appearance('Haldenseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.place(whimWorks, [0, 0, AXIS], { covering, peak, side })
})

function whimWorks(p: Parameters<typeof shingleCone>[0], { covering, peak, side }: {
  covering: Covering; peak: 'Wetterfahne' | 'Rauchhaube'; side: -1 | 1
}) {
  trackFloor(p)
  headhouse(p, { covering })
  shingleCone(p, { covering })
  entranceGable(p, { covering })
  finial(p, { kind: peak, covering })
  ropeWhim(p)
  buttonMine(p)
  spoilHeap(p, { side })
  stoneApproach(p, RADIUS + 1)
}
