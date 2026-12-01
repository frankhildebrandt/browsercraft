import type { Gear } from '../../characters/wardrobe'
import { ArmorFit, plateShape } from './armor-fit'
import { headwearMeshes } from './headwear-mesh-data'
import { shade } from './pixel-mesh'
import type { HeadwearFit } from './tailored-headwear'

/** Rivet a raised longitudinal comb onto the existing contoured helmet crown. */
export function crestedHelmet(head: HeadwearFit, gear: Gear) {
  const { mesh, width, height, depth } = head
  const fit = new ArmorFit(mesh, gear, [0, 0, 0], [width, height, depth], { finish: 'metal' })
  const palette = [shade(fit.primary, .61), fit.primary, shade(fit.primary, 1.16), fit.secondary, fit.trim]
  fit.sculpt(headwearMeshes.crown, palette, true)
  const points: number[] = [], triangles: number[] = []
  const rows = [
    [-.54, .83, .035], [-.43, .97, .113], [-.28, 1.08, .16], [-.11, 1.14, .176],
    [.09, 1.14, .17], [.26, 1.09, .135], [.41, .99, .096], [.53, .84, .025],
  ]
  for (const [row, [z, y, rise]] of rows.entries()) {
    points.push(-.067, y - .017, z, -.042, y + rise * .85, z, 0, y + rise, z,
      .042, y + rise * .85, z, .067, y - .017, z)
    if (!row) continue
    for (let k = 0; k < 4; k++) {
      const a = (row - 1) * 5 + k, b = a + 5, tint = k === 1 || k === 2 ? 2 : 1
      triangles.push(a, b, a + 1, tint, a + 1, b, b + 1, tint)
    }
  }
  const last = (rows.length - 1) * 5
  for (let k = 1; k < 4; k++) triangles.push(0, k, k + 1, 1, last, last + k + 1, last + k, 1)
  fit.sculpt({ points, triangles }, [fit.primary, shade(fit.trim, .75), fit.trim])
  fit.plate(plateShape.shield, [0, .770, .245, .165], [.535, .569, .605], fit.primary)
  fit.inlay([0, .773, .176, .102], .605)
}
