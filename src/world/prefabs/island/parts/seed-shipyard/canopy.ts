import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Taper two teal leaf blades around a copper midrib and turn their ends up like a bow. */
export function keelRoof(p: PrefabBuilder, { length, tip }: { length: number; tip: number }) {
  for (let z = -length - 4; z <= length + tip; z++) {
    const overhang = Math.max(0, Math.abs(z) - length)
    const span = Math.max(0, 6 - overhang * 2)
    const rise = Math.max(0, overhang - 1)
    for (let x = -span; x <= span; x++) {
      const edge = Math.abs(x)
      const y = 3 - Math.ceil(edge / 2) + rise
      const vein = (z + length - Math.floor(edge / 2)) % 5 === 0
      const bearing = (p.rotation + (x < 0 ? 3 : 1)) % 4
      if (Math.abs(z) === length && edge <= 4 && y > 0) {
        p.box(x, 0, z, x, y - 1, z, edge % 2 ? Block.RootAmberGlass + p.rotation % 2 : Block.MangroveLog)
      }
      if (!x) {
        p.box(0, y - (overhang > 1 ? 2 : 1), z, 0, y - 1, z, Block.MangroveLog)
        p.cell(0, y, z, Block.CopperRidge + (p.rotation + 1) % 4)
      } else if (edge === 1 && !overhang && !vein) p.cell(x, y, z, Block.RoofSkylight)
      else if (edge % 2 === 0) {
        p.cell(x, y - 1, z, Block.TealHide)
        p.cell(x, y, z, (vein ? Block.CopperPitch : Block.TealHideRoof) + bearing)
      } else p.cell(x, y, z, vein ? Block.CopperPanel : Block.TealHide)
    }
  }
}

/** Train a living davit out over the slip and hang glowing, pointed propagule baskets from its fork. */
export function podDavit(p: PrefabBuilder, { side, pods }: { side: number; pods: number }) {
  p.post(0, 8, 0, Block.MangroveLog)
  for (let reach = 0; reach < 5; reach++) {
    p.box(side * reach, 8 + reach, 0, side * (reach + 1), 9 + reach, 0, Block.MangroveLog)
  }
  p.box(side, 10, -1, side * 2, 10, -3, Block.MangroveLog)
  p.box(side, 11, -3, side * 3, 11, -4, Block.MangroveLeaves)
  p.box(side * 2, 12, -3, side * 3, 12, -3, Block.MangroveLeaves)
  for (const branch of pods === 2 ? [-1, 1] : [1]) {
    const x = side * 5, z = branch * 3
    p.box(x, 13, 0, x, 13, z, Block.MangroveLog)
    p.box(x - 2, 14, z - 1, x + 2, 14, z + 1, Block.MangroveLeaves)
    p.box(x - 1, 15, z, x + 1, 15, z + branch, Block.MangroveLeaves)
    p.box(x - 1, 14, z + branch * 2, x + 1, 14, z + branch * 2, Block.MangroveLeaves)
    p.cell(x + side * 2, 13, z + branch, Block.MangroveLeaves)
    p.box(x, 11, z, x, 12, z, Block.HempBridgeHanger)
    p.cell(x, 10, z, Block.RootWicker)
    p.cell(x, 9, z, Block.PaperLantern)
    p.cell(x, 8, z, Block.RootTotem)
  }
}
