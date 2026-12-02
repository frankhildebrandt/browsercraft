import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { landwardSteps } from '../signal-station/quarters'

function span(z: number) {
  return 8 - Math.max(0, Math.abs(z) - 3)
}

/** Fold the metal skin around a clipped plan and taper its high edge towards the trail. */
export function foldedShell(p: PrefabBuilder, twin: boolean) {
  for (let z = -6; z <= 6; z++) {
    const w = span(z)
    p.box(-w, 0, z, w, 0, z, B.LarchParquet)
    p.box(-w, 1, z, w, 19, z, B.Air)
    for (let x = -w; x <= w; x++) {
      const wall = Math.abs(x) === w || Math.abs(z) === 6
      const crest = twin && x > 0 ? 4 : -4
      const lift = (distance: number) => twin ? 17 - Math.floor(distance * .84) : 18 - Math.floor(distance * .53)
      const distance = Math.abs(x - crest)
      const roof = lift(distance) - Math.max(0, Math.floor((z + 1) / 3))
      const glazed = distance === 0 && z >= -3 && z <= 3
      p.post(x, -1, z, B.GraniteAshlar)
      if (wall) {
        p.box(x, 1, z, x, roof - 1, z, x > 4 || z < -4 ? B.TinPlate : B.IronCasement)
        p.cell(x, 1, z, B.SlateAshlar)
        if ((x - z) % 5 === 0) p.cell(x, 7, z, B.BirchWindow + (p.rotation + Number(Math.abs(z) !== 6)) % 2)
      }
      p.cell(x, roof, z, glazed ? B.RoofSkylight + p.rotation % 2 : B.TinPlate)
      if (!glazed && distance === 0) p.cell(x, roof + 1, z, B.SheetRidge + (p.rotation + 1) % 4)
      if (distance > 0 && lift(distance - 1) > lift(distance)) {
        p.cell(x, roof + 1, z, B.SheetPitch + (p.rotation + (x < crest ? 3 : 1)) % 4)
      }
    }
  }
  for (let z = 6; z >= -4; z--) {
    const w = span(z), sill = Math.max(2, Math.min(7, 6 - z))
    p.box(w, sill, z, w, sill + 1, z, B.IronWindow + (p.rotation + 1) % 2)
    p.cell(w, sill - 1, z, B.OxidizedCopper)
  }
  for (let x = -4; x <= 5; x++) {
    const sill = 6 + Math.max(0, Math.min(4, 5 - x))
    p.box(x, sill, -6, x, sill + 1, -6, B.IronWindow + p.rotation % 2)
  }
  for (let x = -5; x <= 5; x++) {
    const seam = 9 - Math.floor((x + 5) / 3)
    p.box(x, seam, 6, x, seam + 1, 6, B.ClearBasaltWindow + p.rotation % 2)
    p.cell(x, seam - 1, 6, B.CopperPanel)
    if (x % 3 === 0) p.cell(x, seam + 2, 6, B.TinPlate)
  }
  p.box(-4, 3, 6, 4, 4, 6, B.IronWindow + p.rotation % 2)
  p.box(-1, 1, 6, 1, 3, 6, B.Air)
  for (let z = 7; z <= 9; z++) {
    for (let x = -3; x <= 3; x++) p.post(x, 0, z, B.SlateAshlar)
    p.box(-2, 1, z, 2, 3, z, B.Air)
    p.box(-3, 4, z, 3, 4, z, B.CopperRoof + (p.rotation + 2) % 4)
    for (const x of [-3, 3]) p.cell(x, 1, z, B.RidgeHandrail)
  }
  for (const x of [-3, 3]) {
    p.box(x, 1, 9, x, 3, 9, B.LarchLog)
    p.cell(x, 3, 8, B.CopperLantern)
  }
  p.place(landwardSteps, [0, 0, 9], { run: 1 })
}
