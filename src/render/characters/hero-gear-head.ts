import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { headwearCatalog } from '../../characters/headwear-catalog'
import { headGear } from './gear-mesh'
import type { HeroGearRig } from './hero-gear-rig'
import { aurochsHornOpening } from './hero-gear-horns'
import { openHelmet } from './hero-gear-openings'
import type { HelmetOpening } from './hero-gear-openings'
import { oxProfile } from './ox-profile'
import { PixelMesh } from './pixel-mesh'
import { crestedHelmet } from './hero-gear-crest'
import type { HeadwearFit } from './tailored-headwear'

const headJointY = 1.392

/** Measure the selected head shape, leaving the snout, ears and horns out of the cranial dimensions. */
function skull(rig: HeroGearRig) {
  const separate = rig.joints.getObjectByName('Modellierter Kopf')
  if (separate instanceof Mesh) {
    separate.updateMatrix()
    const point = new Vector3(), bounds = new Box3(), temples = new Box3()
    for (let i = 0; i < separate.geometry.attributes.position.count; i++) {
      separate.getVertexPosition(i, point).applyMatrix4(separate.matrix)
      bounds.expandByPoint(point)
      if (point.y > .145 && point.y < .205) temples.expandByPoint(point)
    }
    const size = temples.getSize(new Vector3())
    return { width: size.x * 1.04, depth: size.z * 1.04, height: bounds.max.y + .035, y: -.035,
      z: temples.getCenter(new Vector3()).z, openings: [] as HelmetOpening[] }
  }
  const ox = rig.anatomy === 'ox'
  const band = rig.bounds(['Kopf'], ox ? 1.61 : 1.57, ox ? 1.65 : 1.64,
    (x, _y, z) => ox ? Math.abs(x) < .157 && z < .225 && z > -.059 : Math.abs(x) < .166)
  if (!band) return
  const size = band.getSize(new Vector3()), mid = band.getCenter(new Vector3())
  const crown = rig.bounds(['Kopf'], 1.61, 2.4, (x, _y, z) => Math.abs(x) < .085 && (!ox || z > .04))
  // The ox forelock is tucked under the hat. Its tips rise above the bony poll.
  const top = ox ? Math.min(crown?.max.y ?? 1.72, 1.72) : crown?.max.y ?? band.max.y
  const height = top - headJointY
  const openings: HelmetOpening[] = []
  if (ox) {
    openings.push(aurochsHornOpening(rig.body, headJointY))
    openings.push({ y: 1.579 - headJointY, z: .060, height: .040, depth: .029, fromX: .118 })
  } else if (['gnome', 'elf', 'lynx', 'kobold'].includes(rig.anatomy)) {
    openings.push({ y: height * .53, z: mid.z - size.z * .13, height: height * .12, depth: size.z * .17, fromX: size.x * .34 })
  }
  return { width: size.x * 1.02, depth: size.z, height, y: 0, z: mid.z, openings }
}

/** Hide only fur which lies under the cap, preserving the selected mane down the back and the horn roots. */
function tuckForelock(rig: HeroGearRig) {
  const material = rig.body.material
  if (!(material instanceof MeshStandardMaterial)) return
  const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-covered-forelock'
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
      #include <alphatest_fragment>
      if (weights.g > .48 && facePoint.y > 1.644 && abs(facePoint.x) < .143 && facePoint.z > .02) discard;
    `)
  }
}

/** Dress the head joint, keeping independently selected facial hair and the neck mane. */
export function attachHeroHelmet(rig: HeroGearRig) {
  const gear = rig.appearance.gear.head, cut = headwearCatalog[gear.piece - 1]?.kind
  if (!cut) return
  const fit = skull(rig)
  if (!fit) return
  const mesh = new PixelMesh(), { width, height, depth } = fit
  const head: HeadwearFit = { mesh, width, height, depth, anatomy: rig.anatomy, fittedOpenings: !!fit.openings.length }
  if (rig.anatomy === 'ox') {
    head.ox = oxProfile(rig.appearance.features.head)
    const muzzle = rig.bounds(['Kopf'], 1.42, 1.52, x => Math.abs(x) < width * .40)
    if (muzzle) head.muzzle = { front: muzzle.max.z - fit.z, width: width * .76 }
    if (cut !== 'reed') tuckForelock(rig)
  } else if (rig.anatomy === 'human') head.human = { eyeY: .58 }
  if (cut === 'crest') crestedHelmet(head, gear)
  else headGear(head, gear)
  const part = mesh.mesh()
  part.geometry.translate(0, fit.y, fit.z)
  if (fit.openings.length) part.geometry = openHelmet(part.geometry, fit.openings)
  if (cut !== 'reed') rig.body.parent?.traverse(object => {
    if (/^Haar_\d+$/.test(object.name)) object.visible = false
  })
  part.name = headwearCatalog[gear.piece - 1].name
  rig.mount('head', 'Kopf', part)
}
