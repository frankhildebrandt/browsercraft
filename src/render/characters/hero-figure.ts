import { Bone, Color, Group, MeshStandardMaterial, NoColorSpace, Skeleton, SkinnedMesh, TextureLoader } from 'three'
import type { BufferGeometry, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { baseClothingColors } from '../../characters/base-clothing'
import { characterBuild } from './character-build'
import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'
import { mediaUrl } from '../../update/version'
import { loadModel } from '../models'
import { armElbowY, chestPivotHeight, hipsHeight, lowerLegLength, upperLegLength } from './rig-dimensions'
import { handWristY } from './hand-surfaces'

/** Joint x offsets of the baked figures, matching tools/blender/hero_body.py. */
const rigs = [{ arm: .3236, leg: .1036 }, { arm: .2568, leg: .1187 }] as const
const HEAD_HEIGHT = 1.392
const ARM_HEIGHT = 1.278

interface Asset { geometry: BufferGeometry; boneNames: string[]; shade: Texture; regions: Texture }

const assets = new Map<number, Promise<Asset>>()

/** The painted, continuous Wegmensch figures replace the modular body for this folk. */
export const isHeroAppearance = (appearance: Appearance) => folk[appearance.features.folk].anatomy === 'human'

function texture(url: string) {
  return new TextureLoader().loadAsync(url).then(map => {
    map.colorSpace = NoColorSpace
    map.flipY = false
    return map
  })
}

function asset(presentation: number) {
  let pending = assets.get(presentation)
  if (!pending) {
    const name = `characters/wegmensch-${presentation}`
    pending = Promise.all([loadModel(mediaUrl(`${name}.glb`)), texture(mediaUrl(`${name}-schatten.png`)),
      texture(mediaUrl(`${name}-bereiche.png`))]).then(([gltf, shade, regions]) => {
      let skinned: SkinnedMesh | undefined
      gltf.scene.updateMatrixWorld(true)
      gltf.scene.traverse(object => { if (object instanceof SkinnedMesh) skinned ??= object })
      if (!skinned) throw new Error(`${name}.glb enthält kein Skinned Mesh.`)
      const geometry = skinned.geometry.clone().applyMatrix4(skinned.matrixWorld)
      return { geometry, boneNames: skinned.skeleton.bones.map(bone => bone.name), shade, regions }
    })
    assets.set(presentation, pending)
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
function joints(root: Group, presentation: number) {
  const { arm, leg } = rigs[presentation]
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

function heroMaterial({ shade, regions }: Asset, colors: readonly number[]) {
  const material = new MeshStandardMaterial({ map: shade, roughness: .86 })
  const tints = colors.map(hex => new Color(hex))
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.regionColors = { value: tints }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D regionMap;\nuniform vec3 regionColors[4];')
      .replace('#include <map_fragment>', `
        vec4 shade = texture2D(map, vMapUv);
        vec4 region = texture2D(regionMap, vMapUv);
        vec3 tint = region.r * regionColors[0] + region.g * regionColors[1] + region.b * regionColors[2] + region.a * regionColors[3];
        tint += max(0.0, 1.0 - dot(region, vec4(1.0)));
        diffuseColor.rgb *= tint * shade.rgb * 2.0;
      `)
  }
  material.customProgramCacheKey = () => 'hero-figure'
  return material
}

/** Load and bind one painted figure for the appearance; resolves to a root group like characterModel. */
export async function heroFigure(appearance: Appearance) {
  const presentation = appearance.features.presentation
  const source = await asset(presentation)
  const root = new Group()
  root.scale.setScalar(characterBuild(appearance.features).scale)
  const body = joints(root, presentation)
  const mesh = new SkinnedMesh(source.geometry, heroMaterial(source, heroColors(appearance)))
  mesh.name = 'Heldenfigur'
  mesh.frustumCulled = false
  root.add(mesh)
  root.updateMatrixWorld(true)
  const bones = source.boneNames.map(name => {
    const joint = body.getObjectByName(name)
    if (!(joint instanceof Bone)) throw new Error(`Gelenk ${name} fehlt in der Heldenfigur.`)
    return joint
  })
  mesh.bind(new Skeleton(bones))
  return root
}

/** Release what belongs to one figure; geometry and textures stay shared between figures. */
export function disposeHeroFigure(root: Group) {
  root.traverse(object => {
    if (!(object instanceof SkinnedMesh)) return
    object.skeleton.dispose()
    const material = object.material
    if (material instanceof MeshStandardMaterial) material.dispose()
  })
}
