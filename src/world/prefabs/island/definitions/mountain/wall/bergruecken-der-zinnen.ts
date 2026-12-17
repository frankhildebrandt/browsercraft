import { Block, Item } from '../../../../../block-ids'
import { pairedSteps } from '../../../parts/entrance-steps'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'

const legs = [18, 26, 34] as const
const arms = [10, 14, 18] as const
const rises = [4, 6, 8] as const
const bends = ['Ein Winkel', 'Zwei Winkel', 'S-Bogen'] as const
const fabrics = ['Ziegel', 'Bruchstein', 'Stampferde'] as const

export interface RidgeStep { x: number, z: number, deck: number, kind: 'gang' | 'stufe' }

/** Keep each landing level until the next rise so both directions can use the same stairs. */
export function ridgeCourse(leg: number, arm: number, rise: number, bend: typeof bends[number],
  ground: (x: number, z: number) => number): RidgeStep[] {
  const points: [number, number][] = []
  for (let z = 0; z <= leg; z++) points.push([0, z])
  for (let x = 1; x <= arm; x++) points.push([x, leg])
  if (bend !== 'Ein Winkel') {
    const dir = bend === 'S-Bogen' ? 1 : -1
    for (let z = 1; z <= arm; z++) points.push([arm, leg + dir * z])
  }
  const climbs = new Set<number>()
  for (let i = 1; i <= rise; i++) climbs.add(Math.round(i * (points.length - 1) / (rise + 1)))
  let deck = ground(0, 0) + 1
  let grade = deck
  return points.map(([x, z], index) => {
    const before = deck
    if (climbs.has(index)) grade++
    const target = Math.max(ground(x, z) + 1, grade)
    if (target > deck) deck += 1
    return { x, z, deck, kind: deck > before ? 'stufe' : 'gang' }
  })
}

function furnishCache(p: IslandPrefab, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.StormRivet, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Der Maurer folgte dem Rücken so genau, dass die Mauer bergauf und bergab läuft. Ein Kind konnte hinter den Zinnen ungesehen Wasser zu den eingeschlossenen Wachen tragen.',
  ] },
  id: 'wall-2', name: 'Bergrücken der Zinnen', family: 'wall', site: 'mountain',
  profile: { width: 7, length: 8, height: 14, groundProbeReach: 8, maxGroundRelief: 12, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const leg = p.appearance('First', legs)
  const arm = p.appearance('Arm', arms)
  const rise = p.appearance('Anstieg', rises)
  const bend = p.appearance('Winkel', bends)
  const fabric = p.appearance('Mauerwerk', fabrics)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = ridgeCourse(leg, arm, rise, bend, (x, z) => p.ground(x, z))
  const stone = fabric === 'Ziegel' ? Block.FlemishBrick : fabric === 'Stampferde' ? Block.Terracotta : p.palette.stone
  const stairZ = Block.StoneStairs + (p.rotation % 4)
  const stairX = Block.StoneStairs + ((p.rotation + 3) % 4)
  const stairBack = Block.StoneStairs + ((p.rotation + 2) % 4)
  const end = course[course.length - 1]

  const occupied = new Set(course.map(step => `${step.x},${step.z}`))
  const free = (x: number, z: number) => !occupied.has(`${x},${z}`)

  for (let index = 0; index < course.length; index++) {
    const step = course[index]
    const prev = course[index - 1]
    const next = course[index + 1]
    const alongX = prev ? step.x !== prev.x : Boolean(next && next.x !== step.x)
    const alongZ = prev ? step.z !== prev.z : true
    const facing = !prev ? stairZ
      : step.x !== prev.x ? stairX
        : step.z < prev.z ? stairBack : stairZ
    const offsets: [number, number][] = [[0, 0]]
    if (alongZ) for (const side of [-1, 1]) offsets.push([side, 0])
    if (alongX) for (const side of [-1, 1]) offsets.push([0, side])
    for (const [dx, dz] of offsets) {
      const x = step.x + dx
      const z = step.z + dz
      if ((dx || dz) && !free(x, z)) continue
      p.post(x, step.deck - 1, z, stone)
      if (dx === 0 && dz === 0 && step.kind === 'stufe') p.cell(x, step.deck, z, facing)
      else p.cell(x, step.deck, z, stone)
      p.box(x, step.deck + 1, z, x, step.deck + 3, z, Block.Air)
    }
    if (step.kind === 'gang' && index % 2 === 0) {
      const mx = alongZ ? step.x + 2 : step.x
      const mz = alongX ? step.z + 2 : step.z
      if (free(mx, mz)) p.post(mx, step.deck + 1, mz, stone)
    }
  }
  const bendAt = course.find(step => step.x === 1 && step.z === leg) ?? course[leg]
  const flank = bendAt.z + 2
  p.post(bendAt.x, bendAt.deck + 2, flank, stone)
  p.lantern(bendAt.x, bendAt.deck + 3, flank)
  const doorY = course[2].deck + 1
  if (sealed) p.cell(0, doorY, 2, Block.OakGate + p.rotation % 2)
  const chestX = end.x + (end.x === course[course.length - 2]?.x ? 1 : 0)
  const chestZ = end.z + (end.z === course[course.length - 2]?.z ? 1 : 0)
  furnishCache(p, chestX, end.deck + 1, chestZ)
  p.post(end.x + 3, end.deck, end.z, stone)
  p.cell(end.x + 3, end.deck + 1, end.z, Block.GlowMoss)

  p.place(pairedSteps, [1, course[0].deck, 0], { footing: stone, tread: Block.StoneStairs, reach: 12 }, 2)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', leg)
  p.describe('LaufY', course[0].deck + 1)
  p.describe('Steigung', end.deck - course[0].deck)
  p.describe('Winkel', bend === 'Ein Winkel' ? 1 : 2)
  p.describe('ZielX', end.x)
  p.describe('ZielZ', end.z)
  p.describe('ZielY', end.deck + 1)
  p.describe('Räume', bend === 'Ein Winkel' ? 2 : 3)
  p.describePoint('Tür', 0, doorY, 2)
  p.describePoint('Stand', end.x, end.deck + 1, end.z)
  p.describePoint('Kisten', chestX, end.deck + 1, chestZ)
})
