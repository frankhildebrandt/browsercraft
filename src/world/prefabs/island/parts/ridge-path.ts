import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import { pairedSteps } from './entrance-steps'

interface RidgeStep { z: number; deck: number; kind: 'gang' | 'stufe' }

/** Climb towards the ridge without dropping into a hollow or rising by more than one step. */
export function ridgeCourse(span: number, ground: (z: number) => number) {
  const steps: RidgeStep[] = []
  let deck = ground(span) + 1
  for (let z = span; z >= 0; z--) {
    const rising = ground(z) + 1 > deck
    if (rising) deck++
    steps.push({ z, deck, kind: rising ? 'stufe' : 'gang' })
  }
  return steps
}

/** Connect the landing, gated approach and treasure ledge shared by windows and summit markers. */
export function ridgePath(p: IslandPrefab, span: number, stone: number, clearance = 3) {
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = ridgeCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stair = Block.StoneStairs + (p.rotation + 2) % 4
  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      p.cell(x, step.deck, step.z, x === 0 && step.kind === 'stufe' ? stair : stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + clearance, step.z, Block.Air)
    }
  }
  const start = course[0].deck
  if (sealed) {
    for (const x of [-1, 1]) p.cell(x, start + 1, span, Block.StoneFence)
    p.cell(0, start + 1, span, Block.OakGate + p.rotation % 2)
  }
  p.place(pairedSteps, [0, start, span], { footing: stone, tread: Block.StoneStairs, reach: 12 })
  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', span)
  p.describe('LaufY', start + 1)
  p.describe('ZielY', top.deck + 1)
  p.describe('Steigung', top.deck - start)
  p.describePoint('Tür', 0, start + 1, span)
  p.describePoint('Stand', 0, top.deck + 1, 0)
  p.describePoint('Kisten', 1, top.deck + 1, 0)
  return { course, top, archDeck }

  /** The player's head still overlaps the lintel when stepping up on its far side. */
  function archDeck(z: number) {
    return course[Math.min(span, span - z + 1)].deck
  }
}
