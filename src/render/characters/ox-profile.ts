import type { Vec3 } from '../../world/grid'
import { folkMeshes } from './folk-mesh-data'
import type { MeshTemplate } from './pixel-mesh'
import { faceSurface } from './portrait-surface'

const cattle = { broad: false, eyeX: .342, eyeY: .651, mouthY: .118, padWidth: .73 } as const
const buffalo = { broad: true, eyeX: .331, eyeY: .639, mouthY: .126, padWidth: .80 } as const
const profiles = [cattle, buffalo, cattle, buffalo, cattle, buffalo] as const
const noses = [[.92, .92, 0], [.98, 1, .006], [1.05, 1.02, 0], [.97, .93, .018], [1, 1.08, -.01]] as const

export type OxProfile = typeof profiles[number]
export const oxProfile = (head: number) => profiles[head]

/** Keep the forehead and cheeks fixed while the existing nose choice shapes the pad. */
export function fittedOxHead([width, height, depth]: Vec3, profile: OxProfile, nose: number, traits: number) {
  const source = profile.broad ? folkMeshes.oxBroad : folkMeshes.oxLong
  const [span, projection, lift] = noses[nose]
  const points = []
  let front = 0
  for (let i = 0; i < source.points.length; i += 3) {
    const [x, y, z] = source.points.slice(i, i + 3)
    const pad = Math.exp(-(((y - .235) / .197) ** 2)) * Math.max(0, Math.min(1, z / .6))
    const fittedDepth = z * depth * (1 + (projection * (.88 + traits * .12) - 1) * pad)
    points.push(x * width * (1 + (span - 1) * pad), height * (y + lift * pad), fittedDepth)
    front = Math.max(front, fittedDepth)
  }
  const template: MeshTemplate = { points, triangles: source.triangles }
  const surface = faceSurface(template, depth * .18)
  return { template, surface, muzzle: { front, surface,
    y: height * (profile.mouthY + lift * .7), width: width * profile.padWidth * span } }
}
