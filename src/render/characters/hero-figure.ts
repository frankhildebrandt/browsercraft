import { Bone, Color, Group, Mesh, MeshStandardMaterial, NoColorSpace, Skeleton, SkinnedMesh, TextureLoader } from 'three'
import type { BufferGeometry, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { baseClothingColors } from '../../characters/base-clothing'
import { characterBuild } from './character-build'
import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'
import { mediaUrl } from '../../update/version'
import { loadModel } from '../models'
import { armElbowY, chestPivotHeight, hipsHeight, lowerLegLength, upperLegLength } from './rig-dimensions'
import { handWristY } from './hand-surfaces'
import { attachSculptedHead } from './sculpted-head'

/**
 * The baked figures: joint x offsets (tools/blender/hero_body.py RIGS) and their detail map, a normal map for
 * sculpted figures or the hairstyles' shade atlas for painted ones.
 */
const figures = {
  'wegmensch-0': { rig: { arm: .3236, leg: .1036 }, detail: 'normal', sculptedHead: true },
  'wegmensch-1': { rig: { arm: .2568, leg: .1187 }, detail: 'haar', sculptedHead: false },
  'auerochse-0': { rig: { arm: .37, leg: .125 }, detail: 'normal', sculptedHead: false },
} as const
type FigureName = keyof typeof figures
const HEAD_HEIGHT = 1.392
const ARM_HEIGHT = 1.278

interface Part { geometry: BufferGeometry; boneNames: string[] }
interface Asset { body: Part; hair: Map<string, Part>; shade: Texture; regions: Texture; detail: Texture }

// Hairstyle and beard meshes are named like `Haar_3` or `Bart_4`; Blender may append a number.
const hairPart = /^(Haar|Bart)_(\d)/

const assets = new Map<FigureName, Promise<Asset>>()

/** The painted figure for an appearance: both Wegmenschen, and so far only men of the aurochs folk. */
export function heroFigureName({ features }: Appearance): FigureName | undefined {
  const anatomy = folk[features.folk].anatomy
  if (anatomy === 'human') return features.presentation === 0 ? 'wegmensch-0' : 'wegmensch-1'
  if (anatomy === 'ox' && features.presentation === 0) return 'auerochse-0'
}

/** The painted, continuous figures replace the modular body where one exists. */
export const isHeroAppearance = (appearance: Appearance) => heroFigureName(appearance) !== undefined

function texture(url: string) {
  return new TextureLoader().loadAsync(url).then(map => {
    map.colorSpace = NoColorSpace
    map.flipY = false
    return map
  })
}

function asset(figure: FigureName) {
  let pending = assets.get(figure)
  if (!pending) {
    const name = `characters/${figure}`
    pending = Promise.all([loadModel(mediaUrl(`${name}.glb`)), texture(mediaUrl(`${name}-schatten.png`)),
      texture(mediaUrl(`${name}-bereiche.png`)), texture(mediaUrl(`${name}-${figures[figure].detail}.png`))])
      .then(([gltf, shade, regions, detail]) => {
        let body: Part | undefined
        const hair = new Map<string, Part>()
        gltf.scene.updateMatrixWorld(true)
        gltf.scene.traverse(object => {
          if (!(object instanceof SkinnedMesh)) return
          const part = { geometry: object.geometry.clone().applyMatrix4(object.matrixWorld), boneNames: object.skeleton.bones.map(bone => bone.name) }
          const match = hairPart.exec(object.name)
          if (match) hair.set(`${match[1]}_${match[2]}`, part)
          else body ??= part
        })
        if (!body) throw new Error(`${name}.glb enthält keinen Körper.`)
        return { body, hair, shade, regions, detail }
      })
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

/** Editor colors for the four tintable regions: skin, hair, tunic and trousers. */
export function heroColors({ features, gear, ...appearance }: Appearance) {
  const { shirt, trousers } = baseClothingColors(appearance)
  return [
    skinColors[features.skin][1], hairColors[features.hairColor][1],
    gear.chest.piece ? dyes[gear.chest.primary][1] : shirt, gear.leftLeg.piece ? dyes[gear.leftLeg.primary][1] : trousers,
  ] as const
}

/** Stubble is painted on every man's face and shows with any beard choice; women never show it. */
const showsStubble = ({ features }: Appearance) => features.presentation === 0 && features.beard > 0

function heroMaterial({ shade, regions, detail }: Asset, figure: FigureName, colors: readonly number[], stubble: boolean) {
  const normalMap = figures[figure].detail === 'normal' ? detail : null
  const material = new MeshStandardMaterial({ map: shade, roughness: .86, normalMap })
  const tints = colors.map(hex => new Color(hex))
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.regionColors = { value: tints }
    shader.uniforms.stubble = { value: stubble ? .75 : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D regionMap;\nuniform vec3 regionColors[4];\nuniform float stubble;')
      .replace('#include <map_fragment>', `
        vec4 shade = texture2D(map, vMapUv);
        vec4 region = texture2D(regionMap, vMapUv);
        // Alpha stores 1 - weight so that it never hides color data from a premultiplying image decoder.
        vec4 weights = vec4(region.rgb, 1.0 - region.a);
        vec3 tint = weights.r * regionColors[0] + weights.g * regionColors[1] + weights.b * regionColors[2] + weights.a * regionColors[3];
        tint += max(0.0, 1.0 - dot(weights, vec4(1.0)));
        tint = mix(tint, regionColors[1] * 0.6, (1.0 - shade.a) * 2.0 * stubble);
        diffuseColor.rgb *= tint * shade.rgb * 2.0;
      `)
  }
  material.customProgramCacheKey = () => 'hero-figure'
  return material
}

/** Names of the hairstyle and beard meshes the appearance shows; the man's model alone carries beards. */
export function heroHairParts({ features }: Appearance) {
  const parts = features.hair ? [`Haar_${features.hair}`] : []
  if (features.presentation === 0 && features.beard >= 2) parts.push(`Bart_${features.beard}`)
  return parts
}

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
}

/** Load and bind one painted figure for the appearance; resolves to a root group like characterModel. */
export async function heroFigure(appearance: Appearance) {
  const figure = heroFigureName(appearance)
  if (!figure) throw new Error('Für dieses Erscheinungsbild gibt es keine Heldenfigur.')
  const source = await asset(figure)
  const root = new Group()
  root.scale.setScalar(characterBuild(appearance.features).scale)
  const body = joints(root, figure)
  const colors = heroColors(appearance)
  attach(root, body, source.body, heroMaterial(source, figure, colors, showsStubble(appearance)), 'Heldenfigur')
  if (figures[figure].sculptedHead) {
    await attachSculptedHead(appearance, body.getObjectByName('Kopf')!)
    return root
  }
  if (figures[figure].detail !== 'haar') return root
  const hair = new MeshStandardMaterial({ map: source.detail, roughness: .62,
    color: new Color(colors[1]).multiplyScalar(2) })
  for (const name of heroHairParts(appearance)) {
    const part = source.hair.get(name)
    if (part) attach(root, body, part, hair, name)
  }
  return root
}

/** Release what belongs to one figure; geometry and textures stay shared between figures. */
export function disposeHeroFigure(root: Group) {
  const materials = new Set<MeshStandardMaterial>()
  root.traverse(object => {
    if (!(object instanceof Mesh)) return
    if (object instanceof SkinnedMesh) object.skeleton.dispose()
    if (object.material instanceof MeshStandardMaterial) materials.add(object.material)
  })
  for (const material of materials) material.dispose()
}
