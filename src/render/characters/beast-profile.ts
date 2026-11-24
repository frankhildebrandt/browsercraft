import { MathUtils } from 'three'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'
import { faceDecal, fitFacialRelief } from './portrait-relief'

const fennec = { lynx: false, skull: 'fennecSkull', ear: 'fennecEar', ruff: 'fennecRuff',
  eyeX: .220, eyeY: .525, eyeSpan: 1.06, eyeHeight: 1.05, mouthY: .154,
  mouthWidth: 1.12, noseY: .273, noseWidth: .201, noseDepth: .077 } as const
const lynx = { lynx: true, skull: 'lynxSkull', ear: 'lynxEar', ruff: 'lynxRuff',
  eyeX: .225, eyeY: .553, eyeSpan: .93, eyeHeight: .92, mouthY: .178,
  mouthWidth: 1.25, noseY: .307, noseWidth: .215, noseDepth: .061 } as const

export type BeastProfile = typeof fennec | typeof lynx

export function beastProfile(anatomy: HeadShape['anatomy']): BeastProfile | undefined {
  if (anatomy === 'kobold') return fennec
  if (anatomy === 'lynx') return lynx
}

const noses = [[.87, .92, -.004], [.99, 1, 0], [1.14, 1.02, -.002],
  [1.00, .86, .026], [1.02, 1.12, -.017]] as const

export function beastSkull(profile: BeastProfile, shape: number, nose: number): MeshTemplate {
  const { points, triangles } = folkMeshes[profile.skull]
  const projection = .43 * (noses[nose][1] - 1) + [0, -.015, .040, -.011, -.017, .026][shape]
  return { points: points.map((value, i) => i % 3 === 2
    ? value + projection * MathUtils.smoothstep(value, .28, .63)
      * Math.sin(Math.PI * MathUtils.smoothstep(points[i - 1], .02, .55))
    : value), triangles }
}

export function beastFur(skin: number, profile: BeastProfile) {
  const pale = shade(skin, 1.12).lerp(shade(0xd9bd99, .94), profile.lynx ? .65 : .48)
  return [shade(skin, .84), shade(skin, 1.03), shade(skin, 1.11).lerp(shade(0xc29363, 1), .20),
    pale, shade(skin, .72).lerp(shade(0x62514a, .69), .24), shade(skin, .43)]
}

export function beastDetails(head: HeadShape, nose: number) {
  const { beast, mesh, skin, hair, width, height, depth, surface, traits, tailoredCover, coverEars } = head
  if (!beast) return
  const cat = beast.lynx
  const [noseSpan, noseDepth, noseLift] = noses[nose]
  const noseY = height * (beast.noseY + noseLift)
  const leather = shade(cat ? 0x554136 : 0x4a3429, .90).lerp(shade(skin, .43), .20)
  const noseMesh = fitFacialRelief(folkMeshes.beastNose,
    [width * beast.noseWidth * noseSpan, height * (cat ? .104 : .110), depth * beast.noseDepth * noseDepth],
    noseY, surface.frontAt, -.0006)
  mesh.sculpt(noseMesh, [0, 0, 0], [1, 1, 1], [shade(leather, .38), leather, shade(leather, 1.32)], 'matte', true, true)
  const fur = beastFur(skin, beast)
  const inner = shade(skin, .82).lerp(shade(cat ? 0xa97b65 : 0xa77460, .88), .59)
  const ear = [fur[0], fur[1], fur[3], inner, shade(inner, .62),
    shade(0x372727, .85).lerp(shade(hair, .72), .22)]
  const underVisor = tailoredCover && coverEars
  const ruff = [fur[0], shade(fur[1], 1.05), cat ? shade(fur[3], 1.02) : fur[2],
    cat ? shade(fur[3], .93) : shade(fur[3], .82)]
  const coat = tailoredCover ? undefined : fittedRuff(head, folkMeshes[beast.ruff])
  if (cat) {
    const philtrum = height * (beast.mouthY + .016)
    const tip = noseY - height * .039
    faceDecal(head, 0, (tip + philtrum) * .5, width * .011, tip - philtrum, shade(skin, .49), .001)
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
    if (coat) mesh.sculpt(coat, [0, 0, 0], [side, 1, 1], ruff, 'matte', true, true)
    if (cat) for (const [px, py] of [[.145, .264], [.185, .241], [.219, .265]]) {
      faceDecal(head, side * width * px, height * py, width * .014, height * .011, shade(skin, .43), .001)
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
  return { points, triangles: source.triangles }
}

function fittedRuff({ width, height, depth, surface, traits }: HeadShape, source: MeshTemplate): MeshTemplate {
  const points = []
  for (let i = 0; i < source.points.length; i += 3) {
    const [u, v, z] = source.points.slice(i, i + 3)
    const x = u * width * (.82 + .18 * traits)
    const y = v * height
    // Bury the leading edge in the sculpt, keeping the swept tips free of the jaw.
    const front = surface.frontAt(x, y, Infinity)
    const ease = 1 - MathUtils.smoothstep(u, .285, .493)
    const protrusion = Number.isFinite(front) ? Math.max(0, z * depth - front + .007) * ease : 0
    points.push(x, y, z * depth - protrusion)
  }
  return { points, triangles: source.triangles }
}

export function fitFennecFringe(head: HeadShape) {
  const { mesh, hair, width, height, depth } = head
  mesh.sculpt(folkMeshes.fennecFringe, [0, 0, 0], [width, height, depth],
    [shade(hair, .69), shade(hair, 1.03), shade(hair, 1.28), shade(hair, .85)], 'matte', true, true)
}
