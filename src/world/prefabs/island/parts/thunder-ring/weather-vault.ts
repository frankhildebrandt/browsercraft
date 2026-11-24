import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder } from '../../prefab-builder'

type BayUse = 'records' | 'samples' | 'repairs'

/** Set an enclosed side chamber against the circular vault. */
function weatherBay(p: PrefabBuilder, { use, loot }: { use: BayUse; loot: number }) {
  p.box(-2, 0, -2, 2, 4, 2, Block.VioletTuff)
  p.box(-1, 1, -1, 1, 3, 1, Block.Air)
  p.box(0, 1, 1, 0, 2, 2, Block.Air)
  p.box(-1, 0, -1, 1, 0, 2, Block.SunstoneBrick)
  p.cell(1, 1, -1, Block.QuartzLantern)
  if (use === 'records') {
    p.cell(0, 1, 2, Block.StoneGate + p.rotation % 2)
    p.cell(-1, 1, -1, Block.Bookcase)
    p.treasure(0, 1, -1, [{ id: Item.StormRivet, count: loot }, { id: Block.WindCollector, count: 1 }])
  } else {
    p.cell(-1, 1, -1, use === 'samples' ? Block.SurveyStone : Block.Bench)
    p.cell(0, 1, -1, use === 'samples' ? Block.CobaltVane : Block.FreightCrate)
  }
}

function weatherDescent(p: IslandPrefab, x: number, depth: number) {
  const top = p.length - 1, landing = top - depth
  p.box(x - 1, -depth, 1, x + 1, -depth, landing, Block.SunstoneBrick)
  p.box(x - 1, -depth + 1, 1, x + 1, -depth + 3, landing, Block.Air)
  for (const edge of [x - 2, x + 2]) {
    p.post(edge, 0, top - 1, Block.VioletTuff)
    p.cell(edge, 1, top - 1, Block.QuartzLantern)
  }
  for (let step = 1; step <= depth; step++) {
    const z = top - step, y = -step
    p.box(x - 1, y - 1, z, x + 1, y - 1, z, Block.SunstoneBrick)
    p.box(x - 1, y + 1, z, x + 1, y + 3, z, Block.Air)
    p.box(x - 1, y, z, x + 1, y, z, Block.SandstoneAshlarStairs + p.rotation)
  }
}

/** Excavate a circular weather chamber and connect its optional work bays. */
export function weatherVault(p: IslandPrefab, { depth, rooms, stair }: { depth: number; rooms: number; stair: number }) {
  const y = -depth, ceiling = Math.min(-2, y + 4), side = Math.sign(stair)
  for (let x = -5; x <= 5; x++) {
    const reach = Math.floor(Math.sqrt(25 - x * x))
    p.box(x, y, -reach, x, -1, reach, Block.VioletTuff)
    if (Math.abs(x) >= 5) continue
    const interior = Math.floor(Math.sqrt(16 - x * x))
    p.box(x, y + 1, -interior, x, ceiling, interior, Block.Air)
    p.box(x, y, -interior, x, y, interior, Math.abs(x) < 2 ? Block.CompassMosaic : Block.SunstoneBrick)
  }
  const sockets = [[side, -2], [-side, -2], [-side, 2]]
  const uses: readonly BayUse[] = ['records', 'samples', 'repairs']
  for (const [i, [bank, z]] of sockets.slice(0, rooms - 1).entries()) {
    p.box(0, y, z, bank * 4, y, z, Block.SunstoneBrick)
    p.box(0, y + 1, z, bank * 4, y + 2, z, Block.Air)
    p.place(weatherBay, [bank * 6, y, z], { use: uses[i], loot: 2 + Math.floor(p.roll(419, bank, z) * 4) }, bank < 0 ? 3 : 1)
  }
  p.cell(0, y + 1, -2, Block.ChartPlinth)
  p.cell(0, y + 2, -2, Block.WindCollector)
  weatherDescent(p, stair, depth)
}
