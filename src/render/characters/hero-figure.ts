import { Bone, Color, Group, Mesh, MeshStandardMaterial, NoColorSpace, Skeleton, SRGBColorSpace, SkinnedMesh, TextureLoader } from 'three'
import type { BufferGeometry, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { heroColors, heroMaterial } from './hero-material'
import { characterBuild } from './character-build'
import { folk, hairColors } from '../../characters/catalog'
import { mediaUrl } from '../../update/version'
import { loadModel } from '../models'
import { armElbowY, chestPivotHeight, hipsHeight, lowerLegLength, upperLegLength } from './rig-dimensions'
import { handWristY, type HandPose } from './hand-surfaces'
import { attachSculptedHead } from './sculpted-head'
import { applyHeroMorphs, prepareHeroMorphs } from './hero-morphs'
import { posedHeroHand } from './hero-hand'
import { addFacePaint } from './hero-face-paint'
import { heroHairParts } from './hero-parts'
import { gearSlots } from '../../characters/wardrobe'
import { HeroGearRig, disposeHeroGear, ownHeroGear } from './hero-gear-rig'
import { attachHeroBodyGear } from './hero-gear-body'
import { attachHeroAccessories, fitHeroViewHand } from './hero-gear-accessories'

export { heroHairParts } from './hero-parts'
export { heroColors } from './hero-material'

/**
 * The baked figures: joint x offsets (tools/blender/hero_body.py RIGS) and their detail map, a normal map for
 * sculpted figures or the hairstyles' shade atlas for painted ones.
 */
const figures = {
  'wegmensch-0': { palette: 'relative', format: 'webp', handScale: 1.45, rig: { arm: .3236, leg: .1036 }, detail: 'normal', sculptedHead: true },
  'wegmensch-1': { palette: 'absolute', format: 'png', handScale: 1.12, rig: { arm: .2568, leg: .1187 }, detail: 'haar', sculptedHead: false },
  'funkling-1': { palette: 'relative', format: 'webp', handScale: 1.55, rig: { arm: .285, leg: .1187 }, detail: 'normal', sculptedHead: false },
  'auerochse-0': { palette: 'relative', format: 'webp', handScale: 1.9, rig: { arm: .37, leg: .125 }, detail: 'normal', sculptedHead: false },
} as const
type FigureName = keyof typeof figures
const HEAD_HEIGHT = 1.392
const ARM_HEIGHT = 1.278

interface Part { geometry: BufferGeometry; boneNames: string[] }
interface Asset { body: Part; hair: Map<string, Part>; shade: Texture; regions: Texture; detail: Texture }

// Hairstyle and beard meshes are named like `Haar_3` or `Bart_4`; Blender may append a number.
const hairPart = /^(Haar|Bart)_(\d)/

const assets = new Map<FigureName, Promise<Asset>>()

/** Select the painted asset for a supported folk and presentation. */
export function heroFigureName({ features }: Appearance): FigureName | undefined {
  const anatomy = folk[features.folk].anatomy
  if (anatomy === 'human') return features.presentation === 0 ? 'wegmensch-0' : 'wegmensch-1'
  if (anatomy === 'gnome' && features.presentation === 1) return 'funkling-1'
  if (anatomy === 'ox' && features.presentation === 0) return 'auerochse-0'
}

/** The painted, continuous figures replace the modular body where one exists. */
export const isHeroAppearance = (appearance: Appearance) => heroFigureName(appearance) !== undefined

function texture(url: string, srgb = false) {
  return new TextureLoader().loadAsync(url).then(map => {
    map.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
    map.flipY = false
    return map
  })
}

function asset(figure: FigureName) {
  let pending = assets.get(figure)
  if (!pending) {
    const name = `characters/${figure}`
    const { format, palette, detail } = figures[figure]
    pending = Promise.all([
      loadModel(mediaUrl(`${name}.glb`)),
      texture(mediaUrl(`${name}-schatten.${format}`), palette === 'relative'),
      texture(mediaUrl(`${name}-bereiche.png`)),
      texture(mediaUrl(`${name}-${detail}.${format}`)),
    ])
      .then(([gltf, shade, regions, detail]) => {
        let body: Part | undefined
        const hair = new Map<string, Part>()
        gltf.scene.updateMatrixWorld(true)
        gltf.scene.traverse(object => {
          if (!(object instanceof SkinnedMesh)) return
          const part = { geometry: object.geometry.clone().applyMatrix4(object.matrixWorld), boneNames: object.skeleton.bones.map(bone => bone.name) }
          for (const [name, index] of Object.entries(object.morphTargetDictionary ?? {})) {
            part.geometry.morphAttributes.position[index].name = name
          }
          const match = hairPart.exec(object.name)
          if (match) hair.set(`${match[1]}_${match[2]}`, part)
          else body ??= part
        })
        if (!body) throw new Error(`${name}.glb enthält keinen Körper.`)
        if (figure === 'auerochse-0' && !body.geometry.morphAttributes.position?.length) prepareHeroMorphs(body.geometry, 'ox')
        if (figure === 'funkling-1') {
          prepareHeroMorphs(body.geometry, 'gnome')
          for (const part of hair.values()) prepareHeroMorphs(part.geometry, 'gnome', true)
        }
        return { body, hair, shade, regions, detail }
      })
    pending = pending.catch(error => { assets.delete(figure); throw error })
    assets.set(figure, pending)
  }
  return pending
}

function bone(parent: Bone | Group, name: string, x: number, y: number) {
  const joint = new Bone()
  joint.name = name
  joint.position.set(x, y, 0)
  parent.add(joint)
  return joint
}

/** Joints with the names and rest positions of character-model.ts, so the motion clips apply unchanged. */
function joints(root: Group, figure: FigureName) {
  const { arm, leg } = figures[figure].rig
  const body = bone(root, 'Koerper', 0, 0)
  const upper = bone(body, 'Oberkoerper', 0, chestPivotHeight)
  bone(upper, 'Kopf', 0, HEAD_HEIGHT - chestPivotHeight)
  for (const [side, label] of [[-1, 'left'], [1, 'right']] as const) {
    // The figure is modelled with straight arms, so they bind at rest without the modular rig's outward tilt.
    const upperArm = bone(upper, `Arm_${label}`, side * arm, ARM_HEIGHT - chestPivotHeight)
    bone(bone(upperArm, `Unterarm_${label}`, 0, armElbowY), `Hand_${label}`, 0, handWristY)
    const thigh = bone(body, `Bein_${label}`, side * leg, hipsHeight)
    const shin = bone(thigh, `Stiefel_${label}`, 0, -upperLegLength)
    bone(shin, `Knie_${label}`, 0, 0)
    bone(shin, `Fuss_${label}`, 0, -lowerLegLength)
  }
  return body
}

/** Stubble is painted on every man's face and shows with any beard choice; women never show it. */
const showsStubble = ({ features }: Appearance) => features.presentation === 0 && features.beard > 0

function attach(root: Group, joints: Bone, { geometry, boneNames }: Part, material: MeshStandardMaterial, name: string) {
  const mesh = new SkinnedMesh(geometry, material)
  mesh.name = name
  mesh.frustumCulled = false
  root.add(mesh)
  root.updateMatrixWorld(true)
  mesh.bind(new Skeleton(boneNames.map(bone => {
    const joint = joints.getObjectByName(bone)
    if (!(joint instanceof Bone)) throw new Error(`Gelenk ${bone} fehlt in der Heldenfigur.`)
    return joint
  })))
  return mesh
}

/** Load and bind one painted figure for the appearance; resolves to a root group like characterModel. */
export async function heroFigure(appearance: Appearance) {
  const figure = heroFigureName(appearance)
  if (!figure) throw new Error('Für dieses Erscheinungsbild gibt es keine Heldenfigur.')
  const source = await asset(figure)
  const root = new Group()
  const build = characterBuild(appearance.features)
  const neutral = characterBuild({ ...appearance.features, body: 2 })
  root.scale.set(build.scale * build.chest / neutral.chest, build.scale, build.scale * build.chestDepth / neutral.chestDepth)
  const body = joints(root, figure)
  const { detail, palette } = figures[figure]
  const material = heroMaterial(source, detail === 'normal', palette === 'relative', appearance, showsStubble(appearance))
  const mesh = attach(root, body, source.body, material, 'Heldenfigur')
  if (figure === 'auerochse-0' || figure === 'funkling-1') {
    addFacePaint(material, appearance, figure === 'auerochse-0' ? 'ox' : 'gnome')
  }
  applyHeroMorphs(mesh, appearance.features, figure === 'auerochse-0')
  try {
    if (figures[figure].sculptedHead) await attachSculptedHead(appearance, body.getObjectByName('Kopf')!)
    else if (source.hair.size) attachFigureHair(figure, source, root, body, material, appearance)
    if (gearSlots.some(slot => appearance.gear[slot].piece)) {
      const rig = new HeroGearRig(appearance, mesh, body)
      attachHeroBodyGear(rig)
      attachHeroAccessories(rig)
    }
  } catch (error) {
    disposeHeroFigure(root)
    throw error
  }
  return root
}

function attachFigureHair(figure: FigureName, source: Asset, root: Group, body: Bone, material: MeshStandardMaterial, appearance: Appearance) {
  const { detail } = figures[figure]
  const colors = heroColors(appearance)
  for (const name of heroHairParts(appearance)) {
    const part = source.hair.get(name)
    if (!part) continue
    if (figure === 'funkling-1') {
      const tint = name === 'Haar_0' ? new Color(colors[0]).multiplyScalar(.58) : name.startsWith('Bart_') ? hairColors[appearance.features.beardColor][1] : undefined
      const surface = tint !== undefined ? new MeshStandardMaterial({ color: tint, roughness: .88 }) : heroMaterial(source, true, true, appearance, false)
      applyHeroMorphs(attach(root, body, part, surface, name), appearance.features, false)
      continue
    }
    const surface = detail === 'haar' ? new MeshStandardMaterial({ map: source.detail, roughness: .62,
      color: new Color(colors[1]).multiplyScalar(2) }) : material
    attach(root, body, part, surface, name)
  }
}

const hands = new Map<string, BufferGeometry>()

/** Pose the hand from the painted body atlas around the first-person wrist. */
export async function heroViewHand(appearance: Appearance, mirror: number, pose: HandPose) {
  const figure = heroFigureName(appearance)!
  const source = await asset(figure)
  const key = [figure, mirror, pose].join('/')
  let geometry = hands.get(key)
  if (!geometry) {
    const { rig, handScale } = figures[figure]
    geometry = posedHeroHand(source.body.geometry, rig.arm, handScale, mirror, pose)
    hands.set(key, geometry)
  }
  const material = heroMaterial(source, figures[figure].detail === 'normal', figures[figure].palette === 'relative', appearance, false)
  const hand = new Mesh(geometry, material)
  fitHeroViewHand(hand, appearance, mirror)
  for (const piece of hand.children) ownHeroGear(piece)
  return hand
}

/** Release what belongs to one figure; geometry and textures stay shared between figures. */
export function disposeHeroFigure(root: Group | Mesh) {
  const materials = new Set<MeshStandardMaterial>()
  root.traverse(object => {
    if (!(object instanceof Mesh)) return
    if (object instanceof SkinnedMesh) object.skeleton.dispose()
    if (!disposeHeroGear(object) && object.material instanceof MeshStandardMaterial) materials.add(object.material)
  })
  for (const material of materials) material.dispose()
}
