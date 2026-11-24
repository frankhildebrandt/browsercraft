import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import type { MeshTemplate } from './pixel-mesh'
import { fitFacialRelief, portraitSkin } from './portrait-relief'

const karruk = {
  skull: 'karrukSkull', ear: 'karrukEar', tooth: 'karrukTusk', headHeight: 1, eyeX: .222, eyeY: .538,
  noseY: .462, nose: [.98, .84, .82], mouthY: .219, mouthWidth: 1.24,
  earY: .503, earSize: [.060, .248, .082], toothSize: [.083, .071, .052], toothOut: 0, toothDrop: .004,
} as const
const moor = {
  skull: 'moorSkull', ear: 'moorEar', tooth: 'moorTusk', headHeight: 1.059, eyeX: .232, eyeY: .568,
  noseY: .472, nose: [1.27, .93, 1.04], mouthY: .218, mouthWidth: 1.29,
  earY: .537, earSize: [.146, .306, .112], toothSize: [.106, .114, .068], toothOut: .034, toothDrop: .014,
} as const

export type TuskProfile = typeof karruk | typeof moor

export function tuskProfile(anatomy: HeadShape['anatomy']): TuskProfile | undefined {
  if (anatomy === 'tusk') return karruk
  if (anatomy === 'troll') return moor
}

/** Seat the tooth under the outside of the shaped lower lip, including a smile or skew. */
export function fitLowerCanines(head: HeadShape, profile: TuskProfile, lip: MeshTemplate,
  mouthWidth: number, mouthY: number, mouthHeight: number) {
  const scale = head.traits * (head.feminine ? .91 : 1)
  const [width, length, depth] = profile.toothSize
  for (const side of [-1, 1]) {
    const anchor = side * .375
    let lowerLip = 0
    for (let i = 0; i < lip.points.length; i += 3) {
      if (lip.points[i] === anchor) lowerLip = Math.min(lowerLip, lip.points[i + 1])
    }
    const x = anchor * mouthWidth + side * profile.toothOut * head.width
    const y = mouthY + lowerLip * mouthHeight - profile.toothDrop
    const root = head.surface.frontAt(x, y) - .010
    const seat = fitFacialRelief(folkMeshes.canineSeat, [width * .47, .051, .010], y + .018,
      (px, py) => head.surface.frontAt(x + px, py), -.0015)
    head.mesh.sculpt(seat, [x, 0, 0], [1, 1, 1], portraitSkin(head.skin), 'matte', true)
    head.mesh.sculpt(folkMeshes[profile.tooth], [x, y, root],
      [side * width * scale, length * scale, depth * scale], [0xb39b75, 0xd3b988, 0xead8b4], 'matte', true, true)
  }
}
