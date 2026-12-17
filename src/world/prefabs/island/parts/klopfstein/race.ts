import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { sandstoneApproach } from '../entrance-steps'
import { houseRoof } from '../toolkit/roofs'

/** Separate masonry races receive water under each wheel; a bridge crosses between the two penstocks. */
export function millRace(p: PrefabBuilder) {
  p.box(-13, -2, 1, 12, 0, 8, B.MossCobble)
  for (let x = -13; x <= 12; x++) for (const z of [1, 8]) {
    p.post(x, -2, z, x % 4 === 0 ? B.GraniteAshlar : B.MossCobble)
  }
  for (const x of [-13, 12]) for (let z = 2; z < 8; z++) p.post(x, -2, z, B.GraniteAshlar)
  p.box(-13, 1, 1, 12, 9, 8, B.Air)
  p.box(-13, 1, -13, 13, 3, -11, B.GraniteAshlar)
  p.box(-12, 3, -12, 12, 3, -12, B.Water)
  for (const x of [-5, 5]) {
    const side = Math.sign(x), chute = side * 12
    p.box(chute - 1, 2, -12, chute + 1, 3, 5, B.TarredTimber)
    p.box(chute, 3, -12, chute, 3, 4, B.Water)
    for (const z of [-11, -7, -3, 1, 5]) p.post(chute, 1, z, B.GraniteAshlar)
    p.box(x - 4, -1, 4, x + 4, 0, 6, B.Water)
    for (let d = 3; d <= 7; d++) {
      const feedX = x + d * side, level = d < 5 ? 1 : d < 7 ? 2 : 3
      p.box(feedX, level - 1, 4, feedX, level, 6, B.LarchBoards)
      p.cell(feedX, level, 5, B.Water)
    }
    p.cell(x + 2 * side, 0, 5, B.TarredTimber)
    p.cell(x + 2 * side, 1, 5, B.LarchHalf)
    p.cell(x, 2, 5, B.StrauberAxle + (p.rotation + (side > 0 ? 2 : 0)) % 4)
    p.box(x, 0, 7, x, 2, 7, B.GraniteAshlar)
    p.cell(x, 2, 6, B.TarredTimber)
    p.cell(x, 2, 7, B.StoneHalf)
    p.box(x - 4, 1, 8, x + 4, 1, 8, B.LarchFence)
  }
  p.box(-1, 1, 1, 1, 1, 9, B.LarchBoards)
  for (const x of [-2, 2]) {
    p.box(x, 1, 4, x, 1, 9, B.LarchBoards)
    p.box(x, 2, 4, x, 2, 9, B.LarchFence)
    p.cell(x, 3, 9, B.CopperLantern)
  }
  p.box(-1, 0, 10, 1, 0, 12, B.GraniteAshlar)
  p.box(-1, 1, 10, 1, 1, 10, B.StoneStairs + (p.rotation + 2) % 4)
  p.box(-1, 1, 11, 1, 3, 12, B.Air)
  sandstoneApproach(p, 13)
}

/** The twin hoods shelter the two wheels separately; the long gallery shares a pitched roof and drying racks. */
export function wheelGallery(p: PrefabBuilder, twins: boolean) {
  p.box(-10, 1, 1, 10, 1, 3, B.LarchBoards)
  for (const x of [-10, 10]) p.box(x, 2, 1, x, 5, 1, B.LarchLog)
  for (const x of [-5, 5]) {
    p.cell(x, 2, 2, B.LarchLog)
    p.cell(x, 3, 2, (x < 0 ? B.GrindingSluice : B.StampingSluice) + p.rotation)
    p.cell(x - 1, 2, 2, x < 0 ? B.HayBale : B.BarleyMeasure)
    if (twins) {
      for (const dx of [-3, 3]) for (const z of [1, 7]) {
        p.box(x + dx, 1, z, x + dx, 6, z, B.LarchLog)
        p.cell(x + dx, 5, z, B.LimestoneAshlar)
      }
      p.place(houseRoof, [x, 7, 4], { halfWidth: 3, halfLength: 3, covering: 'patina', form: 'gable' })
      p.cell(x, 8, 7, B.BronzeMedallion)
    }
  }
  if (!twins) {
    for (const x of [-10, -3, 3, 10]) p.box(x, 1, 7, x, 6, 7, B.LarchLog)
    p.box(-10, 6, 7, 10, 6, 7, B.TarredTimber)
    p.place(houseRoof, [0, 7, 4], { halfWidth: 3, halfLength: 10, covering: 'cedar', form: 'shed', slope: .5 }, 3)
    for (const x of [-8, 8]) {
      p.box(x, 4, 7, x, 5, 7, B.DryingNet + p.rotation % 2)
      p.cell(x + 1, 5, 7, B.CanvasLinen)
    }
  }
}
