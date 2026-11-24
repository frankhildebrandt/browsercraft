import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'

/** Form the vaulted burial gallery and its adjoining stair lobby. */
export function cryptGallery(p: PrefabBuilder, { length, height, worn, pane }: {
  length: number; height: number; worn: boolean; pane: number
}) {
  p.box(-3, 1, 0, 3, height, length, Block.Air)
  p.box(-3, 0, 0, 3, 0, length, Block.RunePavement)
  const threshold = length - 2
  p.box(-3, 1, threshold, 3, height, threshold, Block.CryptMasonry)
  p.box(-1, 1, threshold, 1, 2, threshold, Block.Air)
  p.box(0, 3, threshold, 0, height - 1, threshold, Block.Air)
  for (let z = length - 2; z > 0; z -= 3) {
    for (const side of [-1, 1]) {
      p.box(side * 3, 1, z, side * 3, height, z, Block.ArcadePier)
      p.cell(side * 2, height, z, Block.CryptMasonry)
    }
    p.box(-1, height + 1, z, 1, height + 1, z, Block.OssuaryRelief)
  }
  p.box(-2, 1, 0, 2, 1, 0, Block.ArcadePier)
  p.treasure(0, 1, 0, [{ id: Item.Crystal, count: 2 }, { id: Item.MistBerries, count: 2 }])
  p.box(-1, 3, 0, 1, 4, 0, pane + p.rotation % 2)
  for (const x of [-2, 2]) {
    p.cell(x, 3, 0, Block.Witchglass)
    p.cell(x, 2, 0, worn ? Block.MossedAshlar : Block.OssuaryRelief)
  }
  p.cell(-2, 1, 1, Block.CryptLantern)
  p.cell(2, 1, length - 1, Block.Witchglass)
  if (worn) p.cell(2, 1, 1, Block.StoneHalf)
}

/** Add a glazed side chapel on the far side of the gallery wall. */
export function cryptChamber(p: PrefabBuilder, { reach, pane, archive, loot }: {
  reach: number; pane: number; archive: boolean; loot: PrefabChest['loot'][number]
}) {
  p.box(-2, 1, 1, 2, 4, reach - 1, Block.Air)
  p.box(-2, 0, 0, 2, 0, reach - 1, Block.RunePavement)
  p.box(0, 1, -1, 0, 3, 0, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, 0, pane + p.rotation % 2)
  p.cell(0, 4, 0, Block.OssuaryRelief)
  p.cell(-2, 1, reach - 1, archive ? Block.Bookcase : Block.SilverRelief)
  p.cell(2, 1, reach - 1, archive ? Block.Witchglass : Block.SaltLantern)
  p.treasure(0, 1, reach - 1, [loot])
}
