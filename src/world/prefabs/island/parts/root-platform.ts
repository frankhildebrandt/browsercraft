import { Block, Item } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { regionalRoof } from './regional/fittings'

export type CanopyRole = 'landing' | 'lookout' | 'garden' | 'store'
export type RootCondition = 'Junges Geflecht' | 'Überwachsen' | 'Ausgedünnt'

interface RootPlatform {
  role: CanopyRole
  width: number
  condition: RootCondition
  curvedRoof: boolean
  fruit: number
}

/** Build and furnish an elevated landing around the trunks supporting it. */
export function rootPlatform(p: PrefabBuilder, { role, width, condition, curvedRoof, fruit }: RootPlatform) {
  const { wood, beam, growth } = p.palette
  p.box(-width, 0, -1, width, 0, 1, wood)
  for (const x of [-width, width]) {
    const side = Math.sign(x)
    p.post(x, 0, 0, beam)
    p.box(x, 1, -1, x, 1, 0, Block.OakFence)
    p.box(x - side, -1, -1, x, -1, 1, Block.RootWicker)
    p.cell(x - side, 1, 0, role === 'garden' ? Block.GlowfigBough : Block.GroundSpore)
    if (condition === 'Überwachsen') {
      p.box(x, 1, 0, x, 3, 0, beam)
      p.box(x, 3, -1, x, 3, 1, beam)
      p.box(x, 4, -1, x, 4, 1, growth)
    }
  }
  if (role !== 'store') {
    if (role === 'landing') p.cell(1, 1, -1, Block.GlowfigBough)
    if (role === 'lookout') p.cell(-1, 1, -1, Block.SurveyStone)
    if (role === 'garden') p.cell(1, 1, -1, Block.GlowMoss)
    return
  }

  for (const x of [-2, 2]) {
    p.box(x, 1, -1, x, 3, -1, beam)
    p.box(x, 2, 0, x, 3, 0, Block.RootWicker)
  }
  p.box(-2, 1, -1, 2, 1, -1, Block.RootWicker)
  const slope = curvedRoof ? .55 : .26
  p.place(regionalRoof, [0, 0, -1], { width: 3, length: 1, eaves: 4, rise: slope, tile: wood })
  if (condition !== 'Ausgedünnt') for (let x = -2; x <= 2; x++) {
    const top = 5 + Math.floor((3 - Math.abs(x)) * slope)
    p.box(x, top, -2, x, top, 0, growth)
  }
  p.lantern(-1, 1, 0)
  p.treasure(1, 1, 0, [{ id: Item.Glowfigs, count: fruit }, { id: Block.RootWicker, count: 4 }])
}
