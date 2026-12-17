import { Block, Item } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'

/** Retain a finite volume of water behind a removable seal and contain the runoff. */
function pressureChannel(p: PrefabBuilder, { waterDepth, lining }: { waterDepth: number; lining: number }) {
  p.box(-1, -1, -3, 1, 1, 3, lining)
  p.box(0, 0, -2, 0, waterDepth - 1, -1, Block.Water)
  p.cell(0, 0, 0, Block.SluiceSeal)
  p.box(0, 0, 1, 0, 1, 2, Block.Air)
  p.cell(0, 1, 3, Block.Air)
  p.cell(0, 0, 4, Block.BasaltStairs + (p.rotation + 2) % 4)
  p.cell(-1, 2, 0, Block.QuartzLantern)
  p.cell(1, 1, 0, Block.CobaltVane)
}

function descent(p: IslandPrefab, depth: number, x: number) {
  const z = p.length - 1
  p.cell(x + 1, 1, z, Block.QuartzLantern)
  for (let step = 0; step <= depth + 1; step++) {
    p.cell(x, -step, z - step, Block.BasaltStairs + p.rotation)
    p.box(x, -step + 1, z - step, x, -step + 3, z - step, Block.Air)
    if (step === 3 && p.writtenBlock(p.world(x, 1, z - step)) === Block.BlueCarpet) p.cell(x, 1, z - step, Block.Air)
    if (step < depth) p.box(x, -depth - 1, z - step, x, -step - 1, z - step, Block.RimeShale)
  }
}

function storeroom(p: IslandPrefab, depth: number, side: number, condition: string, partition: boolean) {
  const { length: l, width: w } = p
  const wall = side * 2, last = partition ? 2 : -2
  const lining = condition === 'Frisch gewartet' ? Block.StormCopper : Block.OxidizedCopper
  p.box(wall, -depth, -l + 1, wall, -2, last, lining)
  p.box(wall, -depth, last, side * (w - 1), -2, last, lining)
  p.box(wall, -depth, -3, wall, -depth + 2, -3, Block.Air)
  p.cell(wall, -depth, -3, Block.StoneGate + (p.rotation + 1) % 2)
  p.cell(wall, -depth + 3, -4, Block.QuartzLantern)
  p.treasure(side * (w - 1), -depth, -l + 2, [{ id: Item.StormRivet, count: 2 + Math.floor(p.roll(281) * 4) },
    { id: Item.SnowLichen, count: 3 }])
  p.box(side * (w - 1), -depth, -l + 3, side * (w - 1), -depth + 1, -l + 3, Block.FreightCrate)
  if (partition) {
    p.box(wall, -depth, -1, side * (w - 1), -2, -1, lining)
    p.box(wall, -depth, 1, wall, -depth + 2, 1, Block.Air)
    p.cell(side * (w - 1), -depth, 0, Block.Bench)
  }
}

export function reservoirBasement(p: IslandPrefab) {
  const depth = p.appearance('Stollentiefe', [5, 6])
  const x = p.appearance('Schieberachse', [-3, 3])
  const stair = p.appearance('Stollenabgang', [-1, 0, 1])
  const rooms = p.appearance('Untergeschossräume', [2, 3])
  const condition = p.appearance('Erhaltungszustand', ['Frisch gewartet', 'Angerostet', 'Verlassen'])
  const waterDepth = p.appearance('Wasserstand', [1, 2])
  const { length: l, width: w } = p
  p.box(-w, -depth - 1, -l, w, -1, l, Block.RimeShale)
  p.box(-w + 1, -depth, -l + 1, w - 1, -2, l - 1, Block.Air)
  p.box(-w + 1, -depth - 1, -l + 1, w - 1, -depth - 1, l - 1, Block.SlateAshlar)
  for (const z of [-l + 1, -2, l - 2]) p.box(-w + 1, -2, z, w - 1, -2, z, Block.RimeveinPillar)
  p.cell(x, -depth, l - 3, Block.RimeveinPillar)
  p.cell(x, -depth + 1, l - 3, Block.QuartzLantern)
  const lining = condition === 'Verlassen' ? Block.RimeveinPillar : Block.StormCopper
  p.place(pressureChannel, [x, -depth, -3], { waterDepth, lining })
  storeroom(p, depth, -Math.sign(x), condition, rooms === 3)
  descent(p, depth, stair)
}
