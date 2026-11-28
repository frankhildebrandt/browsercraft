import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import { definePrefab } from '../../../prefab-design'
import { bluffSpruce, grassBluff, hideRack, lodgePath, paintedButtes } from '../../../parts/totem-city/grounds'
import { hideLodge } from '../../../parts/totem-city/lodge'
import { hornedTotem } from '../../../parts/totem-city/totem'

const skins = ['russet', 'teal', 'natural'] as const
const hides = ['Rötel', 'Petrol', 'Natur'] as const
const poles = ['Gefiedert', 'Zedernholz'] as const
const norths = ['Langfirst', 'Rauchkrone'] as const

/** One block in eight islands grows this camp, and never on the same roll as the violet city. */
export const TOTEM_CITY_CHANCE = 0.12
export const TOTEM_CITY_TAG = 8817
export const TOTEM_CITY_HALF = 50

export function totemCityAppears(seed: number) {
  return hashAt(0, TOTEM_CITY_TAG, 0, seed) < TOTEM_CITY_CHANCE
}

export default definePrefab({
  lore: { stories: [
    'Als Regen das alte Versammlungshaus nahm, trug jedes Viertel einen geschnitzten Pfosten zum Hügel. Um diese Pfosten wuchs das nächste Dorf, mit Platz für alle vier Feuer.',
  ] },
  id: 'totem-city', name: 'Totemstadt', family: 'totem-city', site: 'field',
  landmark: true, trimOffset: 0,
  profile: { width: TOTEM_CITY_HALF, length: TOTEM_CITY_HALF, height: 24, groundProbeReach: 8,
    maxGroundRelief: 24, requiresAccess: true },
}, p => {
  const dye = hides.indexOf(p.appearance('Haut', hides))
  const painted = p.appearance('Pfähle', poles) === 'Gefiedert'
  const smokeFlap = p.appearance('Nord', norths) === 'Rauchkrone'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = TOTEM_CITY_HALF
  const gate = half - 4

  grassBluff(p)
  for (const [index, [x, centre, radius, ridge]] of neighbourhood.entries()) {
    const z = centre + Math.floor(p.roll(41, x, centre) * 3) - 1
    const porch = radius + ridge + 1
    const outer = Math.abs(x) > 30
    const turn = outer ? 0 : x > 0 ? 1 : 3
    if (outer) lodgePath(p, x, z + porch)
    else lodgePath(p, x - Math.sign(x) * porch, z)
    const color = index < 2 ? 0 : (index + dye) % skins.length
    p.place(hideLodge, [x, 0, z], {
      radius, ridge, skin: skins[color], smokeFlap: index < 2 || p.roll(42, x, z) > .55,
    }, turn)
  }
  p.place(hideLodge, [0, 0, -19], { radius: 8, ridge: 5, skin: 'russet', smokeFlap })
  for (const [x, z, height] of [[-6, 8, 11], [8, -3, 13], [-10, -5, 8], [23, 30, 9]]) {
    p.place(hornedTotem, [x, 0, z], { height, painted })
  }
  for (const [x, z, height] of [[-21, 33, 12], [-26, 29, 13], [-31, 24, 10], [27, 11, 12], [-38, -12, 15], [12, -35, 10]]) {
    bluffSpruce(p, x, z, height)
  }
  paintedButtes(p)
  hideRack(p)
  p.cell(5, 1, 5, Block.Campfire)
  p.cell(4, 1, 6, Block.WickerStool)
  p.cell(4, 1, 3, Block.CeramicJug)
  p.box(-2, 1, gate, -2, 3, gate, Block.CedarLog)
  p.box(2, 1, gate, 2, 3, gate, Block.CedarLog)
  p.box(-1, 1, gate, -1, 1, gate, Block.RidgeRope)
  p.box(1, 1, gate, 1, 1, gate, Block.RidgeRope)
  p.cell(-6, 1, 9, Block.GlowMoss)
  p.box(0, 1, gate, 0, 2, gate, Block.Air)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  let tread = 0
  for (let z = gate + 1; z <= gate + 6; z++) {
    const ground = Math.min(p.ground(-1, z), p.ground(0, z), p.ground(1, z))
    if (ground >= tread - 1 && ground <= tread + 1) {
      p.access(0, z)
      p.access(1, z)
      break
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, tread, z, Block.Log)
      p.cell(x, tread, z, Block.StoneStairs + (p.rotation + 2) % 4)
      p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
    }
    tread -= 1
  }
  p.treasure(3, 1, 4, [
    { id: Item.Opal, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Grösse', half * 2)
  p.describe('Hofbreite', half * 2)
  p.describe('Hoflänge', half * 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', neighbourhood.length + 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', gate)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 4)
  p.describe('KistenX', 3)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 4)
  p.describe('MoosX', -6)
  p.describe('MoosY', 1)
  p.describe('MoosZ', 9)
})

/** Local centres and roof spans leave room for the porches facing the plaza. */
const neighbourhood: readonly (readonly [x: number, z: number, radius: number, ridge: number])[] = [
  [-14, 23, 7, 0], [16, 19, 8, 0],
  [-23, 4, 7, 3], [24, -1, 7, 2],
  [-22, -18, 6, 1], [22, -22, 6, 3],
  [34, 25, 5, 0], [-35, 27, 4, 1],
]
