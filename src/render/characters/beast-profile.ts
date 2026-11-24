import { MathUtils } from 'three'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'
import { faceDecal, fitFacialRelief } from './portrait-relief'

const fennec = { lynx: false, skull: 'fennecSkull', ear: 'fennecEar',
  eyeX: .220, eyeY: .525, eyeSpan: 1.06, eyeHeight: 1.05, mouthY: .154,
  mouthWidth: 1.12, noseY: .273, noseWidth: .201, noseDepth: .077 } as const
const lynx = { lynx: true, skull: 'lynxSkull', ear: 'lynxEar',
  eyeX: .225, eyeY: .553, eyeSpan: 1.22, eyeHeight: 1.54, mouthY: .172,
  mouthWidth: 1.16, noseY: .315, noseWidth: .194, noseDepth: .060 } as const

export type BeastProfile = typeof fennec | typeof lynx

export function beastProfile(anatomy: HeadShape['anatomy']): BeastProfile | undefined {
  if (anatomy === 'kobold') return fennec
  if (anatomy === 'lynx') return lynx
}

const pores = [[-.46, -.18], [-.30, -.42], [.14, -.47], [.47, -.16], [.36, .34], [-.12, .48]] as const
const noses = [[.87, .92, -.004], [.99, 1, 0], [1.14, 1.02, -.002],
  [1.00, .86, .026], [1.02, 1.12, -.017]] as const

export function beastSkull(profile: BeastProfile, shape: number, nose: number, traits: number, covered: boolean): MeshTemplate {
  const source = folkMeshes[profile.skull]
  const tuck = profile.lynx ? -.36 : -.25
  const projection = .43 * (noses[nose][1] - 1) + [0, -.015, .040, -.011, -.017, .026][shape]
  return {
    ...source,
    points: source.points.map((value, i, points) => {
      const axis = i % 3
      if (axis === 0) {
        const cheek = MathUtils.smoothstep(Math.abs(value), .347, .55) *
          (1 - MathUtils.smoothstep(points[i + 1], .374, .582))
        return value * (1 + (covered ? tuck : (traits - 1) * .16) * cheek)
      }
      if (axis === 1) {
        if (!profile.lynx || !covered) return value
        // Tuck the long side fur up inside the neck opening of cloth and plate.
        const sideFur = MathUtils.smoothstep(Math.abs(points[i - 1]), .19, .41)
          * (1 - MathUtils.smoothstep(points[i + 1], -.095, .18))
        return value + .205 * sideFur * (1 - MathUtils.smoothstep(value, .08, .32))
      }
      return value + projection * MathUtils.smoothstep(value, .28, .63)
        * Math.sin(Math.PI * MathUtils.smoothstep(points[i - 1], .02, .55))
    }),
  }
}

export function beastFur(skin: number, profile: BeastProfile) {
  const pale = shade(skin, 1.12).lerp(shade(0xd9bd99, .94), profile.lynx ? .65 : .48)
  return [shade(skin, .83), shade(skin, 1.03), shade(skin, 1.11).lerp(shade(0xc29363, 1), .20),
    pale, shade(skin, .61).lerp(shade(0x62514a, .69), .30), shade(skin, .38),
    shade(skin, 1.09).lerp(pale, .55), shade(pale, 1.08).lerp(shade(0xe8d4b7, 1), .60)]
}

export function beastDetails(head: HeadShape, nose: number) {
  const { beast, mesh, skin, hair, width, height, depth, surface, traits, tailoredCover, coverEars } = head
  if (!beast) return
  const cat = beast.lynx
  const [noseSpan, noseDepth, noseLift] = noses[nose]
  const noseY = height * (beast.noseY + noseLift)
  const leather = shade(cat ? 0x554136 : 0x4a3429, .90).lerp(shade(skin, .43), .20)
  const noseMesh = fitFacialRelief(folkMeshes.beastNose,
    [width * beast.noseWidth * noseSpan, height * (cat ? .151 : .110), depth * beast.noseDepth * noseDepth],
    noseY, surface.frontAt, -.0006)
  mesh.sculpt(noseMesh, [0, 0, 0], [1, 1, 1], [shade(leather, .38), leather, shade(leather, 1.32)], 'matte', true, true)
  const fur = beastFur(skin, beast)
  const inner = shade(skin, .82).lerp(shade(cat ? 0xa97b65 : 0xa77460, .88), .59)
  const ear = [fur[0], fur[1], fur[3], inner, shade(inner, .52),
    shade(0x372727, .85).lerp(shade(hair, .72), .22),
    shade(inner, 1.01).lerp(fur[3], .68), shade(inner, .76)]
  const underVisor = tailoredCover && coverEars
  if (cat) {
    const philtrum = height * (beast.mouthY + .016)
    const tip = noseY - height * .056
    faceDecal(head, 0, (tip + philtrum) * .5, width * .008, tip - philtrum, shade(skin, .53), .001)
  }
  for (const side of [-1, 1]) {
    // Cloth slots sit at the temples; plate slots are higher under the crown.
    const rootX = cat ? .338 : underVisor ? .318 : tailoredCover ? .412 : .382
    const rootY = cat ? .793 : underVisor ? .805 : tailoredCover ? .524 : .567
    const span = (cat ? .372 : .546) * width * (.65 + traits * .35)
    const rise = (cat ? .621 : underVisor ? .753 : .977) * height * (.27 + .73 * traits)
    const pinna = fittedPinna(folkMeshes[beast.ear], span, rise, depth * (cat ? .24 : .30),
      underVisor ? .43 : cat ? .52 : .66)
    mesh.sculpt(pinna, [side * width * rootX, height * rootY, depth * (cat ? -.078 : -.013)],
      [side, 1, 1], ear, 'matte', true, true)
    if (cat) for (const [px, py] of [[.084, .244], [.127, .264], [.162, .279], [.135, .221], [.184, .237], [.212, .257]]) {
      faceDecal(head, side * width * px, height * py, width * .013, height * .010, shade(skin, .45), .001, pores)
    }
  }
}

function fittedPinna(source: MeshTemplate, span: number, rise: number, cup: number, turn: number): MeshTemplate {
  const points = []
  const sin = Math.sin(turn), cos = Math.cos(turn)
  for (let i = 0; i < source.points.length; i += 3) {
    const x = source.points[i] * span, z = source.points[i + 2] * cup
    points.push(cos * x + sin * z, source.points[i + 1] * rise, cos * z - sin * x)
  }
  return { ...source, points }
}

export function fitFennecFringe(head: HeadShape) {
  const { mesh, hair, width, height, depth } = head
  mesh.sculpt(folkMeshes.fennecFringe, [0, 0, 0], [width, height, depth],
    [shade(hair, .69), shade(hair, 1.03), shade(hair, 1.28), shade(hair, .85)], 'matte', true, true)
}
