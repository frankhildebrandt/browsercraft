import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'

const builds = [
  [.83, .86, .83], [.9, .85, .94], [1, 1, 1], [1.12, .93, 1.05],
  [1.22, 1.15, 1.03], [1.11, 1.32, 1.16], [1.23, 1.23, 1.22], [.92, .91, .82],
] as const
const stature = [.91, .95, 1, 1.035, 1.075]

const silhouettes = [
  { shoulders: 1.18, chest: 1.09, waist: .91, hips: .96, chestDepth: 1.00, waistDepth: .91, arm: 1.12, leg: 1.00, neck: .45 },
  { shoulders: .93, chest: .99, waist: .76, hips: 1.10, chestDepth: 1.11, waistDepth: .78, arm: .91, leg: 1.06, neck: .35 },
] as const

/** Combine the editor's build and stature with the chosen silhouette and folk. */
export function characterBuild(f: Appearance['features']) {
  const origin = folk[f.folk]
  const [widthBuild, depthBuild, limbBuild] = builds[f.body]
  const shape = silhouettes[f.presentation]
  const width = .425 * widthBuild * origin.width
  const depth = .292 * depthBuild
  const limb = limbBuild * Math.sqrt(origin.width)
  return {
    shoulders: width * shape.shoulders,
    chest: width * shape.chest,
    waist: width * shape.waist,
    hips: width * shape.hips,
    chestDepth: depth * shape.chestDepth,
    waistDepth: depth * shape.waistDepth,
    arm: limb * shape.arm,
    leg: limb * shape.leg,
    neck: width * shape.neck,
    scale: origin.scale * stature[f.height],
  }
}

export type CharacterBuild = ReturnType<typeof characterBuild>
