import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { churchyard, staveHall, type StaveStyle } from '../../parts/stave-hall/hall'

const roofs = {
  Silbergrau: { shell: Block.WeatheredShingles, pitch: Block.ShinglePitch, ridge: Block.ShingleRidge },
  Lärche: { shell: Block.LarchShingles, pitch: Block.LarchShinglePitch, ridge: Block.LarchShingleRidge },
} as const

const walls = { Teer: Block.TarredTimber, Kiefer: Block.LarchBoards } as const

export default definePrefab({
  id: 'expedition-stave-hall', name: 'Stabhalle am Frostfjord', family: 'stave-hall', site: 'field',
  landmark: true, residents: ['villager'], trimOffset: 5,
  profile: { width: 12, length: 9, height: 22, groundProbeReach: 11, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Die Masten der Halle stammen aus Kiefern, denen man zehn Jahre vor dem Fällen die Äste nahm. So trocknet das Harz im Stamm, und das Holz fault nicht. Wer eine Stabhalle bauen will, beginnt also zehn Jahre vorher.',
    'Die Drachenköpfe an den Giebeln schauen aufs Wasser. Man sagt, sie halten die Stürme davon ab, in die Halle zu kommen. Dass sie auch die Möwen verscheuchen, sagt man nicht so laut.',
    'Im Umgang um die Halle legen die Fjordleute ihre nassen Mäntel ab. Wer mit Schnee an den Stiefeln über die Schwelle tritt, muss den Boden fegen, bis die Glocke im Glockenstuhl wieder schlägt.',
  ] },
}, p => {
  const shingles = roofs[p.appearance('Schindeln', ['Silbergrau', 'Lärche'])]
  const planks = walls[p.appearance('Wände', ['Teer', 'Kiefer'])]
  const style: StaveStyle = { shingles, planks, carving: Block.WaveCarving }
  staveHall(p, style)
  churchyard(p, style)
})
