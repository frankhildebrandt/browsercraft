import { readFile } from 'node:fs/promises'
import { AnimationMixer, Matrix4, SkinnedMesh, Texture, TextureLoader, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { changeFolk, defaultAppearance } from '../src/characters/appearance'
import { characterMotionClip } from '../src/render/characters/character-motion'
import { handTemplate } from '../src/render/characters/hand-surfaces'
import { disposeHeroFigure, heroFigure, heroViewHand } from '../src/render/characters/hero-figure'

const presentations = [0, 1] as const

async function loadFigure(path: string) {
  const file = await readFile(new URL(`../public/${path}`, import.meta.url))
  return new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '')
}

beforeEach(() => {
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(loadFigure)
  vi.spyOn(TextureLoader.prototype, 'loadAsync').mockImplementation(async () => new Texture())
})
afterEach(() => vi.restoreAllMocks())

function aurochsAppearance(presentation: number) {
  const appearance = defaultAppearance('taro')
  changeFolk(appearance, 5)
  Object.assign(appearance.features, { presentation, hair: 5, beard: 4 })
  return appearance
}

test.each(presentations)('both horns and the muzzle of auerochse-%i follow a turning head through an arm swing', async presentation => {
  const { scene } = await loadFigure(`characters/auerochse-${presentation}.glb`)
  scene.updateMatrixWorld(true)
  const body = scene.getObjectByProperty('type', 'SkinnedMesh') as SkinnedMesh
  const head = body.skeleton.getBoneByName('Kopf')!
  const restToHead = head.matrixWorld.clone().invert()
  head.rotateY(.45)
  body.skeleton.getBoneByName('Arm_left')!.rotateX(.7)
  body.skeleton.getBoneByName('Arm_right')!.rotateX(-.7)
  scene.updateMatrixWorld(true)
  const headTurn = new Matrix4().multiplyMatrices(head.matrixWorld, restToHead)

  const counts = { leftHorn: 0, rightHorn: 0, muzzle: 0 }
  const actual = new Vector3(), rest = new Vector3()
  const positions = body.geometry.getAttribute('position')
  let maxDeviation = 0
  for (let i = 0; i < positions.count; i++) {
    rest.fromBufferAttribute(positions, i)
    if (rest.y > 1.67 && Math.abs(rest.x) > .20) counts[rest.x < 0 ? 'leftHorn' : 'rightHorn']++
    else if (rest.y > 1.38 && rest.z > .27) counts.muzzle++
    else continue
    body.getVertexPosition(i, actual)
    maxDeviation = Math.max(maxDeviation, actual.distanceTo(rest.applyMatrix4(headTurn)))
  }
  expect(Math.min(counts.leftHorn, counts.rightHorn, counts.muzzle)).toBeGreaterThan(0)
  expect(maxDeviation).toBeLessThan(.001)
})

async function runningAurochs(presentation: number) {
  const appearance = aurochsAppearance(presentation)
  const root = await heroFigure(appearance)
  const body = root.getObjectByName('Heldenfigur') as SkinnedMesh
  const mixer = new AnimationMixer(root)
  const run = characterMotionClip(appearance, 'Run')
  mixer.clipAction(run).play()
  mixer.setTime(run.duration * .18)
  root.updateMatrixWorld(true)
  function dispose() {
    mixer.stopAllAction()
    disposeHeroFigure(root)
  }
  return { root, body, dispose }
}

const swings = [
  { surface: 'wrap skirt', swing: 'arm', joints: /^(Arm|Unterarm|Hand)_/,
    sample: (x: number, y: number) => x < .245 && y > .62 && y < .91 },
  { surface: 'wrists and cuffs', swing: 'leg', joints: /^(Bein|Stiefel|Fuss)_/,
    sample: (x: number, y: number) => (x > .33 && y > .865 && y < .945) || (x > .26 && y > .97 && y < 1.04) },
].flatMap(swing => presentations.map(presentation => ({ ...swing, presentation })))

test.each(swings)('$swing swing leaves the $surface of auerochse-$presentation in place', async ({ joints, sample, presentation }) => {
  const { root, body, dispose } = await runningAurochs(presentation)
  const surface = new Map<number, Vector3>()
  const p = body.geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    if (sample(Math.abs(p.getX(i)), p.getY(i))) surface.set(i, body.getVertexPosition(i, new Vector3()))
  }
  for (const bone of body.skeleton.bones) {
    if (joints.test(bone.name)) bone.quaternion.identity()
  }
  root.updateMatrixWorld(true)
  const withoutSwing = new Vector3()
  const errors = [...surface].map(([i, posed]) => posed.distanceTo(body.getVertexPosition(i, withoutSwing)))
  dispose()
  expect(surface.size).toBeGreaterThan(0)
  expect(Math.max(...errors)).toBeLessThan(.001)
})

test.each(presentations)('each fetlock triangle of auerochse-%i follows one leg when the hooves separate', async presentation => {
  const { scene } = await loadFigure(`characters/auerochse-${presentation}.glb`)
  const body = scene.getObjectByProperty('type', 'SkinnedMesh') as SkinnedMesh
  const { position, skinIndex, skinWeight } = body.geometry.attributes
  const indices = body.geometry.getIndex()!
  const counts = { left: 0, right: 0 }
  let bridges = 0
  for (let i = 0; i < indices.count; i += 3) {
    const corners = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)]
    if (corners.some(v => position.getY(v) > .21)) continue
    const side = position.getX(corners[0]) < 0 ? 'left' : 'right'
    const chain = [`Fuss_${side}`, `Stiefel_${side}`, `Bein_${side}`]
    const followsHoof = corners.every(v => (position.getX(v) < 0) === (side === 'left') &&
      [0, 1, 2, 3].every(k => !skinWeight.getComponent(v, k) ||
        chain.includes(body.skeleton.bones[skinIndex.getComponent(v, k)].name)))
    if (followsHoof) counts[side]++
    else bridges++
  }
  expect(Math.min(counts.left, counts.right)).toBeGreaterThan(0)
  expect(bridges).toBe(0)
})

test.each(presentations)('auerochse-%i shows the chosen mane and horns on the running model', async presentation => {
  const { body, dispose } = await runningAurochs(presentation)
  const shapes = body.morphTargetDictionary!
  const weights = body.morphTargetInfluences!
  expect(weights[shapes.hornSpan]).toBeGreaterThan(0)
  expect(weights[shapes.maneWidth]).toBe(1)
  expect(shapes.blink).toBeDefined()
  dispose()
})

test.each(presentations)('auerochse-%i uses both painted hands in first person', async presentation => {
  const appearance = aurochsAppearance(presentation)
  const corners = handTemplate('grip').triangles.length * 3 / 4
  for (const side of [-1, 1]) {
    const hand = await heroViewHand(appearance, side, 'grip')
    expect(hand.geometry.getAttribute('position').count).toBe(corners)
    expect(hand.geometry.getAttribute('uv').count).toBe(corners)
    hand.material.dispose()
  }
})
