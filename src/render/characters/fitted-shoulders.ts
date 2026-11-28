import { dyes } from '../../characters/catalog'
import type { ShoulderKind } from '../../characters/shoulder-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { hemmedTube } from './fitted-wear'
import { pixelPattern } from './gear-pattern'
import { loft } from './loft'
import type { Ring } from './loft'
import { shade } from './pixel-mesh'
import type { Finish, PixelMesh } from './pixel-mesh'

const finishes: Partial<Record<ShoulderKind, Finish>> = {
  drape: 'cloth', mantle: 'cloth', brooch: 'cloth', padded: 'leather', fur: 'hair', reed: 'cloth', thorns: 'cloth',
}

export const isSoftShoulder = (kind: ShoulderKind) => kind in finishes

/** A cap of cloth, leather or fur over the shoulder ball, flaring toward the upper arm. */
function capRings([w, h, d]: Vec3, flare: number, drop: number, span: number): Ring[] {
  const rx = w * .4 * span, rz = d * .41 * span
  return [
    { y: -h * drop, radius: [rx * flare * .94, rz * flare * .94], swatch: 4 },
    { y: -h * drop + .012, radius: [rx * flare, rz * flare], swatch: 1 },
    { y: -h * .2, radius: [rx * 1.04, rz * 1.04], swatch: 2 },
    { y: h * .12, radius: [rx * 1.02, rz * 1.04], swatch: 1 },
    { y: h * .34, radius: [rx * .8, rz * .9], swatch: 1 },
    { y: h * .48, radius: [rx * .38, rz * .5], swatch: 1 },
    { y: h * .52, radius: [0, 0] },
  ]
}

/**
 * Fit the soft shoulder cuts as rounded caps instead of flat plates; each kind adds its own detail:
 * a hanging drape, a long mantle, a pinned brooch, a padded roll, a fur collar, reed bands or thorn spikes.
 */
export function wearSoftShoulder(mesh: PixelMesh, gear: Gear, kind: ShoulderKind, [x, y, z]: Vec3, dimensions: Vec3) {
  const finish = finishes[kind] ?? 'cloth'
  const primary = dyes[gear.primary][1], secondary = dyes[gear.secondary][1], trim = dyes[gear.trim][1]
  const swatches = [shade(primary, .62), primary, shade(primary, 1.12), secondary, kind === 'fur' ? trim : shade(primary, .74)]
  const [w, h, d] = dimensions
  // The mantle is a wide throw that bells over the upper arm; the brooch only pins a narrow cloth.
  const long = kind === 'mantle' ? 1.1 : kind === 'drape' ? .95 : .6
  const flare = kind === 'mantle' ? 1.75 : kind === 'fur' ? 1.22 : kind === 'drape' ? 1.14 : 1.06
  const span = kind === 'brooch' ? .82 : 1
  mesh.sculpt(loft(capRings(dimensions, flare, long, span), 14), [x, y, z], [1, 1, 1], swatches, finish, true)
  if (kind === 'padded') {
    for (const ring of [-.12, .06]) {
      mesh.sculpt(loft(hemmedTube(.022, [w * .45, d * .45], () => 1, 2, 0), 14), [x, y + h * ring, z], [1, 1, 1],
        [secondary, secondary, secondary, secondary, secondary], 'leather', true)
    }
  } else if (kind === 'fur') {
    mesh.sculpt(loft(hemmedTube(.05, [w * .52, d * .5], t => 1.05 - t * .2, 2, 0), 14), [x, y + h * .32, z], [1, 1, 1],
      [trim, trim, trim, trim, trim], 'hair', true)
  } else if (kind === 'brooch') {
    mesh.box(x, y + h * .18, z + d * .45, .045, .045, .018, trim, 'metal')
  } else if (kind === 'reed') {
    for (const ring of [-.3, -.12, .06]) {
      mesh.sculpt(loft(hemmedTube(.012, [w * .45, d * .45], () => 1, 2, 0), 14), [x, y + h * ring, z], [1, 1, 1],
        [secondary, secondary, secondary, secondary, secondary], 'cloth', true)
    }
  } else if (kind === 'thorns') {
    for (const [index, angle] of [-.9, -.3, .3, .9].entries()) {
      const spike: Ring[] = [{ y: 0, radius: [.018, .018] }, { y: .07 + index % 2 * .02, radius: [0, 0] }]
      mesh.sculpt(loft(spike, 6), [x + Math.sin(angle) * w * .3, y + h * .38, z + Math.cos(angle) * d * .25],
        [1, 1, 1], [shade(secondary, 1 + index * .08)], 'wood', true)
    }
  }
  pixelPattern(mesh, gear, [x, y - h * .12, z + d * .44 + .004], w * .22, h * .28, 1, finish, false)
}
