import { plateShape } from './armor-fit'
import type { ArmorFit } from './armor-fit'
import { shade } from './pixel-mesh'

export function wristArmor(fit: ArmorFit) {
  fit.box(0, 0, 0, .99, .97, 1.04, shade(fit.primary, .51), false)
  if (fit.heavy) {
    fit.plate(plateShape.keel, [0, .13, 1.11, 1.37], [.34, .65, .95], fit.primary, .8)
    fit.plate(plateShape.diamond, [0, .19, .29, .94], [.90, .98, 1.13], fit.trim)
    fit.inlay([-.22, .19, .20, .43], .95)
    fit.inlay([.22, .19, .20, .43], .95)
  } else {
    for (const y of [-.24, .17]) {
      const z = .78 + y * .21
      fit.plate(plateShape.lame, [0, y, 1.08, .62], [.35, .52, z], fit.primary)
      fit.inlay([0, y, .44, .25], z)
      fit.rivet(-.31, y, z, .115)
    }
  }
}

export function handArmor(fit: ArmorFit) {
  fit.box(0, -.018, 0, .96, .92, 1.05, shade(fit.primary, .59), false)
  const z = fit.heavy ? .87 : .77
  fit.plate(fit.heavy ? plateShape.shield : plateShape.hex, [0, .035, 1.06, .99], [.35, .61, z], fit.primary, .81)
  fit.inlay([0, .16, .47, .27], z)
  for (const x of [-.29, -.096, .096, .29]) {
    fit.plate(plateShape.hex, [x, -.29, .182, .30], [.55, .71, z + .12], shade(fit.primary, 1.2))
    fit.rivet(x, -.29, z + .12, .073)
  }
}

export function legArmor(fit: ArmorFit) {
  fit.box(0, .088, 0, .985, .86, 1.03, shade(fit.primary, .57), false)
  if (fit.heavy) {
    fit.plate(plateShape.lame, [0, .22, .97, .59], [.38, .61, .81], fit.primary, .83)
    fit.plate(plateShape.keel, [0, -.287, 1.09, .49], [.42, .75, 1.05], shade(fit.primary, 1.21), .73)
    fit.plate(plateShape.diamond, [0, -.262, .32, .23], [1.04, 1.12, 1.22], fit.trim)
    fit.inlay([0, .23, .47, .29], .81)
  } else {
    for (let row = 0; row < 3; row++) {
      const y = -.30 + row * .281, depth = .72 + row * .042
      fit.plate(plateShape.lame, [0, y, 1.06 - row * .05, .38], [.36, .55, depth],
        row === 1 ? fit.primary : shade(fit.primary, .85 + row * .13))
      fit.inlay([0, y, .47, .157], depth)
      fit.rivet(.27, y, depth, .091)
    }
  }
}

export function footArmor(fit: ArmorFit) {
  fit.box(0, -.04, .03, .975, .98, 1.03, shade(fit.primary, .57), false)
  fit.plate(fit.heavy ? plateShape.keel : plateShape.lame, [0, .144, 1.025, .84], [.37, .61, .83], fit.primary, .80)
  fit.inlay([0, .21, .42, .35], .83)
  fit.plate(plateShape.hex, [0, -.43, 1.04, .33], [.63, .87, 1.02], shade(fit.primary, 1.18))
  fit.box(0, -.446, .997, .50, .055, .045, fit.trim)
}
