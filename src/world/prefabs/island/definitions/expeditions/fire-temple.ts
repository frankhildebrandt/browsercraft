import { CAVE_NETWORK_GENERATOR_VERSION } from '../../../../grid'
import { Block } from '../../../../block-ids'
import { stoneApproach } from '../../parts/entrance-steps'
import { fireHall, furnishings, OUTER, type FireTempleStyle } from '../../parts/fire-temple/hall'
import { definePrefab } from '../../prefab-design'

const styles = {
  Sandstein: { wall: Block.SandstoneAshlar, trim: Block.LimestoneAshlar, dome: Block.BlueCeramic },
  Ziegel: { wall: Block.SunstoneBrick, trim: Block.SandstoneCarving, dome: Block.GreenCeramic },
  Basalt: { wall: Block.BasaltBricks, trim: Block.SandstoneAshlar, dome: Block.GlazedTerracotta },
} as const satisfies Record<string, FireTempleStyle>

export default definePrefab({
  id: 'expedition-fire-temple', name: 'Feuertempel der vier Bögen', family: 'ancient-temple', site: 'field',
  landmark: true, infill: 'afterTrails', since: CAVE_NETWORK_GENERATOR_VERSION, residents: ['warden'], trimOffset: 6,
  profile: { width: 9, length: 10, height: 15, groundProbeReach: 11, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Das Feuer brennt seit sieben Generationen. Einmal ging es aus. Die Hüterin lief zum Nachbarn, der sich vor Jahren eine Lampe daran angezündet hatte, und holte es zurück.',
    'Unter der Kuppel flüstert man in einer Ecke und wird in der anderen verstanden. Hier wurden schon Hochzeiten verabredet, bevor die Brautleute davon wussten.',
    'Alle vier Bögen stehen offen, damit niemand fragen muss, durch welchen er kommen darf.',
  ] },
}, p => {
  const style = styles[p.appearance('Mauerwerk', ['Sandstein', 'Ziegel', 'Basalt'])]
  fireHall(p, style)
  furnishings(p, style)
  stoneApproach(p, OUTER + 1, { tread: Block.SandstoneAshlarStairs, footing: style.wall })
})
