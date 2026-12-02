import { facadeTileAt, plasterSealAt, plasterStations } from '../../../../../blocks/families/plaster-stencils'
import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { paintedHouse } from './facade'
import { parlor, threshingBarn } from './rooms'

/** Set the work rooms and their connected frieze on a terrace close to the approaching trail. */
export function starHouse(p: PrefabBuilder, { oriel, state }: { oriel: boolean; state: number }) {
  const end = oriel ? -12 : -16, barnWidth = oriel ? 9 : 6
  p.box(-9, 1, -4, 9, 8, 10, B.Air)
  p.box(-barnWidth, 1, end, barnWidth, 8, -5, B.Air)
  for (let x = -9; x <= 9; x++) for (let z = end; z <= 10; z++) {
    const width = z < -4 ? barnWidth : 9
    if (Math.abs(x) > width) continue
    if (Math.abs(x) === width || z === end || z === 10) p.post(x, -1, z, B.GraniteAshlar)
    p.cell(x, 0, z, z < 7 ? B.LimestoneAshlar : B.GardenPaving)
  }
  paintedHouse(p, oriel)
  threshingBarn(p, oriel)
  parlor(p)
  for (const [i, station] of plasterStations.entries()) {
    const [x, y, z] = station.at, inverted = (state >> i) & 1
    p.cell(x, y - 1, z, B.WoodPaneling)
    p.cell(x, y, z, station.base + p.rotation + inverted * 4)
    p.cell(x, y - 1, z - 1, B.WoodPaneling)
    p.cell(x, y, z - 1, station.tile)
    p.cell(...facadeTileAt(i), station.tile + inverted)
  }
  p.cell(...plasterSealAt, B.PlasterSeal + p.rotation)
  p.treasure(-5, 1, 6, [{ id: B.BronzeMedallion, count: 1 }, { id: Item.SilverIngot, count: 1 }])
  if (p.ground(2, 11) === 0) p.access(2, 11)
}
