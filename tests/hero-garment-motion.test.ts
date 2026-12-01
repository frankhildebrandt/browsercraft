import { Mesh, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { encodeAppearance } from '../src/characters/appearance'
import { bodyGearPiece } from '../src/characters/body-gear-catalog'
import { Avatars } from '../src/render/avatars'
import { capeMeshName } from '../src/render/characters/cape-motion'
import { apronMeshName } from '../src/render/characters/tailored-waist'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

test.each([1, 5, bodyGearPiece('back', 'shortCape')])('a running hero lifts the apron and trails cape %i in the game', async piece => {
  const appearance = unequippedHero(5)
  appearance.gear.back.piece = piece
  appearance.gear.waist.piece = bodyGearPiece('waist', 'workApron')
  const avatars = new Avatars()
  avatars.useHeroFigures(true)
  const position: [number, number, number] = [0, 0, 0]
  avatars.setLocal({ avatar: encodeAppearance(appearance), pose: { position, yaw: 0, pitch: 0 }, motion: 'Run', strike: 0 })
  try {
    await vi.waitFor(() => expect(avatars.object.getObjectByName(capeMeshName)).toBeDefined())
    const cape = avatars.object.getObjectByName(capeMeshName) as Mesh
    const apron = avatars.object.getObjectByName(apronMeshName) as Mesh | undefined
    let lift = 0
    for (let frame = 0; frame < 20; frame++) {
      avatars.update(.016, new Vector3())
      lift = Math.max(lift, apron?.morphTargetInfluences?.[0] ?? 0)
    }
    expect(cape.morphTargetInfluences![0]).toBeGreaterThan(.1)
    expect(lift).toBeGreaterThan(.1)
  } finally {
    avatars.useHeroFigures(false)
  }
})
