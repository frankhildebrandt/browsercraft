import { loft, type Ring } from 'slop3.js/geometry/loft'
import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry, Object3D } from 'three'
import { classes } from '../../game/combat/classes'
import type { ClassId } from '../../game/combat/classes'
import type { AbilityId } from '../../game/combat/abilities'
import { PixelMesh, shade } from '../characters/pixel-mesh'

/** What a class fights with: something in the weapon hand, a bow in the other one or a shield at that forearm. */
export interface ClassWeapons { readonly weapon?: Object3D; readonly bow?: Object3D; readonly shield?: Object3D }

const one = [1, 1, 1] as [number, number, number]
const origin = [0, 0, 0] as [number, number, number]
const ring = (y: number, x: number, z = x, cx = 0, cz = 0): Ring => ({ y, radius: [x, z], center: [cx, cz] })

/** A broad blade with a fuller edge line, a guard and a wrapped grip; it stands on its grip and points up. */
function sword() {
  const mesh = new PixelMesh()
  mesh.sculpt(loft([ring(.1, .055, .016), ring(.16, .062, .017), ring(.62, .052, .015), ring(.8, .042, .013), ring(.95, 0, 0)], 4), origin, one, [0xc4d0dc], 'metal', true)
  mesh.sculpt(loft([ring(.12, .016, .021), ring(.68, .012, .018), ring(.74, 0, 0)], 4), origin, one, [0x8796a8], 'metal', true)
  mesh.sculpt(loft([ring(.06, .15, .028), ring(.08, .165, .034), ring(.105, .15, .028)], 8), origin, one, [0xc08a3e], 'metal', true)
  mesh.sculpt(loft([ring(-.12, .022), ring(-.1, .026), ring(.06, .024)], 8), origin, one, [0x5a3422], 'leather', true)
  mesh.sculpt(loft([ring(-.18, 0), ring(-.165, .032), ring(-.13, .034), ring(-.115, 0)], 8), origin, one, [0xc08a3e], 'metal', true)
  return mesh.mesh()
}

/** A round-shouldered shield with a rim and a boss, facing up (+Y). */
function shield() {
  const mesh = new PixelMesh()
  mesh.sculpt(loft([ring(-.02, .235, .3), ring(.012, .245, .31), ring(.034, .17, .22), ring(.046, 0, 0)], 18), origin, one, [0x7c3f2c], 'wood', true)
  mesh.sculpt(loft([ring(-.03, .25, .315), ring(-.02, .268, .334), ring(.016, .268, .334), ring(.026, .24, .305)], 20), origin, one, [0xb9c2c8], 'metal', true)
  mesh.sculpt(loft([ring(.03, .085), ring(.07, .07), ring(.098, .03), ring(.104, 0)], 12), origin, one, [0xd3a24a], 'metal', true)
  return mesh.mesh()
}

/** A recurved bow; its limbs run up and down and bend away from the string, which lies towards -Z. */
function bow() {
  const mesh = new PixelMesh()
  const bend = (y: number) => .2 - .56 * y * y + (Math.abs(y) > .56 ? (Math.abs(y) - .56) * 1.7 : 0)
  const limb = Array.from({ length: 17 }, (_, step) => {
    const y = (step / 16 - .5) * 1.48, thick = .05 - .026 * Math.abs(y) / .74
    return ring(y, thick * .85, thick, 0, bend(y))
  })
  mesh.sculpt(loft(limb, 7), origin, one, [0xb9783c], 'wood', true)
  mesh.sculpt(loft([ring(-.1, .05, .058, 0, .195), ring(.1, .05, .058, 0, .195)], 9), origin, one, [0x4a2f1e], 'leather', true)
  for (const y of [-.5, .5]) mesh.sculpt(loft([ring(y - .03, .046, .052, 0, bend(y - .03)), ring(y + .03, .046, .052, 0, bend(y + .03))], 8), origin, one, [0xd3a24a], 'metal', true)
  const end = bend(.74)
  mesh.sculpt(loft([ring(-.74, .006, .006, 0, end), ring(.74, .006, .006, 0, end)], 4), origin, one, [0xf3ecd8], 'cloth', true)
  return mesh.mesh()
}

