import { readFile } from 'node:fs/promises'
import { Mesh, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { defaultAppearance, decodeAppearance, encodeAppearance } from '../src/characters/appearance'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { headGear } from '../src/render/characters/gear-mesh'
import { characterHead } from '../src/render/characters/head'
import { PixelMesh } from '../src/render/characters/pixel-mesh'

function human(form: number, presentation: number) {
  const appearance = defaultAppearance()
  Object.assign(appearance.features, { folk: 0, head: form, presentation, hair: 0, beard: 0, mouth: 0, markings: 0 })
  return appearance
}

test('the wide Wayfarer separates the jaw and nape under its cheekbone', () => {
  const head = characterHead(human(3, 0))
  const surface = head.mesh.mesh()
  const position = surface.geometry.attributes.position
  let chin = Infinity, nape = Infinity
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) > head.depth * .23) chin = Math.min(chin, position.getY(i))
    if (position.getZ(i) < -head.depth * .29) nape = Math.min(nape, position.getY(i))
  }
  expect(nape - chin).toBeGreaterThan(head.height * .14)
  expect(head.surface.frontAt(head.width * .34, head.height * .448)).toBeGreaterThan(
    head.surface.frontAt(head.width * .34, head.height * .302) + head.depth * .052,
  )
  surface.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test('the narrow Wayfarer has a rounded chin and keeps its separately fitted moving lids', () => {
  const appearance = human(2, 1)
  appearance.gear.head.piece = headwearPiece('storm')
  const code = encodeAppearance(appearance)
  const head = characterHead(decodeAppearance(code)!)
  const surface = head.mesh.mesh()
  const ray = new Raycaster(new Vector3(head.width * .235, head.height * .045, 1), new Vector3(0, 0, -1))
  expect(ray.intersectObject(surface)[0]?.point.z).toBeGreaterThan(head.depth * .23)

  const eye = head.eyeMesh!
  expect(eye.geometry.morphAttributes.position).toHaveLength(2)
  expect(eye.morphTargetInfluences).toEqual([0, 0])
  expect(decodeAppearance(code)).toEqual(appearance)
  surface.geometry.dispose()
  eye.geometry.dispose()
})

test('Taro has a recessed philtrum between the nose and the shaped upper lip in the shipped model', async () => {
  const bytes = await readFile(new URL('../public/characters/taro.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByName('Kopf_Form')
  if (!(mesh instanceof Mesh) || !mesh.parent) throw new Error('Taro is missing the head sculpt')
  const head = mesh.parent
  const front = (x: number, y: number) => {
    const start = head.localToWorld(new Vector3(x, y, 1))
    const direction = head.localToWorld(new Vector3(x, y, 0)).sub(start).normalize()
    const hit = new Raycaster(start, direction).intersectObject(mesh)[0]
    return head.worldToLocal(hit.point).z
  }
  expect(front(.020, .089)).toBeGreaterThan(front(0, .089) + .001)
  expect(front(0, .064)).toBeGreaterThan(front(0, .079) + .0025)
})

test.each([[3, 0], [2, 1]])('the closed visor clears the eye on a %i head at 45 degrees', (form, presentation) => {
  const appearance = human(form, presentation)
  appearance.features.eyes = 0
  const head = characterHead(appearance)
  const gear = new PixelMesh()
  headGear({ ...head, mesh: gear }, { ...appearance.gear.head, piece: headwearPiece('visor') })
  const visor = gear.mesh()
  const eye = head.eyeMesh!
  const x = head.width * head.human!.eyeX
  const y = head.height * head.human!.eyeY - .003
  const target = new Vector3(x, y, head.surface.frontAt(x, y))
  const toward = new Vector3(-1, 0, -1).normalize()
  const ray = new Raycaster(target.addScaledVector(toward, -1), toward)
  const hit = ray.intersectObjects([eye, visor])[0]
  expect(hit?.object === eye).toBe(true)
  visor.geometry.dispose()
  eye.geometry.dispose()
})
