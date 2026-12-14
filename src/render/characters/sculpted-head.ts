import { applyHeroMorphs } from './hero-morphs'
import { sculptedHeadAssets } from './sculpted-head-assets'
import { heroHairParts } from './hero-parts'
import { addFacePaint } from './hero-face-paint'
import { PaintedHeroMaterial } from './hero-material'
import { Color, Mesh, MeshStandardMaterial, Vector2 } from 'three'
import type { BufferGeometry, Object3D, Texture } from 'three'
import type { Appearance } from '../../characters/appearance'
import { eyeColors, hairColors, skinColors } from '../../characters/catalog'

/** The sculpt's chin sits this far below the head joint, as in tools/blender/hero_body_study.py. */
const CHIN_DROP = .035
/** The head is drawn this much smaller than sculpted, for heroic proportions (hero_body_study.py). */
const HEAD_SCALE = .95

/** Editor colours for skin, brows, iris and beard (including stubble). */
export function sculptedHeadColors({ features }: Appearance) {
  return [skinColors[features.skin][1], hairColors[features.hairColor][1], eyeColors[features.iris][1], hairColors[features.beardColor][1]] as const
}

/** Stubble is sculpted into the colour regions and shows with any beard choice. */
const showsStubble = ({ features }: Appearance) => features.beard > 0

function headMaterial(shade: Texture, regions: Texture, normal: Texture, colors: readonly number[], stubble: boolean) {
  const tints = colors.map(hex => new Color(hex))
  const paint = { regions, tints, stubble: stubble ? .4 : 0 }
  const material = new PaintedHeroMaterial({ map: shade, normalMap: normal, roughness: .78 }, paint)
  material.onBeforeCompile = shader => {
    shader.uniforms.regionMap = { value: regions }
    shader.uniforms.regionColors = { value: tints }
    shader.uniforms.stubble = { value: paint.stubble }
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

function hairMaterial([hairShade, hairNormal]: Texture[], color: number) {
  return new MeshStandardMaterial({ map: hairShade, normalMap: hairNormal, normalScale: new Vector2(1, 1), roughness: .6,
    color: new Color(color).multiplyScalar(2) })
}

/** Load the sculpted head with its hairstyle and beard and attach them to the figure's head joint. */
export async function attachSculptedHead(appearance: Appearance, joint: Object3D) {
  const { part, texture } = sculptedHeadAssets(appearance.features.presentation)
  const parts = heroHairParts(appearance)
  const [head, shade, regions, normal, hairMaps, accessories] = await Promise.all([
    part('Kopf'), texture('kopf-schatten.webp'), texture('kopf-bereiche.png'),
    texture('kopf-normal.webp'),
    Promise.all(parts.length ? ['frisuren-schatten.webp', 'frisuren-normal.webp'].map(texture) : []),
    Promise.all(parts.map(part)),
  ])
  const colors = sculptedHeadColors(appearance)
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, name: string) => {
    const mesh = new Mesh(geometry, material)
    applyHeroMorphs(mesh, appearance.features, false)
    mesh.name = name
    mesh.position.y = -CHIN_DROP
    mesh.scale.setScalar(HEAD_SCALE)
    joint.add(mesh)
  }
  const material = headMaterial(shade, regions, normal, colors, showsStubble(appearance))
  addFacePaint(material, appearance, 'human')
  add(head, material, 'Modellierter Kopf')
  parts.forEach((name, index) => {
    add(accessories[index], hairMaterial(hairMaps, name.startsWith('Bart_') ? colors[3] : colors[1]), name)
  })
}