/** The name of the stone in a staff, where its spells gather and leave. */
export const FOCUS = 'Fokusstein'
/** How far a bow is tilted to the side, so it shows beside the archer. */
const BOW_CANT = .6

/** The shining stone at the head of a staff. */
function jewel(color: number, size: number) {
  const mesh = new Mesh(new OctahedronGeometry(size, 0), new MeshBasicMaterial({ color, toneMapped: false }))
  mesh.material.color.multiplyScalar(1.6)
  mesh.scale.y = 1.6
  mesh.name = FOCUS
  return mesh
}

/** A long staff of `wood` with claws or twigs that hold a shining stone. */
function staff(wood: number, stone: number, prongs: number, spread: number) {
  const group = new Group()
  const mesh = new PixelMesh()
  mesh.sculpt(loft([ring(-.72, 0), ring(-.7, .024), ring(-.2, .027, .026, .006), ring(.3, .025, .026, -.006), ring(.74, .031), ring(.8, .04), ring(.84, .02)], 8), origin, one, [wood], 'wood', true)
  mesh.sculpt(loft([ring(-.1, .034), ring(.12, .035)], 9), origin, one, [0x5a3b26], 'leather', true)
  for (let prong = 0; prong < prongs; prong++) {
    const angle = prong / prongs * Math.PI * 2, x = Math.cos(angle), z = Math.sin(angle)
    mesh.sculpt(loft([ring(.78, .016, .016, x * .02, z * .02), ring(.88, .015, .015, x * spread, z * spread), ring(1.0, .011, .011, x * spread, z * spread),
      ring(1.09, 0, 0, x * spread * .45, z * spread * .45)], 5), origin, one, [shade(wood, .8)], 'wood', true)
  }
  const crystal = jewel(stone, .058)
  crystal.position.y = .96
  group.add(mesh.mesh(), crystal)
  return group
}

/** Turn what was built upright so it stands across a hanging forearm and points up once the arm is raised. */
function across(object: Object3D, lift = 0) {
  const grip = new Group()
  object.position.y += lift
  grip.rotation.x = Math.PI / 2
  grip.add(object)
  return grip
}

/** Strap a shield to the outside of the forearm. */
function strapped(object: Object3D) {
  const arm = new Group()
  arm.rotation.z = -Math.PI / 2
  arm.position.set(.075, .06, 0)
  arm.add(object)
  return arm
}

/** What a member of class `id` holds, built upright around its grip. */
const builders: Readonly<Partial<Record<ClassId, () => Object3D>>> = {
  guardian: sword, tracker: bow, weaver: () => staff(0x4b3a52, 0xb06cff, 3, .085), keeper: () => staff(0x6b5233, 0x57e6b0, 5, .1),
}

/** Build what a figure of class `id` carries into a fight; a wanderer has only its fists. */
export function classWeapons(id: ClassId): ClassWeapons {
  const held = builders[id]?.()
  if (!held) return {}
  if (id === 'tracker') {
    held.rotation.y = BOW_CANT
    return { bow: across(held) }
  }
  return id === 'guardian' ? { weapon: across(held), shield: strapped(shield()) } : { weapon: across(held, .1) }
}

/** The weapon of class `id` as the first-person hand holds it, or undefined for bare fists. */
export function heldWeapon(id: ClassId): Object3D | undefined { return builders[id]?.() }

/** Release the meshes of weapons that are put away. */
export function disposeWeapon(weapon: Object3D) {
  weapon.removeFromParent()
  weapon.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
}

/** The class that knows ability `id`, for the weapon of a player whose class is not told. */
export function classOf(id: AbilityId): ClassId | undefined {
  return (Object.keys(classes) as ClassId[]).find(key => classes[key].abilities.some(entry => entry.ability === id))
}
