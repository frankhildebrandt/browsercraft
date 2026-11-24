import type { ArmorFit } from './armor-fit'
import { plateShape } from './armor-fit'
import { shade } from './pixel-mesh'

/** Give the breastplate a raised keel and tapered waist, with lames below the breast. */
function cuirass(fit: ArmorFit) {
  fit.plate(plateShape.shield, [0, .10, 1.14, .95], [.32, .62, 1.01], fit.primary, .81)
  fit.plate(plateShape.shield, [0, .23, .97, .55], [.81, 1.01, 1.15], shade(fit.primary, 1.23), .76)
  fit.plate(plateShape.keel, [0, -.03, .28, .76], [.97, 1.14, 1.30], fit.primary, .72)
  fit.plate(plateShape.diamond, [0, .22, .15, .22], [1.29, 1.32, 1.39], fit.trim)
  for (const side of [-1, 1]) {
    fit.plate(plateShape.wing, [side * .285, .405, .30, .18], [.58, .77, .96], fit.trim)
    fit.rivet(side * .30, .25, 1.14)
    fit.inlay([side * .203, .218, .169, .22], 1.15)
  }
  fit.plate(plateShape.lame, [0, -.375, .76, .24], [.37, .60, .82], shade(fit.primary, .79))
  fit.plate(plateShape.lame, [0, -.49, .65, .16], [.33, .50, .69], shade(fit.primary, .64))
  fit.box(0, -.439, .818, .48, .023, .023, fit.trim)
}

function lamellarVest(fit: ArmorFit) {
  for (let row = 0; row < 4; row++) {
    const y = -.36 + row * .245
    const depth = .71 + row * .039
    for (const col of [-1, 0, 1]) {
      const x = col * (.284 + row * .01)
      fit.plate(plateShape.lame, [x, y, col === 0 ? .34 : .294, .30], [.43, depth - .1, depth],
        row === 1 && col === 0 ? fit.primary : shade(fit.primary, .82 + row * .10 + (1 - Math.abs(col)) * .12), .8)
      fit.rivet(x, y + .073, depth, .053)
      fit.inlay([x, y - .031, .151, .105], depth)
    }
  }
  for (const side of [-1, 1]) fit.box(side * .31, .425, .47, .095, .19, .25, fit.trim)
}

export function chestArmor(fit: ArmorFit) {
  fit.box(0, 0, 0, 1.018, .97, 1.07, shade(fit.primary, .43), false)
  if (fit.heavy) cuirass(fit)
  else lamellarVest(fit)
  fit.plate(plateShape.shield, [0, .103, .96, .79], [-.69, -.55, -.37], shade(fit.primary, .83))
}

export function waistArmor(fit: ArmorFit) {
  fit.box(0, 0, 0, 1.02, .68, 1.07, shade(fit.primary, .6), false)
  for (const side of [-1, 1]) {
    fit.plate(plateShape.lame, [side * .313, -.08, .308, .84], [.39, .59, .72], fit.primary)
    fit.rivet(side * .32, -.108, .72, .08)
  }
  const outline = fit.heavy ? plateShape.shield : plateShape.hex
  fit.plate(outline, [0, 0, .37, 1.03], [.44, .81, 1.00], fit.primary, .8)
  fit.plate(plateShape.diamond, [0, 0, .108, .64], [.98, 1.06, 1.15], fit.trim)
  fit.inlay([.102, 0, .069, .47], 1.00)
  fit.inlay([-.102, 0, .069, .47], 1.00)
}

export function backArmor(fit: ArmorFit) {
  fit.box(0, 0, 0, .98, .97, 1.04, shade(fit.primary, .53), false)
  if (fit.heavy) {
    fit.plate(plateShape.shield, [0, 0, .94, 1.11], [.41, .72, 1.03], fit.primary, .81)
    fit.plate(plateShape.keel, [0, 0, .23, .76], [1.01, 1.12, 1.23], fit.trim)
    fit.inlay([-.21, .053, .17, .34], 1.03)
    fit.inlay([.21, .053, .17, .34], 1.03)
  } else {
    for (let row = 0; row < 4; row++) {
      const y = -.35 + row * .233, depth = .67 + row * .072
      fit.plate(plateShape.lame, [0, y, .81 + row * .04, .29], [.48, depth - .092, depth], fit.primary, .82)
      fit.inlay([0, y -.031, .48, .138], depth)
      for (const side of [-1, 1]) fit.rivet(side * .316, y, depth, .078)
    }
  }
}
