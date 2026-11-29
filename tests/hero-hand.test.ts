import { readFile } from 'node:fs/promises'
import { Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { posedHeroHand } from '../src/render/characters/hero-hand'
import { handTemplate } from '../src/render/characters/hand-surfaces'

test.each([
  ['wegmensch-0', .3236, 1.45], ['wegmensch-1', .2568, 1.12], ['auerochse-0', .37, 1.9],
] as const)('%s retains both complete hands and their UVs in a tool grip', async (name, wrist, scale) => {
  const bytes = await readFile(new URL('../public/characters/' + name + '.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const body = scene.getObjectsByProperty('type', 'SkinnedMesh').find(mesh => !mesh.name.startsWith('Haar_')) as Mesh
  for (const mirror of [-1, 1]) {
    const hand = posedHeroHand(body.geometry, wrist, scale, mirror, 'grip')
    expect(hand.attributes.position.count).toBe(handTemplate('grip').triangles.length * 3 / 4)
    expect(hand.attributes.uv.count).toBe(hand.attributes.position.count)
  }
})
