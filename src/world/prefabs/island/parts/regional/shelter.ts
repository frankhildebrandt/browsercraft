import type { RegionalShape } from './design'
import { regionalRoof, roofHeight, type Cover, type Roof } from './roof'
import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { furnish } from './room'
import { approach, type RegionalMaterials } from './fittings'

type Feature = 'Backofen' | 'Laube' | 'Stufengiebel' | 'Ladebalken' | 'Fensterbank' | 'Lichtband'

/** Give each house a local trade or a weather-facing front as well as a roof profile. */
export function refuge(form: Roof, feature: Feature): RegionalShape {
  return (p, materials) => {
    const { width, length, height, palette } = p
    const pitch = p.appearance('Dachneigung', ['Hoch', 'Mittel', 'Flach'])
    const roof = {
      form, width, length: length + 1, eaves: height, tile: materials.roof ?? materials.accent,
      rise: pitch === 'Hoch' ? 1 : pitch === 'Mittel' ? .75 : .5,
    }
    const porch = feature === 'Laube' ? 1 : 0
    p.describe('Dachform', form)
    p.describe('Hausdetail', feature)
    shell(p, materials, roof, porch)
    furnish(p, materials.furnishing)
    const top = (x: number, z: number) => roofHeight(roof, x, z - porch)
    const front = length + 1
    const x = 1 - width

    if (feature !== 'Lichtband' && feature !== 'Ladebalken') p.lantern(-1, height - 1, front)
    if (feature === 'Backofen') {
      const flue = top(-1, -length) + 3
      p.box(-2, 1, -length, -1, 3, 1 - length, palette.stone)
      p.cell(-1, 1, 1 - length, Block.Furnace)
      p.box(-1, 3, -length, -1, flue, -length, materials.accent)
      p.box(-2, flue, -length, 0, flue, -length, palette.stone)
      p.cell(-2, 1, 2 - length, Block.SplitFirewood)
    }
    if (feature === 'Laube') {
      p.box(-width, 0, front, width, 0, front, palette.wood)
      for (const side of [-1, 1]) {
        p.box(side * width, 1, front, side * width, top(side * width, front) - 1, front, palette.beam)
        p.box(side * width, 1, front + 1, side * 2, 1, front + 1, Block.LarchFence)
        p.box(side * width, 0, front + 1, side * 2, 0, front + 1, palette.beam)
        p.cell(side * 2, 1, front, Block.WoodenSeat)
      }
    }
    if (feature === 'Ladebalken') {
      p.box(-2, 1, front, -2, height + 1, front, palette.beam)
      p.box(-2, height + 1, front, -1, height + 1, front, palette.beam)
      p.box(-1, 2, front, -1, height, front, Block.HempBridgeHanger)
      p.cell(-1, 1, front, Block.FreightCrate)
      p.cell(-2, 2, length, Block.OakWindow + p.rotation % 2)
    }
    if (feature === 'Stufengiebel') for (let u = -width; u <= width; u++) {
      const y = top(u, length)
      p.box(u, y, length, u, y + 1 + Number(u % 2 === 0), length, materials.accent)
    }
    if (feature === 'Fensterbank') {
      p.box(x, 2, length, -1, 2, length, Block.BirchWindow + p.rotation % 2)
      p.box(x, 1, front, -1, 1, front, palette.wood)
      for (let u = x; u < 0; u += 2) p.cell(u, 2, front, Block.ClayPlanter)
    }
    if (feature === 'Lichtband') {
      p.box(x, 2, length, -1, 3, length, Block.ClearBasaltWindow + p.rotation % 2)
      p.box(2, 2, length, -x, 3, length, Block.ClearBasaltWindow + p.rotation % 2)
      for (let z = -length; z <= length; z++) {
        const y = top(0, z)
        p.box(-1, y + 1, z, 1, y + 1, z, Block.ClearBasaltWindow + (p.rotation + 1) % 2)
        p.cell(0, y + 2, z, roof.tile)
      }
    }
    approach(p, front)
  }
}

function shell(p: IslandPrefab, { accent }: RegionalMaterials, roof: Cover, porch: number) {
  const { width: w, length: l, height: h, palette: { stone, wood, beam } } = p
  const footings = [-w, 0, w]
  for (const x of footings) for (const z of [-l, 0, l]) {
    p.post(x, -1, z, stone)
    if (x && z) {
      p.post(x - Math.sign(x), -2, z, stone)
      p.post(x, -2, z - Math.sign(z), stone)
      p.cell(x, -1, z, accent)
    }
  }
  p.box(-w, -1, -l, w, -1, -l, beam)
  p.box(-w, -1, l, w, -1, l, beam)
  p.box(-w, 0, -l, w, 0, l, wood)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, roofHeight(roof, x, 0) - 1, l, stone)
    const window = Block.OakWindow + (p.rotation + 1) % 2
    p.box(x, 2, -1, x, 3, 0, window)
    p.box(x, 1, -l, x, h - 1, -l, beam)
    p.box(x, 1, l, x, h - 1, l, beam)
    if (porch) p.post(x, -1, l + 1, beam)
  }
  for (const z of [-l, l]) {
    p.box(-w + 1, 1, z, w - 1, h - 1, z, wood)
    for (let x = -w; x <= w; x++) {
      p.box(x, h, z, x, roofHeight(roof, x, z - porch), z, wood)
    }
    p.box(-w, h - 1, z, w, h - 1, z, accent)
  }
  const shutters = p.design.site === 'mountain' ? Block.AlpineShutterWindow : Block.OakWindow
  for (const x of [-2, 2]) {
    p.cell(x, 2, l, shutters + p.rotation % 2)
    p.cell(x, 2, -l, shutters + p.rotation % 2)
    if (w >= 4) p.cell(x, 1, l + 1, Block.OakHalf)
  }
  if (roofHeight(roof, 0, l - porch) > h + 1) p.cell(0, h, l, Block.BirchWindow + p.rotation % 2)
  p.box(-1, 1, l, -1, 3, l, beam)
  p.box(0, 4, l, 1, 4, l, accent)
  p.box(0, 1, l, 1, 3, l, Block.Air)
  p.place(regionalRoof, [0, 0, porch], roof)
}
