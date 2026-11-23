import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import type { BuildingPlan } from './plan'
import { streetWindow } from './shell'

function pitched(p: PrefabBuilder, { w, l, roof, roofTile, wall }: BuildingPlan) {
  const hip = roof === 'Walmdach'
  for (let x = -w - 1; x <= w + 1; x++) {
    const rise = w + 1 - Math.abs(x)
    const run = l + 1 - (hip ? Math.min(rise, l) : 0)
    const direction = x < 0 ? 3 : 1
    const block = x === 0 ? Block.ClayRoofTile : roofTile + (p.rotation + direction) % 4
    p.box(x, rise, -run, x, rise, run, block)
    const support = hip ? run : l
    if (rise > 0) for (const z of [-support, support]) p.box(x, 0, z, x, rise - 1, z, wall)
    if (hip && rise > 0) for (const sign of [-1, 1]) {
      const z = sign * (run + 1)
      const end = roofTile + (p.rotation + (sign < 0 ? 0 : 2)) % 4
      p.cell(x, rise - 1, z, end)
    }
  }
}

function glazed(p: PrefabBuilder, { w, l, roof, trim, roofTile, window }: BuildingPlan) {
  const step = roof === 'Sägezahn' ? 4 : 3
  for (let start = -w; start <= w; start += step) {
    const end = Math.min(start + step - 1, w)
    for (let x = start; x <= end; x++) {
      const rise = Math.min(4, x - start)
      const tile = roofTile + (p.rotation + 3) % 4
      p.box(x, rise, -l, x, rise, l, tile)
      for (const z of [-l, l]) p.box(x, 0, z, x, rise, z, trim)
    }
    const height = Math.min(4, end - start)
    if (height > 0) p.box(end, 0, -l + 1, end, height - 1, l - 1, streetWindow(p, window, 1))
  }
}

/** Finish the skyline with eaves, roof glazing or a parapet. */
export function roofline(p: PrefabBuilder, plan: BuildingPlan) {
  const { w, l, roof, trim, sill, chimney } = plan
  if (roof === 'Satteldach' || roof === 'Walmdach') pitched(p, plan)
  else if (roof === 'Sägezahn' || roof === 'Glasdach') glazed(p, plan)
  else {
    p.box(-w - 1, 0, -l - 1, w + 1, 0, l + 1, trim)
    for (const x of [-w, w]) p.box(x, 1, -l, x, 1, l, trim)
    for (const z of [-l, l]) {
      p.box(-w, 1, z, w, 1, z, trim)
      p.box(-w, 2, z, w, 2, z, sill)
    }
    if (roof === 'Dachgarten') for (const x of [-w + 2, 0]) for (const z of [-l + 2, l - 2]) {
      p.cell(x, 1, z, Block.StonePlanter)
      p.cell(x, 2, z, p.palette.growth)
    }
  }
  if (chimney) {
    const x = -w + 2, z = -l
    const height = roof === 'Satteldach' || roof === 'Walmdach' ? 6 : 4
    p.box(x, 0, z, x, height, z, Block.Brick)
    p.cell(x, height + 1, z, Block.GraniteAshlar)
  }
}
