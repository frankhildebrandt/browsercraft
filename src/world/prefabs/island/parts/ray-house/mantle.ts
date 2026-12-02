import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Pattern a swept fin with a beaten copper leading edge and three diverging rays in its patina. */
function fin(p: PrefabBuilder, half: number, side: number, lifted: boolean) {
  for (let reach = 5; reach <= half; reach++) {
    const t = (reach - 5) / (half - 5)
    const middle = -1 + 1.6 * Math.sin(Math.PI * t) - (lifted ? 5 : 2) * t * t
    const width = 8.5 * (1 - t) ** .68
    const front = Math.round(middle + width), back = Math.round(middle - width)
    const camber = Math.sin(Math.PI * t)
    const spine = 6 - 3.2 * camber + (lifted ? 7 : .5) * t ** 2
    const ribs = [.20, .5, .76].map(f => Math.round(middle - width + 2 * width * (f - .17 * camber)))
    const thickness = lifted && t > .65 ? 2 : 1
    for (let z = back; z <= front; z++) {
      const chord = (z - back) / Math.max(1, front - back)
      const y = Math.round(spine + (1 - t) * (1.3 * Math.sin(Math.PI * chord) - 1))
      const x = side * reach
      const vein = ribs.includes(z)
      const edge = z === front || z === back
      const finish = z === front ? B.BrassPanel : vein || edge ? B.CopperPanel : B.RayCopper
      p.box(x, y - thickness, z, x, y, z, finish)
      if (vein && !edge) p.cell(x, y - 1, z, B.CedarLog)
      if (z === front) p.cell(x, y + 1, z, B.CopperPitch + (p.rotation + 2) % 4)
    }
  }
}

/** Close the glazed vault and carry its copper ridge aft into a tapered, upturned sting. */
function keel(p: PrefabBuilder) {
  for (let x = -5; x <= 5; x++) {
    for (let z = -10; z <= 6; z++) {
      const dome = Math.max(0, 1 - (x / 6) ** 2 - ((z + 2.5) / 9) ** 2)
      const h = 6 + Math.round(3 * dome)
      const seam = z === -9 || z === 2 || Math.abs(x) === 3 && z >= -6 && z <= -2
      const glass = Math.abs(x) + Math.abs(z + 4) <= 3 && x !== 0 && z !== -4
      p.cell(x, h, z, glass ? B.RoofSkylight : seam ? B.CopperPanel : B.RayCopper)
      if (!x) p.cell(x, h + 1, z, B.CopperRidge + (p.rotation + 1) % 4)
      if (z === -9 || z === 2) {
        if (h > 7) p.box(x, 7, z, x, h - 1, z, B.ClearBasaltWindow + p.rotation % 2)
        p.cell(x, h - 1, z, B.CedarLog)
      }
    }
  }
  let lastX = 0, lastY = 6
  for (let i = 0; i <= 12; i++) {
    const width = Math.max(0, 3 - Math.ceil(i / 2))
    const y = Math.round(6 - .8 * Math.sin(Math.PI * i / 12) + 2.5 * (i / 12) ** 2)
    const x = Math.round(2.2 * Math.sin(i / 4))
    p.box(Math.min(x - width, lastX), Math.min(y, lastY), -10 - i,
      Math.max(x + width, lastX), Math.max(y, lastY), -10 - i, B.CopperPanel)
    lastX = x
    lastY = y
    p.cell(x, y + 1, -10 - i, B.CopperRidge + (p.rotation + 1) % 4)
  }
}

/** Two rolled cephalic fins bracket the open bow, with amber eyes set into their brow. */
function brows(p: PrefabBuilder) {
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const z = i + 4
      const x = side * (3 + Math.round(1.7 * Math.sin(Math.PI * i / 6)))
      const y = 6 - Math.round(2 * Math.sin(Math.PI * i / 6))
      p.box(x, y, z, x + side, y + 1, z, B.CopperPanel)
      p.cell(x, y + 2, z, i === 1 ? B.SaltLantern : B.CopperPitch + (p.rotation + (side < 0 ? 3 : 1)) % 4)
      if (i === 6) p.cell(x, y + 2, z, B.BrassPanel)
    }
  }
}

/** Mount a split tide dial over the ridge. Its missing arc echoes Mira's open wreath at the landing. */
function tideDial(p: PrefabBuilder) {
  p.box(-2, 9, -3, 2, 9, -3, B.TarredTimber)
  for (const side of [-1, 1]) {
    p.box(side, 10, -3, 2 * side, 10, -3, B.CopperPanel)
    p.cell(2 * side, 11, -3, B.CopperPanel)
    p.box(3 * side, 11, -3, 3 * side, 13, -3, B.CopperPanel)
    p.cell(2 * side, 13, -3, B.BrassPanel)
    p.cell(2 * side, 14, -3, B.CopperPanel)
    p.cell(side, 14, -3, B.SaltLantern)
  }
  p.box(0, 10, -3, 0, 12, -3, B.CopperFence)
  p.cell(0, 13, -3, B.Sunlens)
}

export function mantaMantle(p: PrefabBuilder, half: number, lifted: boolean) {
  for (const side of [-1, 1]) fin(p, half, side, lifted)
  keel(p)
  brows(p)
  tideDial(p)
}
