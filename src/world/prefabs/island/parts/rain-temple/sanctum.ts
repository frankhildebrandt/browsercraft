import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { PLATFORM, TERRACES, type TempleStone } from './pyramid'

/** Temple walls on the platform: front wall, the two cross walls and the back wall, all on local Z. */
export const SANCTUM = { half: 4, front: 3, cross: [0, -3] as const, back: -6, wall: 4 } as const

/**
 * Three narrow chambers one behind another under corbelled vaults. A single doorway leads in from the stair,
 * and an open roof comb with a mask rises over the cross wall between the middle and the back chamber.
 */
export function sanctum(p: PrefabBuilder, stone: TempleStone, { comb }: { comb: number }) {
  const { half: w, front, cross, back, wall } = SANCTUM
  const y = PLATFORM + 1, top = y + wall
  p.box(-w, y, back, w, top + 1, front, stone.body)
  p.box(-w, y + wall - 1, back, w, y + wall - 1, front, stone.band)
  // Corbelled vault: each course inside steps in by one block until the capstones meet.
  p.box(-w + 1, y, back + 1, w - 1, y + wall - 2, front - 1, B.Air)
  p.box(-w + 2, y + wall - 1, back + 1, w - 2, y + wall - 1, front - 1, B.Air)
  p.box(-w + 3, y + wall, back + 1, w - 3, y + wall, front - 1, B.Air)
  for (const z of cross) p.box(-w + 1, y, z, w - 1, top, z, stone.body)
  p.box(0, y, front, 0, y + 2, front, B.Air)
  for (const z of cross) p.box(0, y, z, 0, y + 1, z, B.Air)
  for (const x of [-w, w]) p.box(x, y, front, x, top + 1, front, stone.band)
  frieze(p, stone, top + 1)
  roofComb(p, stone, top + 2, comb)
  chambers(p, y)
  for (const x of [-5, 5]) brazier(p, stone, x, y, TERRACES.at(-1)! - 1)
}

/** Painted panels between the corner pilasters and a row of jade bosses over the door. */
function frieze(p: PrefabBuilder, stone: TempleStone, y: number) {
  for (let x = -SANCTUM.half + 1; x < SANCTUM.half; x++) {
    p.cell(x, y, SANCTUM.front, x % 2 === 0 ? stone.accent : stone.band)
  }
  p.cell(0, y - 1, SANCTUM.front, B.CarvedKeystone)
}

/** A pierced crest two blocks thick. A mask with glowing eyes looks down the stair. */
function roofComb(p: PrefabBuilder, stone: TempleStone, y: number, height: number) {
  const z0 = SANCTUM.cross[1] - 1, z1 = SANCTUM.cross[1]
  const w = SANCTUM.half - 1
  for (let dy = 0; dy < height; dy++) {
    const span = dy >= height - 2 ? w - 1 : w
    for (let x = -span; x <= span; x++) {
      const pierced = dy > 1 && dy < height - 2 && Math.abs(x) < span && Math.abs(x) !== 1 && (x + dy) % 2 === 0
      p.box(x, y + dy, z0, x, y + dy, z1, pierced ? B.Air : dy === height - 1 ? stone.band : stone.body)
    }
  }
  const face = z1 + 1
  for (const x of [-1, 1]) {
    p.cell(x, y + 3, z1, B.TotemEye)
    p.cell(x * 2, y + 4, z1, stone.band)
    p.cell(x * 2, y + 4, face, stone.accent)
  }
  p.box(-1, y + 1, face, 1, y + 1, face, stone.accent)
  p.cell(0, y + 2, face, stone.band)
  p.cell(0, y + 5, z1, B.LitCryptLantern)
}

function chambers(p: PrefabBuilder, y: number) {
  const [first, second] = SANCTUM.cross
  // Front chamber: offerings either side of the door.
  for (const x of [-3, 3]) {
    p.cell(x, y, SANCTUM.front - 1, B.ClayPlanter)
    p.cell(x, y + 1, SANCTUM.front - 1, B.TideBlossom)
  }
  p.cell(0, y + 3, SANCTUM.front - 2, B.HangingLantern)
  // Middle chamber: a mat and two incense jars before the painted wall.
  p.box(-1, y, second + 1, 1, y, first - 1, B.RedCarpet)
  for (const x of [-3, 3]) p.cell(x, y, second + 1, B.CeramicJug)
  p.cell(0, y + 3, second + 1, B.HangingLantern)
  // Back chamber: the rain keepers' chest on a stone bench under the comb.
  p.box(-3, y, SANCTUM.back + 1, 3, y, SANCTUM.back + 1, B.MossedAshlar)
  p.treasure(0, y + 1, SANCTUM.back + 1, [{ id: Item.Emerald, count: 1 }, { id: Item.GoldIngot, count: 2 }, { id: Item.Glowfigs, count: 3 }])
  for (const x of [-2, 2]) p.cell(x, y + 1, SANCTUM.back + 1, B.LitCryptLantern)
  p.workspot('study', 0, second - 1, [0, SANCTUM.back + 1], y)
}

/** A stone fire bowl at the platform's front corners. */
function brazier(p: PrefabBuilder, stone: TempleStone, x: number, y: number, z: number) {
  p.cell(x, y, z, stone.band)
  p.cell(x, y + 1, z, B.Campfire)
}
