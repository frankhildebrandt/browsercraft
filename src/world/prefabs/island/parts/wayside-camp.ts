import { Block, Item } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { approach } from './regional/fittings'
import { tent } from './tent'

interface SleepingTent { halfWidth: number; halfLength: number; ochre: boolean; repaired: boolean }

/** Keep the platforms close to the ground directly beneath each part of the camp. */
export function campCourtLevel(p: PrefabBuilder) {
  return Math.min(0, 1 + Math.max(p.ground(0, 0), p.ground(-2, 0), p.ground(2, 0),
    p.ground(0, -2), p.ground(0, 2)))
}

export function sleepingTent(p: PrefabBuilder, options: SleepingTent) {
  const l = options.halfLength
  const level = Math.min(0, 1 + Math.max(p.ground(0, 0), p.ground(0, -l), p.ground(0, l)))
  p.place(tentPlatform, [0, level, 0], options)
}

/** Give a sleeping tent a dry, supported floor with a clear walk through the entrance. */
function tentPlatform(p: PrefabBuilder, { halfWidth: w, halfLength: l, ochre, repaired }: SleepingTent) {
  p.box(-w, 1, -l, w, 2, l, Block.Air)
  for (const x of [-w, -1, w]) for (const z of [-l, 1 - l, 0, l]) p.post(x, -1, z, p.palette.beam)
  p.place(tent, [0, 0, 0], { halfWidth: w, halfLength: l, ochre, furnished: false, repaired })
  p.cell(-1, 1, 1 - l, Block.BlueCarpet)
  p.cell(1, 1, 1 - l, Block.WoodenSeat)
  approach(p, l + 1, 0, -1)
}

/** Keep the shared hearth on bare stone and store provisions beside the approach. */
export function campCourt(p: PrefabBuilder, { worn, windbreak }: { worn: boolean; windbreak: boolean }) {
  const { stone, food } = p.palette
  for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) p.post(x, 0, z, stone)
  p.box(-2, 1, -2, 2, 2, 2, Block.Air)
  p.cell(0, 1, 0, Block.Campfire)
  for (const side of [-1, 1]) {
    p.cell(side * 2, 1, -1, Block.StoneHalf)
    p.cell(side * 2, 1, 0, Block.StoneHalf)
  }
  if (windbreak) {
    for (let z = -3; z <= 1; z++) p.post(-3, 1, z, stone)
    p.cell(-3, 2, -2, Block.StoneHalf)
    p.cell(-3, 2, 0, Block.StoneHalf)
  }
  for (let z = 3; z <= 10; z++) for (let x = -1; x <= 1; x++) {
    p.post(x, -1, z, stone)
    p.cell(x, 0, z, Block.RootLoam)
  }
  p.box(-1, 1, 3, 1, 2, 10, Block.Air)
  approach(p, 11)
  for (let x = 2; x <= 3; x++) for (let z = 3; z <= 4; z++) p.post(x, 0, z, stone)
  p.treasure(2, 1, 4, [
    { id: Item.Firestarter, count: 1 }, { id: Item.Rod, count: 3 }, { id: worn ? Block.CanvasLinen : food.item, count: 2 },
  ])
  p.cell(3, 1, 4, Block.FreightCrate)
  p.cell(3, 1, 3, Block.CeramicJug)
  if (!worn) p.cell(3, 2, 4, Block.PaperLantern)
}
