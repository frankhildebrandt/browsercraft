import { Block } from '../../../../../block-ids'
import { fallenTrunk, rootPlate } from '../../../parts/fallen-timber'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Unter dem Moos tastete ein Mädchen Buchstaben. Ihr Großvater hatte sie als junger Mann in den stehenden Baum geritzt. Jetzt konnte sie sie lesen, ohne auf seine Schultern zu steigen.',
  ] },
  id: 'fallen-log-2', name: 'Bemooster Windwurf', family: 'fallen-log', site: 'forest',
  profile: { width: 3, length: 5, height: 5, groundProbeReach: 8, maxGroundRelief: 10 }, trimOffset: 1,
}, p => {
  const l = (p.appearance('Stammlänge', [9, 11, 13]) - 1) / 2
  const shape = p.appearance('Wurzelscheibe', ['Breit aufgefächert', 'Schräg gekippt', 'Gesplittert'])
  const height = p.appearance('Wurzelhöhe', [3, 4, 5])
  const branches = p.appearance('Astbrüche', [1, 2, 3])
  const decay = p.appearance('Bewuchs', ['Leuchtmoos', 'Waldporlinge'])
  fallenTrunk(p, l, decay === 'Leuchtmoos' ? Block.GlowMoss : Block.ShelfFungus, branches)
  rootPlate(p, -l, shape, height)
})
