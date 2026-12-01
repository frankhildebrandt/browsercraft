import type { Gear } from '../../characters/wardrobe'
import { finishOf, softSwatches } from './fitted-wear'
import type { HeadwearFit } from './tailored-headwear'
import { pixelPattern } from './gear-pattern'
import { loft } from './loft'
import type { Ring } from './loft'
import { shade } from './pixel-mesh'

type DomeRow = readonly [y: number, rx: number, rz: number]

// Height, half width and half depth relative to the skull, from the rim to the crown.
const cap: readonly DomeRow[] = [[.70, .545, .62], [.76, .55, .625], [.86, .535, .6], [.95, .47, .53], [1.02, .35, .41], [1.07, .17, .2], [1.085, 0, 0]]
const crown: readonly DomeRow[] = [[.78, .47, .54], [.9, .47, .54], [1.05, .44, .5], [1.16, .38, .44], [1.2, .2, .24], [1.21, 0, 0]]
const furCap: readonly DomeRow[] = [[.6, .6, .66], [.66, .62, .69], [.8, .6, .67], [.95, .53, .6], [1.06, .4, .45], [1.13, .2, .22], [1.15, 0, 0]]

function dome(head: HeadwearFit, rows: readonly DomeRow[], hem = 1): Ring[] {
  const { width: w, height: h, depth: d } = head
  return rows.map(([y, rx, rz], index) => ({ y: h * y, radius: [w * rx, d * rz], center: [0, -d * .02], swatch: index < hem ? 4 : 1 }))
}

/**
 * Fit the soft base headwear to the skull: a linen cap, a brimmed leather hat, a fur cap or a woven reed wreath.
 * The forms follow the head's width and depth instead of sitting on top as a flat panel.
 */
export function wearSoftHeadwear(head: HeadwearFit, gear: Gear) {
  const { mesh, width: w, height: h, depth: d } = head
  const finish = finishOf(gear)
  const [dark, body, light, seam, trim] = softSwatches(gear)
  const swatches = [dark, body, light, seam, shade(body, .72)]
  const front = d * .58 + .004
  if (gear.piece === 1) {
    mesh.sculpt(loft(dome(head, cap, 2), 16), [0, 0, 0], [1, 1, 1], swatches, finish, true)
    pixelPattern(mesh, gear, [0, h * .82, front], w * .25, h * .1, 1, finish)
  } else if (gear.piece === 2) {
    const brim: Ring[] = [
      { y: h * .77, radius: [w * .9, d * .95], center: [0, -d * .03], swatch: 3 },
      { y: h * .79, radius: [w * .92, d * .97], center: [0, -d * .03], swatch: 1 },
      { y: h * .80, radius: [w * .88, d * .93], center: [0, -d * .03] },
    ]
    mesh.sculpt(loft(brim, 18), [0, 0, 0], [1, 1, 1], [dark, body, light, shade(body, .8)], finish, true)
    mesh.sculpt(loft(dome(head, crown, 0), 16), [0, 0, 0], [1, 1, 1], swatches, finish, true)
    mesh.sculpt(loft([{ y: h * .8, radius: [w * .49, d * .557] }, { y: h * .86, radius: [w * .49, d * .557] }], 16, 0, true),
      [0, 0, -d * .02], [1, 1, 1], [trim], 'cloth', true)
    pixelPattern(mesh, gear, [0, h * .833, d * .540], w * .46, h * .055, 1, 'cloth', false)
  } else if (gear.piece === 5) {
    mesh.sculpt(loft(dome(head, furCap, 2), 16), [0, 0, 0], [1, 1, 1], [dark, body, light, seam, trim], 'hair', true)
    pixelPattern(mesh, gear, [0, h * .74, d * .671], w * .37, h * .1, 1, 'leather')
  } else {
    const band: Ring[] = [
      { y: h * .78, radius: [w * .56, d * .63], swatch: 1 }, { y: h * .8, radius: [w * .58, d * .65], swatch: 2 },
      { y: h * .84, radius: [w * .58, d * .65], swatch: 1 }, { y: h * .86, radius: [w * .56, d * .63] },
    ]
    mesh.sculpt(loft(band, 16, 0, true), [0, 0, -d * .04], [1, 1, 1], swatches, finish, true)
    pixelPattern(mesh, gear, [0, h * .825, d * .616], w * .31, h * .063, 1, finish)
    for (let i = 0; i < 9; i++) {
      const angle = i / 9 * Math.PI * 2
      mesh.box(Math.cos(angle) * w * .58, h * (.85 + (i % 2) * .02), Math.sin(angle) * d * .65 - d * .04,
        .03, .05, .02, i % 2 ? trim : light, 'cloth')
    }
  }
}
