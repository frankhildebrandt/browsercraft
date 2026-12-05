import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { mooredAirship } from '../../parts/airship-mast/airship'
import { mooringMast, windingHouse } from '../../parts/airship-mast/mast'

const skins = { Silber: Block.TinPlate, Leinen: Block.CanvasLinen, Ocker: Block.CanvasOchre } as const
const fins = { Rot: Block.AntifoulingPlate, Kupfer: Block.CopperPanel, Schwarz: Block.HullPlate } as const

export default definePrefab({
  id: 'expedition-airship-mast', name: 'Ankermast an der Salzpfanne', family: 'airship-mast', site: 'field',
  landmark: true, residents: ['harbormaster'], trimOffset: 7,
  profile: { width: 11, length: 10, height: 25, groundProbeReach: 12, maxGroundRelief: 4, requiresAccess: true },
  lore: { stories: [
    'Auf der Salzpfanne gibt es nichts, woran ein Luftschiff hängen bleiben könnte. Darum steht der Mast hier. Der Wind dreht das Schiff um die Mastspitze wie eine Wetterfahne, und es zeigt immer dorthin, woher das Wetter kommt.',
    'Die Mastmeisterin klettert jeden Morgen hinauf, bevor das Salz in der Sonne zu glitzern beginnt. Dann sieht man von oben noch die Spuren der Karren vom Vortag. Wer zu spät aufsteht, sieht nur noch Weiß.',
    'Im Windenhaus liegt ein Seil, das länger ist als der Mast hoch. Niemand weiß mehr, wofür es gebraucht wurde. Man rollt es jedes Jahr einmal ab und wieder auf, damit es nicht steif wird.',
  ] },
}, p => {
  const skin = skins[p.appearance('Hülle', ['Silber', 'Leinen', 'Ocker'])]
  const fin = fins[p.appearance('Leitwerk', ['Rot', 'Kupfer', 'Schwarz'])]
  mooringMast(p)
  windingHouse(p)
  mooredAirship(p, skin, fin)
})
