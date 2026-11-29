import { applyHeroMorphs, prepareHeroMorphs } from './hero-morphs'
import { heroHairParts } from './hero-parts'
import { addFacePaint } from './hero-face-paint'
import { Color, Mesh, MeshStandardMaterial, NoColorSpace, TextureLoader, Vector2 } from 'three'
import type { BufferGeometry, Object3D, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { eyeColors, hairColors, skinColors } from '../../characters/catalog'
import { mediaUrl } from '../../update/version'
import { loadModel } from '../models'

/** The sculpt's chin sits this far below the head joint, as in tools/blender/hero_body_study.py. */
const CHIN_DROP = .035
/** The head is drawn this much smaller than sculpted, for heroic proportions (hero_body_study.py). */
const HEAD_SCALE = .95

interface HeadAsset {
  head: BufferGeometry
  parts: Map<string, BufferGeometry>
  shade: Texture
  regions: Texture
  normal: Texture
  hairShade: Texture
  hairNormal: Texture
}

// Hairstyle and beard meshes are named like `Haar_3` or `Bart_4`; Blender may append a number.
const partName = /^(Haar|Bart)_(\d)/
const assets = new Map<number, Promise<HeadAsset>>()

function texture(url: string) {
  return new TextureLoader().loadAsync(url).then(map => {
    map.colorSpace = NoColorSpace
    map.flipY = false
    return map
  })
}

function headAsset(presentation: number) {
  let pending = assets.get(presentation)
  if (!pending) {
    const name = `characters/wegmensch-${presentation}`
    pending = Promise.all([
      loadModel(mediaUrl(`${name}-kopf.glb`)),
      ...['kopf-schatten', 'kopf-bereiche', 'kopf-normal', 'frisuren-schatten', 'frisuren-normal']
        .map(file => texture(mediaUrl(`${name}-${file}.png`))),
    ]).then(([gltf, shade, regions, normal, hairShade, hairNormal]) => {
      let head: BufferGeometry | undefined
      const parts = new Map<string, BufferGeometry>()
      gltf.scene.updateMatrixWorld(true)
      gltf.scene.traverse(object => {
        if (!(object instanceof Mesh)) return
        const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld)
        const match = partName.exec(object.name)
        prepareHeroMorphs(geometry, 'human', !!match)
        if (match) parts.set(`${match[1]}_${match[2]}`, geometry)
        else if (object.name.startsWith('Kopf')) head = geometry
      })
      if (!head) throw new Error(`${name}-kopf.glb enthält keinen Kopf.`)
      return { head, parts, shade, regions, normal, hairShade, hairNormal } as HeadAsset
    })
    pending = pending.catch(error => { assets.delete(presentation); throw error })
    assets.set(presentation, pending)
  }
  return pending
}

/** Editor colours for skin, brows, iris and beard (including stubble). */
export function sculptedHeadColors({ features }: Appearance) {
  return [skinColors[features.skin][1], hairColors[features.hairColor][1], eyeColors[features.iris][1], hairColors[features.beardColor][1]] as const
}

/** Stubble is sculpted into the colour regions and shows with any beard choice. */
const showsStubble = ({ features }: Appearance) => features.beard > 0

function headMaterial({ shade, regions, normal }: HeadAsset, colors: readonly number[], stubble: boolean) {
  const material = new MeshStandardMaterial({ map: shade, normalMap: normal, normalScale: new Vector2(1, 1), roughness: .78 })
  const tints = colors.map(hex => new Color(hex))
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.regionColors = { value: tints }
    shader.uniforms.stubble = { value: stubble ? .4 : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D regionMap;\nuniform vec3 regionColors[4];\nuniform float stubble;')
      .replace('#include <map_fragment>', `
        vec4 shade = texture2D(map, vMapUv);
        vec4 region = texture2D(regionMap, vMapUv);
        // Regions: skin, hair and iris weights; texels without weight (eye white, pupil) keep the shade's own colour.
        vec3 tint = region.r * regionColors[0] + region.g * regionColors[1] + region.b * regionColors[2];
        tint += max(0.0, 1.0 - region.r - region.g - region.b);
        // Alpha holds 1 - stubble / 2 so that it never hides colour data from a premultiplying image decoder.
        tint = mix(tint, regionColors[3] * 0.55, (1.0 - region.a) * 2.0 * stubble);
        diffuseColor.rgb *= tint * shade.rgb * 2.0;
      `)
  }
  material.customProgramCacheKey = () => 'sculpted-head'
  return material
}

function hairMaterial({ hairShade, hairNormal }: HeadAsset, color: number) {
  return new MeshStandardMaterial({ map: hairShade, normalMap: hairNormal, normalScale: new Vector2(1, 1), roughness: .6,
    color: new Color(color).multiplyScalar(2) })
}

/** Load the sculpted head with its hairstyle and beard and attach them to the figure's head joint. */
export async function attachSculptedHead(appearance: Appearance, joint: Object3D) {
  const asset = await headAsset(appearance.features.presentation)
  const colors = sculptedHeadColors(appearance)
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, name: string) => {
    const mesh = new Mesh(geometry, material)
    applyHeroMorphs(mesh, appearance.features, false)
    mesh.name = name
    mesh.position.y = -CHIN_DROP
    mesh.scale.setScalar(HEAD_SCALE)
    joint.add(mesh)
  }
  const material = headMaterial(asset, colors, showsStubble(appearance))
  addFacePaint(material, appearance, 'human')
  add(asset.head, material, 'Modellierter Kopf')
  for (const name of heroHairParts(appearance)) {
    const geometry = asset.parts.get(name)
    if (geometry) add(geometry, hairMaterial(asset, name.startsWith('Bart_') ? colors[3] : colors[1]), name)
  }
}
