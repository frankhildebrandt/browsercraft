import { Box3, Vector3 } from 'three'
import type { BufferGeometry, Mesh } from 'three'
import type { Appearance } from '../../characters/appearance'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { dyes, folk } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import { gearMaterial, gearMirror, pairedSlot } from '../../characters/wardrobe'
import type { Gear } from '../../characters/wardrobe'
import { gearPart } from './gear-mesh'
import { pixelPattern } from './gear-pattern'
import { isSoftPiece } from './fitted-wear'
import type { Vec3 } from '../../world/grid'
import { ArmorFit } from './armor-fit'
import { wearGripGloveTrim } from './hand-surfaces'
import type { HeroGearRig } from './hero-gear-rig'
import { PixelMesh, shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

const wristY = .924
type HandSlot = 'leftHand' | 'rightHand'

/** Extract the actual finger surface in wrist coordinates, including each folk's hand shape and posed fingertips. */
function gloveSkin(geometry: BufferGeometry, pointAt: (i: number, p: Vector3) => boolean, open: boolean) {
  const position = geometry.getAttribute('position'), verts = new Map<number, number>()
  const points: number[] = [], triangles: number[] = [], box = new Box3(), p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    if (!pointAt(i, p)) continue
    verts.set(i, points.length / 3)
    points.push(p.x, p.y, p.z)
    box.expandByPoint(p)
  }
  const height = box.max.y - box.min.y
  const indices = geometry.index
  for (let i = 0; i < (indices?.count ?? position.count); i += 3) {
    const a = verts.get(indices?.getX(i) ?? i)
    const b = verts.get(indices?.getX(i + 1) ?? i + 1)
    const c = verts.get(indices?.getX(i + 2) ?? i + 2)
    if (a === undefined || b === undefined || c === undefined) continue
    if (open && (points[3 * a + 1] + points[3 * b + 1] + points[3 * c + 1]) / 3 < box.min.y + height * .42) continue
    triangles.push(a, b, c, 0)
  }
  return { template: { points, triangles }, box }
}

/** Move each seam vertex along the same averaged surface normal, so the glove wraps individual fingers. */
function padSkin(template: MeshTemplate, pad: number): MeshTemplate {
  const { points, triangles } = template, normals = new Map<string, Vector3>()
  const keys: string[] = []
  for (let i = 0; i < points.length; i += 3) {
    const key = [points[i], points[i + 1], points[i + 2]].map(n => Math.round(n * 1e5)).join(',')
    keys.push(key)
    if (!normals.has(key)) normals.set(key, new Vector3())
  }
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (let i = 0; i < triangles.length; i += 4) {
    const [ia, ib, ic] = triangles.slice(i, i + 3)
    a.fromArray(points, ia * 3)
    b.fromArray(points, ib * 3)
    c.fromArray(points, ic * 3)
    const normal = b.sub(a).cross(c.sub(a))
    for (const index of [ia, ib, ic]) normals.get(keys[index])!.add(normal)
  }
  for (const normal of normals.values()) normal.normalize().multiplyScalar(pad)
  return { triangles, points: points.map((n, k) => n + normals.get(keys[Math.floor(k / 3)])!.getComponent(k % 3)) }
}

function fingerless(piece: number) {
  return piece === 1 || piece === 3 || piece === 6 || bodyGearVariant('hands', piece)?.id === 'handWrap'
}

function glove(slot: HandSlot, gear: Gear, anatomy: FolkId, skin: ReturnType<typeof gloveSkin>) {
  if (!skin.template.triangles.length) return
  const mesh = new PixelMesh(), size = skin.box.getSize(new Vector3())
  const centre = skin.box.getCenter(new Vector3())
  const pad = .0025 + size.y * .017
  const finish = gearMaterial(slot, gear.piece) === 'Stoff' ? 'cloth' : 'leather'
  mesh.sculpt(padSkin(skin.template, pad), [0, 0, 0], [1, 1, 1], [dyes[gear.primary][1]], finish, true)
  const at: Vec3 = [centre.x, skin.box.max.y - size.y * .33, centre.z + pad]
  const dimensions: Vec3 = [size.x * .82, size.y * .50, size.z * .86]
  if (bodyGearVariant('hands', gear.piece)?.id === 'gripGlove') {
    wearGripGloveTrim(new ArmorFit(mesh, gear, at, dimensions, { mirror: gearMirror(slot), finish: 'leather' }))
  } else gearPart(mesh, slot, gear, at, dimensions, anatomy)
  if (isSoftPiece(gear)) {
    pixelPattern(mesh, gear, [centre.x, skin.box.max.y - size.y * .28, skin.box.max.z + pad],
      size.x * .38, size.y * .23, 1, finish)
  }
  const trim = dyes[gear.trim][1]
  mesh.box(centre.x, skin.box.max.y - size.y * .22, centre.z + size.z * .431 + pad,
    size.x * .55, size.y * .032, .003, shade(trim, 1.05), finish)
  return mesh.mesh()
}

/** Cover the painted third-person hand in the selected slot without replacing its anatomy. */
export function attachHeroGlove(rig: HeroGearRig, side: number) {
  const slot = pairedSlot('hands', side), gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const joint = 'Hand_' + (side > 0 ? 'right' : 'left')
  const boneIndex = rig.body.skeleton.bones.findIndex(b => b.name === joint)
  const wristX = rig.joints.getObjectByName('Arm_' + (side > 0 ? 'right' : 'left'))!.position.x
  const { geometry } = rig.body
  const indices = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight')
  const skin = gloveSkin(geometry, (i, p) => {
    if (p.y > wristY + .025 || p.x * side < Math.abs(wristX) - .13) return false
    if (![0, 1, 2, 3].some(k => indices.getComponent(i, k) === boneIndex && weights.getComponent(i, k) > .49)) return false
    p.set(-side * p.z, p.y - wristY, side * (p.x - wristX))
    return true
  }, fingerless(gear.piece))
  const part = glove(slot, gear, rig.anatomy, skin)
  if (part) {
    part.rotation.y = side * Math.PI / 2
    rig.mount(slot, joint, part)
  }
}

/** Dress the already posed first-person geometry; the grip and its original UVs stay on the painted hand. */
export function fitHeroViewHand(hand: Mesh, appearance: Appearance, mirror: number) {
  const slot = pairedSlot('hands', mirror), gear = appearance.gear[slot]
  if (!gear.piece) return
  const part = glove(slot, gear, folk[appearance.features.folk].anatomy, gloveSkin(hand.geometry, () => true, fingerless(gear.piece)))
  if (part) {
    part.userData.gearSlot = slot
    hand.add(part)
  }
}
