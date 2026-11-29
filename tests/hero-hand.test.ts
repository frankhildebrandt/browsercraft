import { readFile } from 'node:fs/promises'
import { Mesh, type SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { posedHeroHand } from '../src/render/characters/hero-hand'
import { handTemplate } from '../src/render/characters/hand-surfaces'

test.each([
  ['wegmensch-0', .3236, 1.45], ['wegmensch-1', .2568, 1.12], ['auerochse-0', .37, 1.9], ['funkling-1', .285, 1.55],
] as const)('%s retains both complete hands and their UVs in a tool grip', async (name, wrist, scale) => {
  const bytes = await readFile(new URL('../public/characters/' + name + '.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const body = scene.getObjectsByProperty('type', 'SkinnedMesh').find(mesh => !/^(Haar|Bart)_/.test(mesh.name)) as Mesh
  for (const mirror of [-1, 1]) {
    const hand = posedHeroHand(body.geometry, wrist, scale, mirror, 'grip')
    expect(hand.attributes.position.count).toBe(handTemplate('grip').triangles.length * 3 / 4)
    expect(hand.attributes.uv.count).toBe(hand.attributes.position.count)
  }
})

test('the copperworker apron cannot follow a swinging hand', async () => {
  const bytes = await readFile(new URL('../public/characters/funkling-1.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const body = scene.getObjectByName('Funkling_1') as SkinnedMesh
  const { position, skinIndex, skinWeight } = body.geometry.attributes
  let checked = 0
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getX(i)) > .18 || position.getY(i) < .72 || position.getY(i) > .95 || position.getZ(i) < .10) continue
    for (let k = 0; k < 4; k++) {
      if (!skinWeight.getComponent(i, k)) continue
      expect(body.skeleton.bones[skinIndex.getComponent(i, k)].name).not.toMatch(/^(Arm|Unterarm|Hand)_/)
    }
    checked++
  }
  expect(checked).toBeGreaterThan(0)
  const indices = body.geometry.getIndex()!
  let crossed = 0
  for (let i = 0; i < indices.count; i += 3) {
    const names = [0, 1, 2].map(offset => {
      const v = indices.getX(i + offset)
      const weights = [0, 1, 2, 3].map(k => skinWeight.getComponent(v, k))
      const strongest = weights.indexOf(Math.max(...weights))
      return body.skeleton.bones[skinIndex.getComponent(v, strongest)].name
    })
    if (names.some(name => name.startsWith('Hand_')) && names.some(name => /^(Bein_|Koerper$)/.test(name))) crossed++
  }
  expect(crossed).toBe(0)
})
