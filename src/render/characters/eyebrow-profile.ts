import type { HeadShape } from './folk-shapes'
import type { PixelColor } from './pixel-mesh'
import { faceDecal } from './portrait-relief'
import type { FacePoint } from 'slop3.js/geometry/drape'

// Each cross-section runs from the inner brow to the tip and preserves its taper.
const profiles = [
  [[-.50, -.06, .05], [-.35, .01, .25], [-.02, .04, .24], [.31, .015, .16], [.50, -.10, .025]],
  [[-.50, -.23, .04], [-.34, .03, .18], [-.08, .26, .22], [.14, .30, .20], [.35, .16, .13], [.50, -.16, .025]],
  [[-.50, -.30, .055], [-.33, -.17, .22], [.14, .34, .27], [.25, .31, .20], [.50, -.15, .025]],
  [[-.53, -.13, .11], [-.39, -.03, .41], [-.21, .06, .46], [-.045, .10, .41], [.12, .13, .49], [.32, .07, .39], [.53, -.15, .065]],
  [[-.51, -.12, .022], [-.32, .02, .105], [-.02, .17, .125], [.23, .16, .10], [.50, -.14, .017]],
] as const

/** Drape a mirrored, tapered eyebrow over the matching front planes of the forehead. */
export function eyebrowProfile(head: HeadShape, profile: number, side: number, x: number, y: number,
  width: number, color: PixelColor, lift: number, slant = 0, heightScale = 1) {
  const samples = profiles[profile - 1]
  const height = head.height * (head.feminine ? .068 : .081) * heightScale
  for (let i = 1; i < samples.length; i++) {
    const [innerX, innerBase, innerThickness] = samples[i - 1]
    const [outerX, outerBase, outerThickness] = samples[i]
    const innerY = innerBase + innerX * slant, outerY = outerBase + outerX * slant
    const outline: FacePoint[] = [[side * innerX, innerY - innerThickness], [side * outerX, outerY - outerThickness],
      [side * outerX, outerY + outerThickness], [side * innerX, innerY + innerThickness]]
    if (side < 0) outline.reverse()
    faceDecal(head, x, y, width, height, color, lift, outline)
  }
}
