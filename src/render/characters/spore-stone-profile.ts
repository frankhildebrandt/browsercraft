import { MathUtils } from 'three'
import { sculptedHairStyles } from '../../characters/catalog'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

export function stoneColors(skin: number) {
  const base = shade(skin, .87).lerp(shade(0x92725a, .78), .19)
  return [shade(base, .66), base,
    shade(base, 1.14).lerp(shade(0xb9956b, .91), .24),
    shade(base, 1.01).lerp(shade(0xbb784a, .89), .43), shade(base, .83)]
}

export function stoneSkull(traits: number, fitted: boolean, hairStyle: number): MeshTemplate {
  const points: number[] = [], triangles: number[] = [], tones: number[] = []
  for (const [index, form] of [folkMeshes.stoneSkull, folkMeshes.stonePlates, folkMeshes.stoneNape].entries()) {
    const offset = points.length / 3
    for (let i = 0; i < form.points.length; i += 3) {
      let [x, y, z] = form.points.slice(i, i + 3)
      if (index > 0) {
        const side = MathUtils.smoothstep(Math.abs(x), .28, .56)
        const crest = MathUtils.smoothstep(y, .56, .95)
        const crown = hairStyle !== 0 ? .31 : 0
        x *= 1 + (traits - 1) * .39 * side
        if (index === 1) {
          y *= 1 - .22 * crown * crest ** 2
          x *= 1 - .53 * crown * crest * side
          if (fitted) {
            const cheek = MathUtils.smoothstep(Math.abs(x), .25, .46)
            x *= 1 - .24 * cheek
            z *= 1 - .19 * cheek
            z -= .069 * MathUtils.smoothstep(z, .37, .54) * crest
          }
        } else if (fitted) {
          x *= .70
          y = .155 + .72 * y
          z *= .65
        }
      } else if (fitted) {
        x *= 1 - .08 * MathUtils.smoothstep(Math.abs(x), .30, .48)
      }
      points.push(x, y, z)
    }
    for (let i = 0; i < form.triangles.length; i += 4) {
      const [a, b, c, swatch] = form.triangles.slice(i, i + 4)
      triangles.push(a + offset, b + offset, c + offset, swatch)
    }
    for (const tone of form.tones ?? []) tones.push(tone)
  }
  return { points, triangles, tones }
}

export function sporeDetails(head: HeadShape) {
  const { mesh, width, height, depth, skin, hair, paint, feminine, hairStyle, tailoredCover, traits } = head
  const knot = hairStyle === sculptedHairStyles.twist
  const [span, rise] = [[.84, .76], [.92, .84], [1, .88], [.93, 1.04], [1.02, .92],
    [1.12, 1], [.91, .985], [1.06, .91], [.93, 1.06]][hairStyle]
  const cap = knot ? folkMeshes.sporeKnot : folkMeshes.sporeFan
  const spread = span * (feminine ? 1 : 1.06) * (.90 + .10 * traits)
  const points = cap.points.map((value, i) => {
    if (i % 3 === 0) {
      const x = value * spread
      return tailoredCover ? x * .72 : x
    }
    if (i % 3 === 1) {
      const y = .61 + (value - .61) * rise
      return tailoredCover ? .64 + (y - .64) * (knot ? .36 : .43) : y
    }
    return tailoredCover ? value * (value < 0 ? .60 : .72) : value
  })
  const pores = shade(hair, .82).lerp(shade(skin, .90), .32)
  const edge = shade(hair, 1.16).lerp(shade(0xe6ba98, .89), .24)
  const gills = shade(hair, 1.14).lerp(shade(paint, .91), .16).lerp(shade(0xe9c49e, .88), .72)
  const crown = shade(hair, 1.07).lerp(shade(paint, 1.08), .12)
  mesh.sculpt({ ...cap, points }, [0, 0, 0], [width, height, depth],
    [pores, crown, edge, gills], 'matte', true, true)
  shapedEars(head)
}

export function shapedEars(head: HeadShape) {
  const { mesh, width, height, depth, skin, traits, anatomy, coverEars } = head
  if (coverEars) return
  const spores = anatomy === 'spore'
  const color = spores ? shade(skin, 1.03) : shade(skin, .91)
  const palette = [shade(color, .86), color, shade(color, 1.12), shade(color, .80), shade(color, .58)]
  for (const side of [-1, 1]) {
    mesh.sculpt(spores ? folkMeshes.sporeEar : folkMeshes.basaltEar,
      [side * width * (spores ? .407 : .46), height * (spores ? .488 : .455), depth * (spores ? .039 : -.020)],
      [side * width * (spores ? .327 : .225) * traits, height * (spores ? .331 : .318), depth * (spores ? .35 : .284)],
      palette, 'matte', true, true)
  }
}
