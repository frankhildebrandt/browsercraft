import { headwearCatalog } from '../../characters/headwear-catalog'
import type { HeadwearKind } from '../../characters/headwear-catalog'
import type { Gear } from '../../characters/wardrobe'
import { ArmorFit, plateShape } from './armor-fit'
import { folkArmorStyles } from './folk-armor-styles'
import { strikePlates } from './folk-plate'
import type { ArmorStyle } from './folk-plate'
import type { HeadwearFit } from './tailored-headwear'
import { shade } from './pixel-mesh'
import { fitTailoredHeadwear } from './tailored-headwear'

function leatherCap(fit: ArmorFit, style: ArmorStyle) {
  fit.box(0, .00, -.14, 1.04, .37, .93, shade(fit.primary, .69))
  fit.plate(plateShape.disc, [0, .102, 1.16, .41], [-.48, .52, .62], fit.primary, .88)
  fit.plate(plateShape.lame, [0, -.048, 1.09, .11], [-.35, .52, .70], shade(fit.primary, 1.23), .92)
  fit.inlay([0, .132, .55, .18], .62)
  for (const side of [-1, 1]) {
    fit.plate(plateShape.disc, [side * .44, -.272, .27, .43], [-.09, .43, .58], fit.primary, .83)
    fit.plate(plateShape[style.insignia], [side * .44, -.313, .135, .16], [.40, .53, .64], fit.trim)
  }
}

function lamellarCap(fit: ArmorFit, style: ArmorStyle) {
  fit.box(0, -.083, -.18, 1.073, .55, .82, shade(fit.primary, .56))
  for (const [row, y] of [-.16, .007, .177].entries()) {
    const z = .65 + row * .025
    fit.plate(plateShape.lame, [0, y, 1.176 - row * .14, .234], [-.58 + row * .06, .47, z],
      row === 1 ? fit.primary : shade(fit.primary, .74 + row * .27), .88)
    fit.inlay([0, y, .48, .12], z)
  }
  for (const side of [-1, 1]) {
    fit.plate(plateShape.lame, [side * .45, -.35, .23, .43], [-.43, .38, .56], fit.primary, .87)
    fit.rivet(side * .35, -.05, .67, .083)
  }
  fit.plate(plateShape[style.insignia], [0, -.008, .20, .181], [.59, .68, .75], fit.trim)
}

function spangenHelm(fit: ArmorFit, style: ArmorStyle) {
  fit.box(0, -.048, -.14, 1.04, .47, .97, shade(fit.primary, .63))
  fit.plate(plateShape.hex, [0, .108, 1.12, .60], [-.57, .49, .74], fit.primary, .84)
  fit.inlay([-.20, .12, .27, .29], .74)
  fit.inlay([.20, .12, .27, .29], .74)
  fit.plate(plateShape.slab, [0, -.148, 1.12, .103], [-.48, .51, .79], fit.trim, .9)
  for (const side of [-1, 1]) {
    fit.plate(plateShape.slab, [side * .16, .145, .094, .58], [-.47, .60, .82], fit.trim)
    fit.plate(plateShape[style.cheeks], [side * .43, -.28, .246, .47], [-.41, .45, .65], fit.primary)
    fit.rivet(side * .38, -.155, .788, .085)
  }
  fit.plate(plateShape.keel, [0, -.248, .121, .265], [.62, .73, .89], shade(fit.primary, 1.27))
}

function crestHelm(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.disc, [0, .113, 1.19, .56], [-.62, .46, .69], fit.primary, .87)
  fit.inlay([0, .08, .49, .19], .69)
  fit.plate(plateShape.slab, [0, -.091, 1.145, .083], [-.55, .49, .73], fit.trim, .9)
  for (const [index, z] of [-.54, -.36, -.18, 0, .18, .36, .52].entries()) {
    const y = .49 + .075 * Math.sin(index * .55)
    fit.box(0, y, z, .145 + .009 * index, .36 + .028 * index, .185, index % 2 ? fit.trim : shade(fit.trim, .76))
  }
  const [shape, x, y, w, h, z, color] = style.crest
  strikePlates(fit, [[shape, x, y + .11, w, h, z + .057, color]])
}

const designs: Partial<Record<HeadwearKind, (fit: ArmorFit, style: ArmorStyle) => void>> = {
  leather: leatherCap, lamellar: lamellarCap, spangen: spangenHelm, crest: crestHelm,
}

/** Use the selected cut and its three dyes, with the folk's fittings fitted to the head. */
export function fitHeadwear(head: HeadwearFit, gear: Gear) {
  const item = headwearCatalog[gear.piece - 1]
  if (!item) return false
  if (fitTailoredHeadwear(head, gear, item.kind)) return true
  const design = designs[item.kind]
  if (!design) return false
  const { mesh, width, height, depth, anatomy } = head
  const style = folkArmorStyles[anatomy]
  const finish = item.material === 'Stoff' || item.material === 'Leder' ? 'matte' : style.finish
  const crown = anatomy === 'spore' ? 1.26 : .91
  const fit = new ArmorFit(mesh, gear, [0, height * crown, -.008], [width, height, depth], { finish })
  design(fit, style)
  return true
}
