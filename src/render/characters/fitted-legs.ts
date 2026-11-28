import type { Gear } from '../../characters/wardrobe'
import { finishOf, softSwatches } from './fitted-wear'
import { loft } from './loft'
import type { Ring } from './loft'
import { shade } from './pixel-mesh'
import type { PixelColor, PixelMesh } from './pixel-mesh'

/** Long cuts cover the calf; the wrapped shorts (piece 6) end above the knee. */
export const coversCalf = (gear: Gear) => gear.piece === 1 || gear.piece === 2 || gear.piece === 5

type FootRow = readonly [y: number, rx: number, rz: number, cz: number]

// Sole to ankle in knee space, toes toward +z.
const shoe: readonly FootRow[] = [
  [-.436, .082, .138, .052], [-.425, .091, .152, .052], [-.408, .090, .149, .050], [-.38, .085, .131, .039],
  [-.35, .076, .100, .021], [-.32, .068, .076, .007], [-.29, .065, .068, 0],
]
const bareFoot: readonly FootRow[] = [
  [-.436, .07, .12, .05], [-.43, .078, .136, .05], [-.415, .08, .136, .046], [-.39, .074, .118, .036],
  [-.36, .066, .09, .02], [-.33, .06, .066, .006], [-.30, .058, .06, 0],
]

function footRings(rows: readonly FootRow[], size: number, swatches: (index: number) => number, top = .029): Ring[] {
  const rings: Ring[] = rows.map(([y, rx, rz, cz], index) => ({
    y, radius: [rx * size, rz * size], center: [0, cz * size], swatch: swatches(index),
  }))
  const [y, rx, rz] = rows[rows.length - 1]
  rings.push({ y: y + top, radius: [rx * size * .8, rz * size * .8] })
  return rings
}

/** A rounded bare foot instead of a skin box. */
export function wearBareFoot(foot: PixelMesh, size: number, skin: PixelColor) {
  foot.sculpt(loft(footRings(bareFoot, size, () => 0, .01), 12), [0, 0, 0], [1, 1, 1], [skin], 'skin', true)
}

/**
 * Fitted soft footwear: wrapped cloth shoes, tall fur-cuffed snow boots or bast sandals over the bare foot.
 * Leather (piece 2) keeps the modelled hiking boot. Boot shafts follow the shin, the shoe follows the foot.
 */
export function wearSoftShoe(calf: PixelMesh, foot: PixelMesh, gear: Gear, size: number, skin: PixelColor) {
  const [dark, body, light, seam, trim] = softSwatches(gear)
  const sole = 0x302c33
  if (gear.piece === 6) {
    wearBareFoot(foot, size, skin)
    foot.sculpt(loft(footRings(shoe.slice(0, 2), size, () => 0, .008), 12), [0, -.004, 0], [1.02, 1, 1.02], [shade(body, .7)], 'cloth', true)
    for (const [y, z] of [[-.405, .1], [-.37, .03], [-.33, -.01]] as const) {
      foot.sculpt(loft([{ y: y - .007, radius: [.083 * size, .02] }, { y: y + .007, radius: [.083 * size, .02] }], 8),
        [0, 0, z * size], [1, 1, 1], [body], 'cloth', true)
    }
    return
  }
  const swatch = (index: number) => index < 2 ? 0 : index % 2 ? 1 : 2
  foot.sculpt(loft(footRings(shoe, size, swatch), 12), [0, 0, 0], [1, 1, 1], [sole, body, shade(body, .9)], finishOf(gear), true)
  if (gear.piece === 5) {
    const shaft: Ring[] = [
      { y: -.31, radius: [.07 * size, .074 * size], swatch: 1 }, { y: -.2, radius: [.072 * size, .075 * size], swatch: 1 },
      { y: -.17, radius: [.084 * size, .088 * size], swatch: 2 }, { y: -.13, radius: [.09 * size, .094 * size], swatch: 2 },
      { y: -.115, radius: [.06 * size, .062 * size] },
    ]
    calf.sculpt(loft(shaft, 12), [0, 0, 0], [1, 1, 1], [dark, body, trim], 'hair', true)
  } else {
    // Cloth shoes are tied with a cord around the ankle and across the instep.
    for (const [y, z, rx, rz] of [[-.305, 0, .07, .073], [-.36, .03, .082, .09]] as const) {
      foot.sculpt(loft([{ y: y - .006, radius: [rx * size, rz * size] }, { y: y + .006, radius: [rx * size, rz * size] }], 10),
        [0, 0, z * size], [1, 1, 1], [seam], 'cloth', true)
    }
    foot.box(0, -.345, .095 * size, .03, .02, .012, light, 'cloth')
  }
}
