import { CAVE_NETWORK_GENERATOR_VERSION } from '../../../../grid'
import { Block } from '../../../../block-ids'
import { court } from '../../parts/ziggurat/court'
import { burialHall, shrine } from '../../parts/ziggurat/shrine'
import { terraces, type BrickStyle } from '../../parts/ziggurat/terraces'
import { definePrefab } from '../../prefab-design'

const bricks = {
  Lehmziegel: { body: Block.SunstoneBrick, trim: Block.SandstoneAshlar },
  Kalkziegel: { body: Block.LimestoneAshlar, trim: Block.SandstoneCarving },
  Rotziegel: { body: Block.Terracotta, trim: Block.SandstoneAshlar },
} as const
const glazes = { Lapisblau: Block.BlueCeramic, Türkis: Block.GreenCeramic } as const

export default definePrefab({
  id: 'expedition-ziggurat', name: 'Zikkurat der Abendsterne', family: 'ancient-temple', site: 'field',
  landmark: true, infill: 'afterTrails', since: CAVE_NETWORK_GENERATOR_VERSION, residents: ['stargazer'], trimOffset: 4,
  profile: { width: 11, length: 13, height: 22, groundProbeReach: 13, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Jeden Abend trug eine Schreiberin den ersten Stern in eine Tontafel ein. In der Nacht, in der sie keinen fand, malte sie stattdessen ihre Katze.',
    'Die Baumeister zählten die Stufen laut mit. Bei der letzten bekam jeder Träger eine Dattel. Deshalb stritten sie noch Jahre später darüber, wie viele Stufen es sind.',
    'Vor dem Altar liegt ein Teppich, der nie ausgeklopft wird. Fragt man die Sterndeuter danach, schauen sie sehr lange nach oben.',
  ] },
}, p => {
  const style: BrickStyle = { ...bricks[p.appearance('Mauerwerk', ['Lehmziegel', 'Kalkziegel', 'Rotziegel'])],
    glaze: glazes[p.appearance('Glasur', ['Lapisblau', 'Türkis'])] }
  terraces(p, style)
  burialHall(p, style)
  shrine(p, style)
  court(p, style)
})
