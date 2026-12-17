import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** A masonry shell around an excavated pit. Each roof course rests on the one below. */
export function iceVault(p: PrefabBuilder, { radius, rise }: { radius: number; rise: number }) {
  const shellHeight = (r: number) => 4 + Math.round(rise * (1 - (r / radius) ** .85))
  for (let z = -radius; z <= radius; z++) {
    const span = Math.floor(Math.sqrt(radius ** 2 - z ** 2))
    p.box(-span, -4, z, span, 0, z, B.SandstoneAshlar)
    p.box(-span, -3, z, span, -3, z, B.TravertineTile)
    p.box(-span, -2, z, span, 3, z, B.Air)
  }
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const distance = Math.hypot(x, z)
    if (distance > radius) continue
    const outer = Math.max(Math.hypot(Math.abs(x) + 1, z), Math.hypot(x, Math.abs(z) + 1))
    const edge = outer > radius
    const top = shellHeight(distance)
    const bottom = edge ? 4 : shellHeight(outer)
    if (edge) {
      p.post(x, -4, z, B.SandstoneAshlar)
      p.box(x, -3, z, x, 3, z, B.SandstoneAshlar)
      p.cell(x, 2, z, B.SandstoneCarving)
    }
    const rib = x === 0 || z === 0 || Math.abs(x) === Math.abs(z)
    p.box(x, bottom, z, x, top, z, rib ? B.OchreTile : B.Terracotta)
    if (edge || top === 4 + Math.round(rise * .48)) p.cell(x, top, z, B.OxidizedCopper)
  }
  for (let x = -3; x <= 3; x++) {
    const back = -Math.floor(Math.sqrt(radius ** 2 - x ** 2))
    const top = 5 - Math.abs(x)
    p.cell(x, 0, back, B.GreenCeramic)
    p.box(x, 1, back, x, top - 1, back, (x === 0 ? B.AmberAbbeyWindow : B.TealAbbeyWindow) + p.rotation % 2)
    p.cell(x, top, back, B.SandstoneCarving)
    p.cell(x, top + 1, back, B.Travertine)
  }
  p.place(moonFinial, [0, 4 + rise, 0], undefined)
}

/** A copper crescent cradles the luminous drop above the ice chamber. */
function moonFinial(p: PrefabBuilder) {
  p.box(-1, 0, -1, 1, 0, 1, B.SandstoneCarving)
  p.cell(0, 1, 0, B.BrassPanel)
  const courses = [[-1, 1], [-2, 2], [-3, -1], [-3, -2], [-3, -2], [-3, -1], [-2, 0], [0, 1]]
  for (const [row, [left, right]] of courses.entries()) {
    p.box(left, row + 2, 0, right, row + 2, 0, B.OxidizedCopper)
    if (row === 1 || row === 7) p.cell(right, row + 2, 0, B.BrassPanel)
  }
  p.cell(1, 4, 0, B.BrassPanel)
  p.cell(1, 5, 0, B.QuartzLantern)
}

/** Recess the pointed tiled doorway into the drum, leaving the central three lanes open. */
export function icePortal(p: PrefabBuilder, _: undefined) {
  for (let x = -4; x <= 4; x++) {
    const shoulder = Math.abs(x)
    const gap = [6, 5, 4, 2, 0][shoulder]
    if (gap > 0) p.box(x, 1, -3, x, gap, 0, B.Air)
    p.box(x, gap + 1, -1, x, 7, 0, B.SandstoneCarving)
    p.cell(x, gap + 1, 0, B.GreenCeramic)
    if (shoulder < 4) p.cell(x, 7, 0, B.Travertine)
    if (shoulder === 3) p.cell(x, 5, 0, B.StuccoRosette)
  }
  p.box(-4, 8, 0, 4, 8, 0, B.SandstoneAshlarHalf)
  for (const x of [-4, 4]) {
    p.box(x, 1, 1, x, 5, 1, B.SandstoneAshlar)
    p.cell(x, 6, 1, B.CopperLantern)
  }
}
