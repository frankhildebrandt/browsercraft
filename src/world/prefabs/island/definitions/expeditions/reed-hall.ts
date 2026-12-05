import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { reedHall } from '../../parts/reed-hall/hall'

const mats = { Weidengeflecht: Block.WickerBlock, Bambuslamellen: Block.BambooSlats } as const
const carpets = { Rot: Block.RedCarpet, Grün: Block.MossCarpet } as const

export default definePrefab({
  id: 'expedition-reed-hall', name: 'Schilfhalle der Moorfischer', family: 'reed-hall', site: 'field',
  landmark: true, residents: ['innkeeper', 'fisher'], trimOffset: 6,
  profile: { width: 9, length: 13, height: 13, groundProbeReach: 11, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Die Schilfhalle wird ohne einen einzigen Nagel gebaut. Man bindet das Schilf zu Bündeln, so dick wie ein Mann, und biegt je zwei davon zu einem Bogen zusammen. Nach zwanzig Jahren ist das Schilf morsch, und die Moorfischer bauen die Halle neu, genau wie vorher.',
    'Wer in die Halle tritt, bekommt zuerst Kaffee, dann einen Platz auf den Kissen und erst danach Fragen gestellt. Ein Gast, der vor dem Kaffee von Geschäften redet, bekommt den Kaffee trotzdem, aber kalt.',
    'Die beiden Schilftürme am Eingang sieht man über das ganze Moor. Wer sich im Nebel verirrt, hält auf sie zu. Manchmal stellt der Wirt nachts eine Laterne dazwischen, wenn noch ein Boot draußen ist.',
  ] },
}, p => {
  const mat = mats[p.appearance('Matten', ['Weidengeflecht', 'Bambuslamellen'])]
  const carpet = carpets[p.appearance('Teppiche', ['Rot', 'Grün'])]
  reedHall(p, { mat, carpet })
})
