import type { GraphicsSettings } from '../src/render/graphics-quality'
import { Block } from '../src/world/block-ids'
import { torchPlacement } from '../src/world/torch-state'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const floor = FLAT_FLOOR_Y

/** Camera shots that each favor some of the cinematic effects. */
const cameras = {
  gegenlicht: { eye: [13, floor + 2.4, 15], target: [-4, floor + 4.5, -7], time: 214, weatherTime: 70 },
  platz: { eye: [-8, floor + 2.1, 12], target: [4, floor + 1.2, -4], time: 160, weatherTime: 70 },
  mauer: { eye: [4.6, floor + 1.6, -.6], target: [5.4, floor + 1.1, -3], time: 150, weatherTime: 70 },
  regen: { eye: [-3, floor + 1.7, 11], target: [4, floor + 1.5, -6], time: 140, weatherTime: 300, weather: 'rain' },
  nacht: { eye: [-6, floor + 2.1, 9], target: [6, floor + 2, -5], time: 372, weatherTime: 70 },
  glut: { eye: [7.2, floor + 2.9, -1.6], target: [7, floor + 3.6, -3.4], time: 228, weatherTime: 70 },
  laterne: { eye: [-.4, floor + 2.5, -2.6], target: [1.5, floor + 2.3, -5.2], time: 150, weatherTime: 300, weather: 'coastalGale' },
  laternenweg: { eye: [-31, floor + 2.4, 13], target: [0, floor + 1.4, 9], time: 372, weatherTime: 70 },
  schnee: { eye: [-8, floor + 2.1, 12], target: [4, floor + 1.2, -4], time: 120, weatherTime: 300, weather: 'snow' },
} satisfies Record<string, Omit<SceneView, 'name'>>

/** Graphics variants per shot: the classic profiles, the cinema profile and each effect on its own. */
const variants: Record<string, Partial<GraphicsSettings>> = {
  realistisch: { quality: 'normal' },
  ultra: { quality: 'ultra' },
  kino: { quality: 'cinema' },
  ao: { ambientOcclusion: 'high' },
  kontakt: { contactShadows: 'on' },
  bloom: { bloom: 'strong' },
  strahlen: { lightShafts: 'on' },
  tiefe: { depthOfField: 'cinematic' },
  ibl: { environmentLighting: 'on' },
  relief: { parallax: 'on' },
  spiegel: { screenReflections: 'on' },
  auge: { autoExposure: 'on' },
  schatten: { shadowResolution: '8192', shadowSoftness: 'wide' },
  msaa: { antialiasing: 'msaa8' },
  'kino-msaa': { quality: 'cinema', antialiasing: 'msaa4' },
  look: { vignette: 'on', filmGrain: 'on', chromaticAberration: 'on', saturation: 1.15, contrast: 1.1 },
  wahnsinn: { quality: 'insane' },
  volumen: { volumetricLight: 'dense' },
  ssgi: { indirectLight: 'strong' },
  hitze: { heatHaze: 'on' },
  nachtsehen: { nightVision: 'on' },
  flare: { lensFlare: 'on' },
  linse: { lensWeather: 'on' },
  taa: { antialiasing: 'taa' },
  'look-analog': { filmLook: 'analog' },
  'look-teal': { filmLook: 'tealOrange' },
  'look-bleach': { filmLook: 'bleach' },
  'look-nordisch': { filmLook: 'nordic' },
  'wetter-extrem': { weatherQuality: 'extreme' },
  'lichter-32': { lightSources: '32' },
  'licht-weit': { lightSpread: 'far' },
  'licht-feld-4': { lightSources: '4', lightSpread: 'far' },
  'licht-beides': { lightSources: '32', lightSpread: 'wide' },
  'ohne-hitze': { quality: 'insane', heatHaze: 'off' },
  'ohne-flare': { quality: 'insane', lensFlare: 'off' },
  'ohne-volumen': { quality: 'insane', volumetricLight: 'off' },
  'ohne-strahlen': { quality: 'insane', lightShafts: 'off' },
  'ohne-bloom': { quality: 'insane', bloom: 'off' },
}

/** Shots with the first-person hand, which draws into its own layer in the post pipeline. */
const handVariants: Record<string, Partial<GraphicsSettings>> = {
  'hand-realistisch': { quality: 'normal' },
  'hand-kino': { quality: 'cinema' },
  'hand-kino-msaa': { quality: 'cinema', antialiasing: 'msaa4' },
}

const textures = ['high', 'detail1024', 'hires256', 'hires512', 'hires1024'] as const

function cameraViews(camera: Omit<SceneView, 'name'>, only: string): SceneView[] {
  if (only === 'texturen') {
    return textures.map(textureQuality => ({
      ...camera, name: textureQuality, graphics: { quality: 'normal', parallax: 'on', textureQuality },
    }))
  }
  if (only === 'hand') {
    return Object.entries(handVariants).map(([name, graphics]) => ({ ...camera, name, graphics, hand: Block.Log }))
  }
  const names = only === 'alle' ? Object.keys(variants) : only === 'profile' ? ['realistisch', 'ultra', 'kino'] : [only]
  return names.map(name => ({ ...camera, name, graphics: variants[name] }))
}

export default defineScene(parameters => {
  const camera = cameras[parameters.choice('kamera', 'gegenlicht', Object.keys(cameras) as (keyof typeof cameras)[])]
  const only = parameters.choice('varianten', 'alle', ['alle', 'profile', 'hand', 'texturen', ...Object.keys(variants)])
  return {
    chunks: { x: [-2, 1], z: [-2, 1] },
    views: cameraViews(camera, only),
    build(scene) {
      scene.fill([-9, floor, -9], [10, floor, 13], Block.CutStone)
      scene.fill([2, floor + 1, -9], [8, floor + 4, -4], Block.Stone)
      scene.fill([3, floor + 1, -8], [7, floor + 4, -5], Block.Air)
      for (const [x, z] of [[2, -9], [8, -9], [2, -4], [8, -4]]) scene.fill([x, floor + 1, z], [x, floor + 4, z], Block.Log)
      scene.fill([1, floor + 5, -10], [9, floor + 5, -3], Block.Boards)
      scene.fill([4, floor + 2, -4], [5, floor + 3, -4], Block.StoneWindow)
      scene.fill([6, floor + 1, -4], [6, floor + 2, -4], Block.Air)
      scene.write(7, floor + 3, -3, torchPlacement(Block.Torch, [0, 0, -1]))
      for (const [x, z, height] of [[-6, -5, 5], [-11, 3, 6], [-2, -12, 6], [12, 6, 5]]) {
        scene.fill([x, floor + 1, z], [x, floor + height, z], Block.Log)
        scene.fill([x - 2, floor + height - 1, z - 2], [x + 2, floor + height + 1, z + 2], Block.Leaves, current => current === Block.Air)
      }
      scene.fill([-6, floor - 1, 3], [-2, floor - 1, 8], Block.Stone)
      scene.fill([-6, floor, 3], [-2, floor, 8], Block.Water)
      scene.fill([11, floor - 1, 0], [14, floor - 1, 3], Block.Stone)
      scene.fill([11, floor, 0], [14, floor, 3], Block.Lava)
      scene.write(9, floor + 1, 3, Block.Campfire)
      scene.write(1, floor + 1, -5, Block.Stone)
      scene.write(1, floor + 2, -5, Block.CopperLantern)
      for (let x = -28; x <= 28; x += 5) {
        scene.write(x, floor + 1, 9, Block.Stone)
        scene.write(x, floor + 2, 9, Block.CopperLantern)
      }
      scene.advance(30)
    },
  }
})
